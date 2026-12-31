// Spieleabend – Host-Bildschirm + Handys
// Start: node server.js   (Node.js 18+, keine Pakete nötig)
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const { isCorrect } = require("./match");
const AI = require("./ai");

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const load = f => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));
const SCH = load("schaetz.json");                 // [frage, antwort, einheit, kategorie, zusatz]
const LEO = load("leopardy.json");                // {pool:[{name, lv:[[[q,a,note]]]}], alt:{}}
const ACT = load("begriffe.json");                 // {say|mime|draw: {1..5: []}}
const BLF = load("bluff.json");                    // [frage, wahrheit, kategorie, zusatz]
const WHO = load("werbinich.json");
const WB = load("wortbombe.json");                 // {themen:[], teile:[[anfang|ende|mit, Silbe]]}
const STN = load("stirn.json");                    // [Personen/Figuren für Stirnraten-Vorschläge]
const SPY = load("spion.json");                    // [{o:Ort, r:[Rollen]}]                // [{a, alt:[], cat, h:[5 Hinweise, vage → eindeutig]}]
// Ohne Einheit ist entweder ein Jahr gesucht oder eine bloße Zahl (Sure, Ordnungszahl, Notrufnummer): nur beim Jahr gilt ±5 als Volltreffer
const schJahr = Q => Q[2] === "" && /\bJahr\b|^Wann\b/i.test(Q[0]);
const SCH_CATS = [...new Set(SCH.map(q => q[3]))];
const LEO_VALUES = [100,200,300,400,500,600,700,800];
const TEAM_NAMES = ["Team Rot","Team Grün","Team Blau","Team Lime"];

const rooms = new Map();
const rid = n => crypto.randomBytes(n).toString("hex");
const shuffle = a => { for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const pickRand = a => a[Math.floor(Math.random()*a.length)];

/* ---------------- Räume & Teams ---------------- */
function newCode(){
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let c; do { c = Array.from({length:4}, () => pickRand(L)).join(""); } while (rooms.has(c));
  return c;
}
function createRoom(seenList){
  const seen = new Set((Array.isArray(seenList) ? seenList : []).filter(x => typeof x === "string" && x.length <= 8).slice(-15000));
  const r = { code:newCode(), hostToken:rid(16), players:[], teamCount:2, teamNames:[...TEAM_NAMES],
              g:null, lastResult:null, seen, seenOut:{ add:[], del:[] }, ai:true,
              clients:new Set(), timer:null, touched:Date.now() };
  rooms.set(r.code, r);
  return r;
}
const teamSize = (r, t) => r.players.filter(p => p.team === t).length;
function assignTeam(r, p){
  let best = [], min = Infinity;
  for (let t=0; t<r.teamCount; t++){ const n = teamSize(r,t); if (n < min){ min = n; best = [t]; } else if (n === min) best.push(t); }
  p.team = pickRand(best);
}
function shuffleTeams(r){
  shuffle(r.players.slice()).forEach((p,i) => { p.team = i % r.teamCount; });
}
const membersOf = (r, t) => r.players.filter(p => p.team === t);
const activeTeams = r => [...Array(r.teamCount).keys()].filter(t => membersOf(r,t).length);

/* ---------------- Timer ---------------- */
function setTimer(r, ms, fn){ clearTimeout(r.timer); r.timer = setTimeout(() => { r.timer = null; fn(); broadcast(r); }, ms); }
function clearTimer(r){ clearTimeout(r.timer); r.timer = null; }

/* ---------------- Regeltafel und Proberunde ---------------- */
const SPIELSTART = { sch:schStart, leo:leoStart, act:actStart, slf:slfStart, bluff:blfStart,
  who:whoStart, spy:spyStart, stn:stnStart, wb:wbStart, mafia:mafStart };
const aufTafel = g => g?.phase === "einstieg" || g?.phase === "probeEnde";
const SCHRITT_MS = 5000;
function startFehler(r, spiel){
  const n = r.players.length;
  if (["slf","who"].includes(spiel) && !n) return "Dafür braucht es mindestens eine Person.";
  if (spiel === "spy" && n < 3) return "Der Spion braucht mindestens 3 Personen, am besten 4 oder mehr.";
  if (spiel === "stn" && n < 2) return "Stirnraten braucht mindestens 2 Personen, am besten 3 oder mehr.";
  if (spiel === "mafia" && n < 4) return "Mafia braucht mindestens 4 Personen, am besten 6 oder mehr.";
  if (spiel === "bluff" && n < 2) return "Die Bluff-Runde braucht mindestens 2 Personen, am besten 3 oder mehr.";
  if (["leo","act","wb"].includes(spiel) && activeTeams(r).length < 2) return "Dafür braucht es mindestens 2 Teams mit Spielern.";
}
function einstieg(r, b){
  clearTimer(r);
  const g = r.g = { kind:b.game, phase:"einstieg", startOpts:b.opts || {}, probe:!!b.probe, schritt:0,
    endAt:b.statisch ? null : Date.now() + 3 * SCHRITT_MS };
  function weiter(){
    if (r.g !== g) return;
    if (++g.schritt === 3) spielBeginnen(r, g);
    else setTimer(r, g.endAt - (2 - g.schritt) * SCHRITT_MS - Date.now(), weiter);
  }
  if (g.endAt) setTimer(r, SCHRITT_MS, weiter);
}
function spielBeginnen(r, g){
  clearTimer(r);
  if (startFehler(r, g.kind)){ r.g = null; return; }
  // Startfunktionen ziehen neue Aufgaben und Rollen und setzen sämtliche Spielzähler zurück.
  SPIELSTART[g.kind](r, g.startOpts);
  r.g.mitEinstieg = true;
  if (g.probe){ r.g.probe = true; r.g.startOpts = g.startOpts; }
}
function probeBeenden(r){
  const { kind, startOpts, letter, order, topic } = r.g;
  const ersteAufgabe = kind === "leo" && r.g.cur ? leoEntry(r) : order?.[0];
  clearTimer(r);
  // Keine Auflösung mit Wertung, kein Eintrag in lastResult. Alte Rückrufe verlieren ihr Spielobjekt.
  r.g = { kind, phase:"probeEnde", startOpts, letter, ersteAufgabe, topic };
}

/* ---------------- Schätz-Duell ---------------- */
function schStart(r, o){
  const cats = (Array.isArray(o.cats) ? o.cats : []).filter(c => SCH_CATS.includes(c));
  const useCats = cats.length ? cats : SCH_CATS;
  const n = [5,10,15,20].includes(+o.rounds) ? +o.rounds : 10;
  const inCats = SCH.map((q,i) => i).filter(i => useCats.includes(SCH[i][3]));
  const order = drawFresh(r, inCats, i => "s|" + SCH[i][0], n);
  r.g = { kind:"sch", mode:o.mode === "team" ? "team" : "solo", time:[0,30,60,90].includes(+o.time) ? +o.time : 60,
          order, round:0, phase:"guess", guesses:{}, last:null, scores:{}, teamScores:Array(r.teamCount).fill(0) };
  schRound(r);
}
function schRound(r){
  const g = r.g; g.phase = "guess"; g.guesses = {}; g.last = null;
  g.endAt = g.time ? Date.now() + g.time*1000 : null;
  if (g.time) setTimer(r, g.time*1000, () => schReveal(r)); else clearTimer(r);
}
function schReveal(r){
  const g = r.g; if (g.phase !== "guess") return;
  if (g.probe) return probeBeenden(r);
  clearTimer(r);
  const qi = g.order[g.round], Q = SCH[qi], a = Q[1], year = schJahr(Q);
  const ids = Object.keys(g.guesses).filter(id => r.players.some(p => p.id === id));
  const d = Object.fromEntries(ids.map(id => [id, Math.abs(g.guesses[id] - a)]));
  const min = ids.length ? Math.min(...Object.values(d)) : null;
  const closest = ids.filter(id => d[id] === min);
  const pts = {}, hit = {};
  ids.forEach(id => {
    hit[id] = year ? d[id] <= 5 : d[id] / Math.max(Math.abs(a), 1e-9) < 0.05;
    pts[id] = (closest.includes(id) ? 1 : 0) + (hit[id] ? 1 : 0);
    g.scores[id] = (g.scores[id] || 0) + pts[id];
    const p = r.players.find(x => x.id === id);
    if (g.mode === "team" && p) g.teamScores[p.team] += pts[id];
  });
  g.last = { pts, hit, closest };
  g.phase = "reveal"; g.endAt = null;
  const nm = id => (r.players.find(x => x.id === id) || {}).name || "?";
}
function schNext(r){
  const g = r.g; if (g.phase !== "reveal") return;
  if (g.round + 1 >= g.order.length){ finish(r); return; }
  g.round++; schRound(r);
}
function schMaybeAuto(r){
  const g = r.g; if (!g || g.kind !== "sch" || g.phase !== "guess") return;
  const online = r.players.filter(p => p.conns > 0);
  if (online.length && online.every(p => g.guesses[p.id] != null)) schReveal(r);
}

/* ---------------- Leopardy ---------------- */
const OWN_MS = 30000, STEAL_MS = 25000, RESULT_MS = 15000;
function leoStart(r, o){
  const rows = o.board === "kurz" ? [1,3,5,7] : [0,1,2,3,4,5,6,7];
  const picks = {};
  const want = [...new Set((Array.isArray(o.cats) ? o.cats : []).map(n => LEO.pool.findIndex(c => c.name === n)).filter(i => i >= 0))].slice(0, 6);
  want.forEach(i => seenAdd(r, "lc|" + LEO.pool[i].name));
  const rest = drawFresh(r, LEO.pool.map((c, i) => i).filter(i => !want.includes(i)), i => "lc|" + LEO.pool[i].name, Math.min(6, LEO.pool.length) - want.length);
  const cats = shuffle([...want, ...rest]);
  cats.forEach((pi, ci) => rows.forEach(lv => {
    const list = LEO.pool[pi].lv[lv];
    const [q] = drawFresh(r, list, e => "l|" + e[0], 1, !r.g?.probe);
    picks[ci+"-"+lv] = list.indexOf(q);
  }));
  r.g = { kind:"leo", rows, picks, cats, used:{}, turn:pickRand(activeTeams(r)), phase:"board", cur:null,
          teamScores:Array(r.teamCount).fill(0) };
  clearTimer(r);
}
const leoCat = (g, ci) => LEO.pool[g.cats[ci]];
const leoEntry = r => { const c = r.g.cur; return leoCat(r.g, c.ci).lv[c.lv][r.g.picks[c.ci+"-"+c.lv]]; };
const leoNext = (r, t) => { const at = activeTeams(r); return at[(at.indexOf(t) + 1) % at.length] ?? at[0]; };
function leoPick(r, ci, lv){
  const g = r.g; const k = ci+"-"+lv;
  if (g.phase !== "board" || !g.rows.includes(lv) || !(ci >= 0 && ci < g.cats.length) || g.used[k] !== undefined) return;
  g.cur = { ci, lv, v:LEO_VALUES[lv], ok:null, winner:-1, turn0:g.turn };
  if (g.probe) seenAdd(r, "l|" + leoEntry(r)[0]);
  leoAllOpen(r);
}
/* Reihum ohne Buzzer: Das Team am Zug wählt ein Feld und tippt als Erstes eine Antwort.
   Liegt es falsch oder läuft die Zeit ab, dürfen alle anderen Teams klauen: das erste richtige bekommt die Punkte.
   Falsch kostet nichts. Danach wählt immer das nächste Team in der Reihe. */
function leoAllOpen(r){
  const g = r.g, c = g.cur;
  g.phase = "all"; c.stage = "own"; c.ans = {}; c.pts = {}; c.waitEnd = false; c.force = false; c.startAt = Date.now(); g.endAt = Date.now() + OWN_MS;
  setTimer(r, OWN_MS, () => leoAllEnd(r));
}
function leoSteal(r){
  const g = r.g, c = g.cur;
  if (!activeTeams(r).some(t => t !== c.turn0)){ if (g.probe) return probeBeenden(r); leoAllScore(r); leoResult(r); return; }
  c.stage = "steal"; c.waitEnd = false; c.startAt = Date.now(); g.endAt = Date.now() + STEAL_MS;
  setTimer(r, STEAL_MS, () => leoAllEnd(r));
}
function leoAllAnswer(r, p, text){
  const g = r.g, c = g.cur;
  if (g.phase !== "all" || c.waitEnd || c.ans[p.team] || !activeTeams(r).includes(p.team)) return;
  if ((c.stage === "own") !== (p.team === c.turn0)) return;
  text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 120); if (!text) return;
  const e = { text, by:p.id, at:Date.now() - c.startAt, ok:null, pend:false }; c.ans[p.team] = e;
  const [q, a] = leoEntry(r);
  if (isCorrect(text, a, LEO.alt[a])) e.ok = true;
  else if (!aiOn(r)) e.ok = false;
  else {
    // Tippfehler-Check sagt nein: die KI darf noch auf Synonyme und Umschreibungen prüfen
    e.pend = true;
    const done = res => { if (r.g !== g || g.cur !== c || !e.pend) return; e.pend = false; e.ok = !!(res && res.ok); leoAllMaybeEnd(r); broadcast(r); };
    setTimeout(() => done(null), 7000);
    guessChecker.check("leo|" + hk(q) + "|" + slfNorm(text), { frage:q, loesung:a, eingabe:text }, done);
  }
  leoAllMaybeEnd(r);
}
function leoAllMaybeEnd(r){
  const g = r.g, c = g.cur; if (g.phase !== "all") return;
  if (Object.values(c.ans).some(e => e.pend)) return;                  // noch KI-Prüfung offen
  if (c.stage === "own"){ if (c.ans[c.turn0] || c.waitEnd) leoAllEnd(r, c.force); return; }
  const others = activeTeams(r).filter(t => t !== c.turn0);
  if (c.waitEnd || others.some(t => c.ans[t] && c.ans[t].ok) || others.every(t => c.ans[t])) leoAllEnd(r, true);
}
// force: Host löst auf oder die Klau-Runde ist vorbei; sonst führt eine falsche eigene Antwort zum Klauen
function leoAllEnd(r, force){
  const g = r.g, c = g.cur; if (g.phase !== "all") return;
  clearTimer(r);
  if (Object.values(c.ans).some(e => e.pend)){ c.waitEnd = true; c.force = c.force || !!force; g.endAt = null; return; }   // auf die KI warten (höchstens 7 s)
  if (!force && c.stage === "own" && !(c.ans[c.turn0] && c.ans[c.turn0].ok)){ leoSteal(r); return; }
  if (g.probe) return probeBeenden(r);
  leoAllScore(r); leoResult(r);
}
// Punkte (neu) verteilen; vorher vergebene werden zurückgenommen, damit der Host Urteile umdrehen kann
function leoAllScore(r){
  const g = r.g, c = g.cur, own = c.ans[c.turn0];
  const steal = Object.keys(c.ans).map(Number).filter(t => t !== c.turn0 && c.ans[t].ok).sort((x, y) => c.ans[x].at - c.ans[y].at);
  const win = own && own.ok ? c.turn0 : steal.length ? steal[0] : -1;
  const pts = {}; if (win >= 0) pts[win] = c.v;
  for (const t of new Set([...Object.keys(c.pts), ...Object.keys(pts)])) g.teamScores[t] += (pts[t] || 0) - (c.pts[t] || 0);
  c.pts = pts; c.ok = win >= 0; c.winner = win;
}
function leoAllToggle(r, team){
  const g = r.g, c = g.cur; if (g.phase !== "result" || !c.ans || !c.ans[team]) return;
  c.ans[team].ok = !c.ans[team].ok; c.ans[team].byHost = true;
  leoAllScore(r); g.used[c.ci+"-"+c.lv] = c.winner;
  g.endAt = Date.now() + RESULT_MS; setTimer(r, RESULT_MS, () => leoContinue(r));
}
function leoResult(r){
  const g = r.g; g.phase = "result"; g.endAt = Date.now() + RESULT_MS;
  g.used[g.cur.ci+"-"+g.cur.lv] = g.cur.winner;
  setTimer(r, RESULT_MS, () => leoContinue(r));
}
function leoContinue(r){
  const g = r.g; if (g.phase !== "result") return;
  clearTimer(r);
  if (Object.keys(g.used).length >= g.cats.length * g.rows.length){ finish(r); return; }
  g.turn = leoNext(r, g.cur.turn0);
  g.phase = "board"; g.cur = null; g.endAt = null;
}
function leoSwap(r){
  const g = r.g, c = g.cur;
  if (!(g.phase === "all" && c.stage === "own" && !Object.keys(c.ans).length)) return;
  const n = leoCat(g, c.ci).lv[c.lv].length, k = c.ci+"-"+c.lv;
  const opts = [...Array(n).keys()].filter(i => i !== g.picks[k]);
  g.picks[k] = pickRand(opts);
  leoAllOpen(r);
}

/* ---------------- Activity: Erklären, Pantomime, Zeichnen ---------------- */
// Stufen 1–5. Jeder Treffer hebt die Stufe um 1. Punkte pro Begriff = gewählter Einstieg (Leicht 1, Mittel 2, Schwer 3), die ganze Runde gleich.
const ACT_MODES = ["say", "mime", "draw"];
const actPts = g => g.base || 1;
function actStart(r, o){
  const modes = Array.isArray(o.modes) ? ACT_MODES.filter(m => o.modes.includes(m)) : [];
  r.g = { kind:"act", input:o.input === "tippen" ? "tippen" : "rufen", feed:[], time:[60,90,120].includes(+o.time) ? +o.time : 90, goal:[20,30,40,50].includes(+o.goal) ? +o.goal : 30,
          modes: modes.length ? modes : ACT_MODES.slice(), allTeams:o.all !== "aus", turn:pickRand(activeTeams(r)), expIdx:Array(r.teamCount).fill(0), teamScores:Array(r.teamCount).fill(0) };
  r.g.first = r.g.turn;
  actTurn(r);
}
function actTurn(r){
  const g = r.g, ms = membersOf(r, g.turn), online = ms.filter(p => p.conns > 0), list = online.length ? online : ms;
  g.suggest = list.length ? list[g.expIdx[g.turn] % list.length].id : null;   // Vorschlag, das Team entscheidet selbst
  g.explainer = null;
  g.mode = actNextMode(g, g.turn); g.all = g.allTeams && Math.random() < 0.15;   // vom Host abschaltbar
  g.finale = g.teamScores.some(s => s >= g.goal);   // die übrigen Teams ziehen nur noch nach
  g.phase = "who"; g.level = null; g.base = null; g.word = null; g.words = []; g.feed = []; g.endAt = null; actClearDrawing(g); clearTimer(r);
}
// Faire Verteilung: Jedes Team zieht aus seinem eigenen gemischten Stapel aller Modi.
// So kommt jeder Modus bei jedem Team gleich oft dran (höchstens 1 Unterschied), nur die Reihenfolge ist zufällig.
function actNextMode(g, team){
  g.bags = g.bags || {}; g.lastMode = g.lastMode || {};
  let bag = (g.bags[team] || []).filter(m => g.modes.includes(m));
  if (!bag.length){
    bag = shuffle(g.modes.slice());
    if (bag.length > 1 && bag[0] === g.lastMode[team]) bag.push(bag.shift());   // nicht zweimal derselbe Modus direkt hintereinander
  }
  const m = bag.shift(); g.bags[team] = bag; g.lastMode[team] = m; return m;
}
function actDraw(r, exclude){
  const g = r.g, list = ACT[g.mode][g.level], key = w => "a|" + g.mode + "|" + w;
  let opts = list.filter(w => w !== exclude && !seenHas(r, key(w)));
  if (!opts.length){ list.forEach(w => seenDel(r, key(w))); opts = list.filter(w => w !== exclude); }
  const w = pickRand(opts); seenAdd(r, key(w)); return w;
}
function actNewWord(r, exclude){ const g = r.g; g.word = actDraw(r, exclude); actClearDrawing(g); }
function actClearDrawing(g){ g.drawN = (g.drawN || 0) + 1; g.strokes = []; g.drawPts = 0; }
// Ein Begriff erraten (team) oder übersprungen (null): Punkte gutschreiben, Stufe hoch, sofort der nächste Begriff
function actMark(r, team){
  const g = r.g; if (g.phase !== "run") return;
  const pts = team != null && !g.probe ? actPts(g) : 0;
  g.words.push({ w:g.word, team, pts, lv:g.level });
  if (team != null){ g.teamScores[team] += pts; g.level = Math.min(5, g.level + 1); }
  actNewWord(r, g.word);
}
function actEnd(r){
  const g = r.g; if (g.phase !== "run") return;
  if (g.probe) return probeBeenden(r);
  clearTimer(r);
  g.words.push({ w:g.word, team:null, pts:0, lv:g.level, open:true });
  g.phase = "result"; g.endAt = null;
}
const actNextT = r => { const at = activeTeams(r); return at[(at.indexOf(r.g.turn) + 1) % at.length] ?? at[0]; };
const actRoundDone = r => { const at = activeTeams(r), t = actNextT(r); return at.includes(r.g.first) ? t === r.g.first : at.indexOf(t) === 0; };   // als Nächstes wäre wieder das Startteam dran
function actNext(r){
  const g = r.g; if (g.phase !== "result") return;
  // Gleich viele Züge für alle: Erreicht ein Team das Ziel, dürfen die anderen die Runde noch zu Ende spielen
  const nextT = actNextT(r);
  if (g.teamScores.some(s => s >= g.goal) && actRoundDone(r)){ finish(r); return; }
  g.expIdx[g.turn]++;
  g.turn = nextT;
  actTurn(r);
}
// Zeichnen: Striche kommen in kleinen Stücken vom Handy und gehen direkt an Host-Bildschirm und Zuschauer-Handys
const DRAW_MAX_PTS = 40000;
function actDrawIn(r, segs){
  const g = r.g, out = [];
  for (const s of (Array.isArray(segs) ? segs : []).slice(0, 40)){
    const id = String(s && s.id || "").slice(0, 12); if (!id) continue;
    const pts = (Array.isArray(s.p) ? s.p : []).slice(0, 400)
      .filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]))
      .map(q => [Math.round(Math.min(1, Math.max(0, q[0])) * 1000) / 1000, Math.round(Math.min(1, Math.max(0, q[1])) * 1000) / 1000]);
    if (!pts.length || g.drawPts + pts.length > DRAW_MAX_PTS) continue;
    let st = g.strokes.find(x => x.id === id);
    if (!st){ st = { id, c:Math.min(4, Math.max(0, s.c | 0)), w:Math.min(2, Math.max(0, s.w | 0)), p:[] }; g.strokes.push(st); }
    st.p.push(...pts); g.drawPts += pts.length;
    out.push({ id, c:st.c, w:st.w, p:pts });
  }
  if (out.length) drawEvent(r, "draw", { n:g.drawN, segs:out });
}
function drawWatchers(r){ return [...r.clients].filter(c => c.host); }   // das Bild zeigt der Fernseher
function drawEvent(r, type, data){
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of drawWatchers(r)) c.res.write(msg);
}
function drawSync(r, only){
  const g = r.g; if (!g || g.kind !== "act") return;
  const msg = `event: drawsync\ndata: ${JSON.stringify({ n:g.drawN, strokes:g.strokes })}\n\n`;
  if (only) only.res.write(msg); else for (const c of drawWatchers(r)) c.res.write(msg);
}

/* ---------------- KI-Helfer ---------------- */
const aiOn = r => r.ai !== false && AI.available();
// Prüft getippte Lösungen, die der Tippfehler-Check nicht erkannt hat (Synonyme, Kurzformen, andere Sprache)
const guessChecker = AI.makeChecker({
  system: "Du bist Schiedsrichter bei einem deutschsprachigen Quiz- und Ratespiel. Für jedes Item: Meint 'eingabe' dieselbe Sache wie 'loesung'? " +
    "Ok sind Synonyme, Kurzformen, andere Schreibweisen, der deutsche oder englische Name und kleine Tippfehler. " +
    "Nicht ok sind Oberbegriffe, nur verwandte Dinge, Teilantworten oder Ungenaues. " +
    "Antworte nur als JSON: {\"results\":[{\"i\":0,\"ok\":true,\"hint\":\"\"}]}",
  render: items => JSON.stringify({ items:items.map((it, i) => ({ i, ...it })) }),
});
// Stadt-Land-Fluss-Schiedsrichter
// Was in jeder Kategorie als richtig gilt. Die KI bekommt die Regel der Kategorie mit jeder Antwort mitgeschickt.
const SLF_RULES = {
  "Stadt": "eine echte Stadt irgendwo auf der Welt (kein Dorf, kein Stadtteil, kein Land)",
  "Land": "ein heutiger, allgemein anerkannter Staat (kein Bundesland, keine Region, kein Kontinent, keine Stadt)",
  "Fluss oder See": "ein echter, namentlich bekannter Fluss oder See (kein Ort, kein Meer, kein Bach, den kaum jemand kennt)",
  "Tier": "eine echte Tierart oder Tiergruppe (keine Fantasiewesen, keine Rasse-Erfindungen)",
  "Vorname": "ein tatsächlich gebräuchlicher Vorname aus irgendeinem Land",
  "Beruf": "ein echter Beruf oder eine Tätigkeit, mit der man Geld verdient",
  "Essen": "ein Lebensmittel oder Gericht, das man isst",
  "Obst oder Gemüse": "eine echte Obst- oder Gemüsesorte",
  "Getränk": "ein Getränk (Sorte oder bekannte Marke)",
  "Süßigkeit oder Nachspeise": "eine Süßigkeit, ein Dessert oder süßes Gebäck",
  "Marke": "eine echte, bekannte Marke oder Firma",
  "Automarke": "eine echte Automarke (Hersteller, kein Modellname)",
  "Sportart": "eine echte Sportart",
  "Fußballer": "ein echter, bekannter Fußballspieler oder eine Fußballspielerin (Profi, aktuell oder früher)",
  "Promi": "eine echte, öffentlich bekannte Person (Name, unter dem sie bekannt ist)",
  "Film oder Serie": "ein echter Film oder eine echte Serie (Originaltitel oder deutscher Titel)",
  "Zeichentrickfigur oder Superheld": "eine echte Figur aus Zeichentrick, Anime, Comic oder Superheldenwelt",
  "Körperteil": "ein Teil des menschlichen Körpers",
  "Kleidungsstück": "ein Kleidungsstück oder Accessoire, das man trägt",
  "Musikinstrument": "ein echtes Musikinstrument",
  "Pflanze oder Blume": "eine echte Pflanze, Blume oder ein Baum",
  "Hauptstadt": "die Hauptstadt eines heutigen Staates (nicht nur irgendeine große Stadt)",
  "Berg oder Gebirge": "ein echter, namentlich bekannter Berg oder ein Gebirge",
  "Insel": "eine echte Insel oder Inselgruppe",
  "Gegenstand im Haushalt": "ein Gegenstand, den man in einer Wohnung findet",
  "Werkzeug": "ein Werkzeug oder Gerät zum Arbeiten",
  "Spiel oder Spielzeug": "ein Spiel (Brett-, Karten-, Kinder- oder Videospiel) oder ein Spielzeug",
  "Hobby": "eine Freizeitbeschäftigung",
  "Krankheit oder Wehwehchen": "eine echte Krankheit, Verletzung oder ein Beschwerdebild",
  "Etwas im Supermarkt": "etwas, das man in einem normalen Supermarkt kaufen kann",
  "Etwas, das man im Koffer hat": "etwas, das man typischerweise auf Reisen im Koffer mitnimmt",
  "Etwas Rundes": "ein Ding, das typischerweise rund ist",
  "Etwas, das stinkt": "etwas, das typischerweise schlecht riecht",
  "Verkehrsmittel": "ein Fahrzeug oder Verkehrsmittel",
  "App oder Website": "eine echte, bekannte App oder Website",
  "Videospiel": "ein echtes Videospiel (Titel)",
  "Gericht aus aller Welt": "ein echtes, bekanntes Gericht aus irgendeiner Küche der Welt",
  "Islamische Persönlichkeit": "eine echte, bekannte Persönlichkeit aus der islamischen Geschichte oder Gegenwart (Prophet, Gefährte, Gelehrter, Herrscher usw.)",
  "Stadt in Österreich oder Deutschland": "eine echte Stadt in Österreich oder Deutschland (kein Dorf, keine Stadt in einem anderen Land)",
  "Land in Afrika oder Asien": "ein heutiger Staat in Afrika oder Asien (nicht in Europa, Amerika oder Ozeanien)",
  "Ausrede fürs Zuspätkommen": "eine verständliche Ausrede, warum man zu spät kommt (ein sinnvoller Begriff oder kurzer Satz)",
  "Etwas, das man nicht verlieren will": "etwas, das man ungern verlieren würde",
  "Was man am Strand findet": "etwas, das man typischerweise am Strand findet oder sieht",
  "Schulfach oder Uni-Fach": "ein echtes Schul- oder Studienfach",
};
const slfChecker = AI.makeChecker({
  system: "Du bist ein strenger, fairer Schiedsrichter bei Stadt-Land-Fluss auf Deutsch (Spieler aus Österreich und Deutschland). " +
    "Jedes Item hat 'kategorie', 'regel' (was in dieser Kategorie zählt), 'buchstabe' und 'antwort'. Prüfe für jedes Item diese Voraussetzungen einzeln:\n" +
    "1. was: Schreibe in wenigen Wörtern, was die Antwort konkret ist, mit einem überprüfbaren Detail (z. B. 'Fluss in Bayern, mündet in die Donau', " +
    "'Hauptstadt von Peru'). Kannst du nichts Konkretes schreiben, lass es leer.\n" +
    "2. buchstabe: Beginnt die Antwort mit dem verlangten Buchstaben? Ein Artikel am Anfang (der, die, das, ein, al, el, the) zählt nicht mit, Ä=A, Ö=O, Ü=U.\n" +
    "3. echt: Gibt es das wirklich und kennst du es sicher? Bei Namen (Städte, Flüsse, Personen, Marken, Filme usw.) muss es allgemein bekannt oder leicht nachprüfbar sein; " +
    "etwas, das nur so klingt, als könnte es das geben, ist NICHT echt. Ganz unbekannte Bäche, Weiler oder Namen zählen nicht. " +
    "Nur bei offenen Kategorien wie Ausreden reicht es, dass es sinnvoll und verständlich ist. Erlaubt sind übliche Schreibweisen (auch international, arabisch, türkisch) " +
    "und Tippfehler von höchstens einem Buchstaben bei einem eindeutig erkennbaren Begriff.\n" +
    "4. kategorie: Erfüllt die Antwort genau die 'regel' der Kategorie? Ein Ort ist kein Fluss, ein Dorf keine Stadt, eine Stadt kein Land, ein Oberbegriff zählt nur, wenn die Regel ihn erlaubt.\n" +
    "Im Zweifel false: lieber einmal zu streng als etwas Ausgedachtes durchlassen. " +
    "Ist etwas false, gib in 'hint' einen ganz kurzen Grund auf Deutsch (höchstens 6 Wörter), sonst leer. " +
    "Antworte nur als JSON: {\"results\":[{\"i\":0,\"was\":\"...\",\"buchstabe\":true,\"echt\":true,\"kategorie\":true,\"hint\":\"\"}]}",
  render: items => JSON.stringify({ items:items.map((it, i) => ({ i, ...it })) }),
  temperature: 0,
  // Richtig nur, wenn ALLE Voraussetzungen erfüllt sind. Das entscheidet der Server, nicht ein Gesamturteil der KI.
  judge: x => {
    const yes = v => v === true || v === "true";
    const fail = !yes(x.buchstabe) ? "Falscher Anfangsbuchstabe" : !yes(x.echt) ? "Gibt es so nicht" : !yes(x.kategorie) ? "Passt nicht zur Kategorie" : "";
    return { ok:!fail, hint:fail ? String(x.hint || "").slice(0, 80) || fail : "", info:String(x.was || "").slice(0, 80) };
  },
});
/* ---------------- Gedächtnis gegen Wiederholungen ----------------
   Gezogene Fragen und Begriffe werden als kurze Kennungen gemerkt. Der Host-Browser speichert sie dauerhaft
   und schickt sie beim Erstellen eines Raums mit, so wiederholt sich auch nach Neustarts nichts, bis eine Liste durch ist. */
const hk = s => { let h = 5381; for (const ch of String(s)) h = ((h << 5) + h + ch.codePointAt(0)) | 0; return (h >>> 0).toString(36); };
const seenHas = (r, k) => r.seen.has(hk(k));
function seenAdd(r, k){ const h = hk(k); if (!r.seen.has(h)){ r.seen.add(h); r.seenOut.add.push(h); } }
function seenDel(r, k){ const h = hk(k); if (r.seen.delete(h)) r.seenOut.del.push(h); }
function flushSeen(r){
  const o = r.seenOut; if (!o.add.length && !o.del.length) return;
  const msg = `event: seen\ndata: ${JSON.stringify(o)}\n\n`;
  for (const c of r.clients) if (c.host) c.res.write(msg);
  r.seenOut = { add:[], del:[] };
}
// n Einträge ziehen, bevorzugt noch nicht gesehene; ist die Liste durch, fängt sie von vorne an
function drawFresh(r, list, keyOf, n, merken = true){
  // In der Probe nur die tatsächlich gespielte Frage aus dem Vorrat nehmen.
  if (r.g?.phase === "einstieg" && r.g.probe && r.g.kind !== "leo") n = Math.min(n, 1);
  let fresh = list.filter(x => !seenHas(r, keyOf(x)));
  if (fresh.length < n){ list.forEach(x => seenDel(r, keyOf(x))); fresh = list.slice(); }
  const auswahl = shuffle(fresh.slice());
  // Auch beim Neubeginn eines verbrauchten Fragenstapels nicht sofort die Probe wiederholen.
  if (r.g?.phase === "probeEnde" && auswahl.length > 1 && auswahl[0] === r.g.ersteAufgabe) auswahl.push(auswahl.shift());
  const out = auswahl.slice(0, n);
  if (merken) out.forEach(x => seenAdd(r, keyOf(x)));
  return out;
}

/* ---------------- Stadt-Land-Fluss-Blitz (jeder gegen jeden) ---------------- */
const SLF_LETTERS = "ABCDEFGHIJKLMNOPRSTUVWZ".split("");
const SLF_CATS = ["Stadt","Land","Fluss oder See","Tier","Vorname","Beruf","Essen","Obst oder Gemüse","Getränk","Süßigkeit oder Nachspeise",
  "Marke","Automarke","Sportart","Fußballer","Promi","Film oder Serie","Zeichentrickfigur oder Superheld","Körperteil","Kleidungsstück",
  "Musikinstrument","Pflanze oder Blume","Hauptstadt","Berg oder Gebirge","Insel","Gegenstand im Haushalt","Werkzeug","Spiel oder Spielzeug",
  "Hobby","Krankheit oder Wehwehchen","Etwas im Supermarkt","Etwas, das man im Koffer hat","Etwas Rundes","Etwas, das stinkt",
  "Verkehrsmittel","App oder Website","Videospiel","Gericht aus aller Welt","Islamische Persönlichkeit","Stadt in Österreich oder Deutschland",
  "Land in Afrika oder Asien","Ausrede fürs Zuspätkommen","Etwas, das man nicht verlieren will","Was man am Strand findet","Schulfach oder Uni-Fach"];
const SLF_MS = 120000, SLF_N = 5;
const slfNorm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss")
  .replace(/^(der|die|das|ein|eine|the|el|al)[\s-]+/, "").replace(/[^a-z0-9]+/g, " ").trim();
const slfLetterOk = (t, L) => slfNorm(t).charAt(0).toUpperCase() === L;
function slfStart(r, o){
  const probeBuchstabe = r.g?.phase === "probeEnde" ? r.g.letter : null;
  r.g = { kind:"slf", rounds:[3,5,8].includes(+o.rounds) ? +o.rounds : 5, round:-1, usedLetters:[], scores:{} };
  slfRound(r, probeBuchstabe);
}
function slfRound(r, probeBuchstabe){
  const g = r.g; g.round++;
  const letters = SLF_LETTERS.filter(L => L !== probeBuchstabe && !g.usedLetters.includes(L));
  g.letter = pickRand(letters.length ? letters : SLF_LETTERS); g.usedLetters.push(g.letter);
  g.cats = drawFresh(r, SLF_CATS, c => "sc|" + c, SLF_N);
  g.ans = {}; g.phase = "write"; g.stopBy = null; g.endAt = Date.now() + SLF_MS;
  setTimer(r, SLF_MS, () => slfStop(r, null));
}
// Antwort speichern. draft = noch am Tippen: nur merken (zählt, wenn die Zeit abläuft), noch nicht prüfen.
// seq verhindert, dass ein älterer Entwurf, der später ankommt, die fertige Antwort überschreibt.
function slfAnswer(r, p, ci, text, draft, seq){
  const g = r.g; if (g.phase !== "write" || !(ci >= 0 && ci < g.cats.length)) return;
  const sk = p.id + "|" + ci, sq = Number(seq) || 0; g.seq = g.seq || {};
  if (sq){ if (g.seq[sk] && sq < g.seq[sk]) return; g.seq[sk] = sq; }
  const row = g.ans[p.id] || (g.ans[p.id] = Array(g.cats.length).fill(null));
  const t = String(text || "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!t){ row[ci] = null; return; }
  if (row[ci] && slfNorm(row[ci].t) === slfNorm(t)){                // unverändert
    row[ci].t = t; if (!draft && row[ci].st === "draft") slfCheck(r, p, ci, row[ci]);
    return;
  }
  const e = { t, st:"draft", hint:"", by:"" }; row[ci] = e;
  if (!draft) slfCheck(r, p, ci, e);
}
// Ohne KI wenigstens offensichtlichen Unsinn abfangen: ein einzelner Buchstabe oder nur derselbe Buchstabe wiederholt
function slfRuleBad(t){
  const L = slfNorm(t).replace(/[^a-z]/g, "");
  if (L.length < 2) return "Nur ein Buchstabe";
  if (/^(.)\1+$/.test(L)) return "Kein echtes Wort";
  return "";
}
function slfCheck(r, p, ci, e, tries = 0){
  const g = r.g; e.st = "pend";
  if (!slfLetterOk(e.t, g.letter)){ e.st = "bad"; e.hint = "Fängt nicht mit " + g.letter + " an"; e.by = "regel"; return; }
  const rule = slfRuleBad(e.t); if (rule){ e.st = "bad"; e.hint = rule; e.by = "regel"; return; }
  if (!aiOn(r)){ e.st = "ok"; e.by = "auto"; slfMaybeStop(r, p); return; }
  const cat = g.cats[ci];
  slfChecker.check("slf|" + cat + "|" + g.letter + "|" + slfNorm(e.t), { kategorie:cat, regel:SLF_RULES[cat] || "", buchstabe:g.letter, antwort:e.t }, res => {
    if (r.g !== g || !g.ans[p.id] || g.ans[p.id][ci] !== e || e.by === "host") return;   // inzwischen geändert oder vom Host entschieden
    if (!res){
      // KI gerade nicht erreichbar (z. B. Minutenlimit): nicht einfach durchwinken, sondern kurz später nochmal versuchen
      if (tries < 6 && g.phase === "write"){ setTimeout(() => { if (r.g === g && g.ans[p.id] && g.ans[p.id][ci] === e && e.by !== "host") slfCheck(r, p, ci, e, tries + 1); }, 4000); return; }
      e.st = "ok"; e.by = "auto"; e.hint = "Ungeprüft, KI nicht erreichbar";   // zählt, der Host kann es streichen
    }
    else { e.st = res.ok ? "ok" : "bad"; e.hint = res.ok ? "" : (res.hint || "Passt nicht"); e.info = res.info || ""; e.by = "ki"; }
    slfMaybeStop(r, p); broadcast(r);
  });
}
function slfMaybeStop(r, p){
  const g = r.g; if (g.phase !== "write") return;
  const row = g.ans[p.id];
  if (row && row.every(e => e && e.st === "ok" && (e.by !== "auto" || !aiOn(r)))) slfStop(r, p.id);
}
function slfStop(r, pid){
  const g = r.g; if (g.phase !== "write") return;
  if (g.probe) return probeBeenden(r);
  clearTimer(r); g.phase = "review"; g.stopBy = pid; g.endAt = null;
  // Was noch als Entwurf im Feld stand, wird jetzt geprüft und zählt mit
  r.players.forEach(p => (g.ans[p.id] || []).forEach((e, ci) => { if (e && e.st === "draft") slfCheck(r, p, ci, e); }));
  const sc = slfScore(r), best = Object.entries(sc.tot).sort((a, b) => b[1] - a[1])[0];
  const nm = id => (r.players.find(x => x.id === id) || {}).name || "?";
}
// Klassische Wertung: einzige gültige Antwort 20, eigene Antwort 10, doppelte 5, leer/ungültig 0
function slfScore(r){
  const g = r.g, pts = {}, tot = {};
  r.players.forEach(p => { pts[p.id] = Array(g.cats.length).fill(0); tot[p.id] = 0; });
  g.cats.forEach((c, ci) => {
    const valid = r.players.filter(p => g.ans[p.id] && g.ans[p.id][ci] && g.ans[p.id][ci].st === "ok");
    const count = {}; valid.forEach(p => { const k = slfNorm(g.ans[p.id][ci].t); count[k] = (count[k] || 0) + 1; });
    valid.forEach(p => { const v = valid.length === 1 ? 20 : count[slfNorm(g.ans[p.id][ci].t)] === 1 ? 10 : 5; pts[p.id][ci] = v; tot[p.id] += v; });
  });
  return { pts, tot };
}
function slfToggle(r, pid, ci){
  const g = r.g; if (g.phase !== "review") return;
  const e = g.ans[pid] && g.ans[pid][ci]; if (!e) return;
  e.st = e.st === "ok" ? "bad" : "ok"; e.by = "host"; e.hint = e.st === "ok" ? "" : "Vom Host gestrichen";
}
function slfNext(r){
  const g = r.g; if (g.phase !== "review") return;
  const sc = slfScore(r); Object.entries(sc.tot).forEach(([id, v]) => g.scores[id] = (g.scores[id] || 0) + v);
  if (g.round + 1 >= g.rounds){ finish(r); return; }
  slfRound(r);
}

/* ---------------- Bluff-Runde (jeder gegen jeden) ----------------
   Alle erfinden eine falsche Antwort, dann tippen alle auf die echte.
   Echte Antwort gefunden: 2 Punkte. Jeder, der auf die eigene Lüge hereinfällt: 1 Punkt. */
const BLF_WRITE_MS = 75000, BLF_VOTE_MS = 45000;
const blfNice = t => { t = String(t || "").replace(/\s+/g, " ").trim().replace(/[.!]+$/, ""); return t.charAt(0).toUpperCase() + t.slice(1); };
const blfQ = g => BLF[g.order[g.round]];
function blfStart(r, o){
  const n = [5,8,10].includes(+o.rounds) ? +o.rounds : 8;
  const order = drawFresh(r, BLF.map((q, i) => i), i => "b|" + BLF[i][0], Math.min(n, BLF.length));
  r.g = { kind:"bluff", order, round:-1, scores:{} };
  blfRound(r);
}
function blfRound(r){
  const g = r.g; g.round++;
  g.lies = {}; g.votes = {}; g.opts = null; g.last = null; g.phase = "write";
  g.endAt = Date.now() + BLF_WRITE_MS; setTimer(r, BLF_WRITE_MS, () => blfVote(r));
}
// Gibt eine Fehlermeldung für den Spieler zurück oder null
function blfLie(r, p, text){
  const g = r.g; if (g.phase !== "write") return null;
  const t = blfNice(String(text || "").slice(0, 100)).slice(0, 80);
  if (!t) return "Bitte eine Antwort eingeben.";
  const a = blfQ(g)[1];
  if (isCorrect(t, a) || slfNorm(t) === slfNorm(a)) return "Das ist (fast) die richtige Antwort! Denk dir etwas Falsches aus.";
  g.lies[p.id] = t; blfMaybeVote(r); return null;
}
function blfMaybeVote(r){
  const g = r.g; if (!g || g.kind !== "bluff" || g.phase !== "write") return;
  const online = r.players.filter(p => p.conns > 0);
  if (online.length >= 2 && online.every(p => g.lies[p.id])) blfVote(r);
}
function blfVote(r){
  const g = r.g; if (g.phase !== "write") return;
  clearTimer(r);
  const groups = new Map();   // gleiche Lügen zusammenlegen, beide Autoren punkten
  Object.entries(g.lies).forEach(([pid, t]) => {
    if (!r.players.some(p => p.id === pid)) return;
    const k = slfNorm(t); if (!groups.has(k)) groups.set(k, { text:t, truth:false, by:[] }); groups.get(k).by.push(pid);
  });
  g.opts = shuffle([{ text:blfNice(blfQ(g)[1]), truth:true, by:[] }, ...groups.values()]).map((o, i) => ({ ...o, id:i }));
  if (g.opts.length < 2){ blfReveal(r); return; }
  g.phase = "vote"; g.endAt = Date.now() + BLF_VOTE_MS; setTimer(r, BLF_VOTE_MS, () => blfReveal(r));
}
function blfCast(r, p, oid){
  const g = r.g; if (g.phase !== "vote") return;
  const o = g.opts.find(x => x.id === oid); if (!o || o.by.includes(p.id)) return;
  g.votes[p.id] = oid; blfMaybeReveal(r);
}
function blfMaybeReveal(r){
  const g = r.g; if (!g || g.kind !== "bluff" || g.phase !== "vote") return;
  const online = r.players.filter(p => p.conns > 0);
  if (online.length && online.every(p => g.votes[p.id] != null)) blfReveal(r);
}
// Host streicht eine unpassende Lüge (nur in der Abstimmung, da sind die Texte ohnehin sichtbar)
function blfStrike(r, oid){
  const g = r.g; if (g.phase !== "vote") return;
  const o = g.opts.find(x => x.id === oid); if (!o || o.truth) return;
  g.opts = g.opts.filter(x => x !== o);
  Object.keys(g.votes).forEach(k => { if (g.votes[k] === oid) delete g.votes[k]; });
}
function blfReveal(r){
  const g = r.g; if (g.phase !== "write" && g.phase !== "vote") return;
  if (g.probe) return probeBeenden(r);
  clearTimer(r);
  if (!g.opts) g.opts = [{ text:blfNice(blfQ(g)[1]), truth:true, by:[], id:0 }];
  const pts = {}, add = (id, n) => pts[id] = (pts[id] || 0) + n;
  Object.entries(g.votes).forEach(([pid, oid]) => {
    const o = g.opts.find(x => x.id === oid); if (!o) return;
    if (o.truth) add(pid, 2); else o.by.forEach(a => { if (a !== pid) add(a, 1); });
  });
  Object.entries(pts).forEach(([id, n]) => g.scores[id] = (g.scores[id] || 0) + n);
  g.last = pts; g.phase = "reveal"; g.endAt = null;
  const nm = id => (r.players.find(x => x.id === id) || {}).name || "?";
  const fell = o => Object.keys(g.votes).filter(k => g.votes[k] === o.id).map(nm);
  const [q, a] = blfQ(g);
}
function blfNext(r){
  const g = r.g; if (g.phase !== "reveal") return;
  if (g.round + 1 >= g.order.length){ finish(r); return; }
  blfRound(r);
}

/* ---------------- Wer bin ich? (jeder gegen jeden) ----------------
   Bis zu 5 Hinweise nacheinander, von vage bis eindeutig. Richtig beim 1. Hinweis 5 Punkte, beim 5. noch 1.
   Nach einem falschen Tipp darf man erst beim nächsten Hinweis wieder raten. */
const WHO_PTS = [5,4,3,2,1];
const whoW = g => WHO[g.order[g.round]];
function whoStart(r, o){
  const n = [5,8,10].includes(+o.rounds) ? +o.rounds : 8;
  const tempo = [12,20,0].includes(+o.tempo) ? +o.tempo : 20;
  const order = drawFresh(r, WHO.map((w, i) => i), i => "w|" + WHO[i].a, Math.min(n, WHO.length));
  r.g = { kind:"who", order, round:-1, tempo, scores:{} };
  whoRound(r);
}
function whoRound(r){
  const g = r.g; g.round++;
  g.hint = 0; g.solved = {}; g.lock = {}; g.guesses = {}; g.phase = "hints";
  whoTimer(r);
}
function whoTimer(r){
  const g = r.g;
  if (!g.tempo){ clearTimer(r); g.endAt = null; return; }      // ohne Zeit: der Host schaltet weiter
  g.endAt = Date.now() + g.tempo * 1000; setTimer(r, g.tempo * 1000, () => whoNextHint(r));
}
function whoNextHint(r){
  const g = r.g; if (g.phase !== "hints") return;
  if (g.hint >= WHO_PTS.length - 1){ whoReveal(r); return; }
  g.hint++; whoTimer(r); whoMaybeReveal(r);
}
function whoGuess(r, p, text){
  const g = r.g; if (g.phase !== "hints" || g.solved[p.id] || g.lock[p.id] === g.hint) return;
  text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 60); if (!text) return;
  const W = whoW(g), h = g.hint, round = g.round;
  const e = { text, h, ok:null, pend:false }; (g.guesses[p.id] = g.guesses[p.id] || []).push(e);
  g.lock[p.id] = h;
  const done = ok => {
    e.pend = false; e.ok = ok;
    if (ok && !g.solved[p.id]){ g.solved[p.id] = { h, pts:g.probe ? 0 : WHO_PTS[h] }; if (!g.probe) g.scores[p.id] = (g.scores[p.id] || 0) + WHO_PTS[h]; }
    whoMaybeReveal(r);
  };
  if (isCorrect(text, W.a, W.alt)) return done(true);
  if (!aiOn(r)) return done(false);
  // Tippfehler-Check sagt nein: die KI darf noch auf andere Schreibweisen und Namen prüfen
  e.pend = true; let fired = false;
  const fin = res => { if (fired) return; fired = true; if (r.g !== g || g.round !== round) return; done(!!(res && res.ok)); broadcast(r); };
  setTimeout(() => fin(null), 7000);
  guessChecker.check("who|" + hk(W.a) + "|" + slfNorm(text), { frage:"Wer oder was bin ich? (" + W.cat + ")", loesung:W.a, eingabe:text }, fin);
}
function whoMaybeReveal(r){
  const g = r.g; if (!g || g.kind !== "who" || g.phase !== "hints") return;
  const online = r.players.filter(p => p.conns > 0); if (!online.length) return;
  const pend = online.some(p => (g.guesses[p.id] || []).some(e => e.pend));
  const last = g.hint >= WHO_PTS.length - 1;
  if (!pend && online.every(p => g.solved[p.id] || (last && g.lock[p.id] === g.hint))) whoReveal(r);
}
function whoReveal(r){
  const g = r.g; if (g.phase !== "hints") return;
  if (g.probe) return probeBeenden(r);
  clearTimer(r); g.phase = "reveal"; g.endAt = null;
  const W = whoW(g), nm = id => (r.players.find(x => x.id === id) || {}).name || "?";
  const solved = Object.entries(g.solved).sort((x, y) => x[1].h - y[1].h);
  const wrong = Object.entries(g.guesses).flatMap(([id, l]) => l.filter(e => e.ok === false).map(e => nm(id) + ": „" + e.text + "“"));
}
function whoNext(r){
  const g = r.g; if (g.phase !== "reveal") return;
  if (g.round + 1 >= g.order.length){ finish(r); return; }
  whoRound(r);
}
/* ---------------- Der Spion (jeder gegen jeden) ----------------
   Alle kennen denselben Ort, nur der Spion nicht. Fragen stellen, dann wird abgestimmt.
   Spion entlarvt: alle anderen +2. Wer selbst auf den Spion getippt hat: +1 extra.
   Entlarvter Spion errät noch den Ort: +3. Spion bleibt unerkannt: +4.
   Spion errät den Ort schon während der Fragerunde: +4, falsch geraten: alle anderen +2. */
const SPY_VOTE_MS = 60000, SPY_LAST_MS = 30000, SPY_PLACES = 16;
const spyP = g => SPY[g.order[g.round]];
function spyStart(r, o){
  const n = [3,5,8].includes(+o.rounds) ? +o.rounds : 5;
  const time = [180,300,420].includes(+o.time) ? +o.time : 300;
  const order = drawFresh(r, SPY.map((s, i) => i), i => "s|" + SPY[i].o, Math.min(n, SPY.length));
  r.g = { kind:"spy", order, round:-1, time, scores:{}, spyCount:{} };
  spyRound(r);
}
function spyRound(r){
  const g = r.g; g.round++;
  const pool = r.players.filter(p => p.conns > 0).length >= 3 ? r.players.filter(p => p.conns > 0) : r.players;
  if (!pool.length){ finish(r); return; }
  const min = Math.min(...pool.map(p => g.spyCount[p.id] || 0));
  const spy = pickRand(pool.filter(p => (g.spyCount[p.id] || 0) === min));
  g.spy = spy.id; g.spyCount[spy.id] = (g.spyCount[spy.id] || 0) + 1;
  const P = spyP(g), roles = shuffle(P.r.slice());
  g.roles = {}; r.players.forEach((p, i) => { if (p.id !== g.spy) g.roles[p.id] = roles[i % roles.length]; });
  const others = shuffle(SPY.map(s => s.o).filter(o => o !== P.o)).slice(0, SPY_PLACES - 1);
  g.places = [...others, P.o].sort((a, b) => a.localeCompare(b, "de"));
  g.starter = pickRand(r.players).id;
  g.ready = {}; g.votes = {}; g.guess = null; g.caught = null; g.outcome = null; g.last = null;
  g.phase = "talk";
  g.endAt = Date.now() + g.time * 1000; setTimer(r, g.time * 1000, () => spyVote(r));
}
// Mehr als die Hälfte will abstimmen: los geht's
function spyReady(r, p){
  const g = r.g; if (g.phase !== "talk") return;
  if (g.ready[p.id]) delete g.ready[p.id]; else g.ready[p.id] = true;
  spyMaybeVote(r);
}
function spyMaybeVote(r){
  const g = r.g; if (!g || g.kind !== "spy" || g.phase !== "talk") return;
  const online = r.players.filter(p => p.conns > 0);
  if (online.length && online.filter(p => g.ready[p.id]).length * 2 > online.length) spyVote(r);
}
function spyVote(r){
  const g = r.g; if (g.phase !== "talk") return;
  g.phase = "vote"; g.endAt = Date.now() + SPY_VOTE_MS; setTimer(r, SPY_VOTE_MS, () => spyTally(r));
}
function spyCast(r, p, target){
  const g = r.g; if (g.phase !== "vote" || target === p.id || !r.players.some(x => x.id === target)) return;
  g.votes[p.id] = target; spyMaybeTally(r);
}
function spyMaybeTally(r){
  const g = r.g; if (!g || g.kind !== "spy" || g.phase !== "vote") return;
  const online = r.players.filter(p => p.conns > 0);
  if (online.length && online.every(p => g.votes[p.id])) spyTally(r);
}
function spyTally(r){
  const g = r.g; if (g.phase !== "vote") return;
  clearTimer(r);
  const cnt = {}; Object.values(g.votes).forEach(t => cnt[t] = (cnt[t] || 0) + 1);
  const max = Math.max(0, ...Object.values(cnt)), top = Object.keys(cnt).filter(k => cnt[k] === max);
  g.accused = top.length === 1 ? top[0] : null;
  g.caught = g.accused === g.spy;
  if (g.caught && r.players.some(p => p.id === g.spy)){
    g.phase = "last"; g.endAt = Date.now() + SPY_LAST_MS; setTimer(r, SPY_LAST_MS, () => spyReveal(r, "caught"));
  } else spyReveal(r, g.caught ? "caught" : "escaped");
}
// Der Spion rät den Ort: in der Fragerunde (alles oder nichts) oder als letzte Chance nach dem Entlarven
function spyGuess(r, p, place){
  const g = r.g; if (p.id !== g.spy || (g.phase !== "talk" && g.phase !== "last") || !g.places.includes(place)) return;
  g.guess = place;
  const ok = place === spyP(g).o;
  if (g.phase === "talk") spyReveal(r, ok ? "guessOk" : "guessBad");
  else spyReveal(r, ok ? "lastOk" : "caught");
}
function spyReveal(r, outcome){
  const g = r.g; if (g.phase === "reveal" || g.phase === "end") return;
  if (g.probe) return probeBeenden(r);
  clearTimer(r);
  const pts = {}, add = (id, n) => pts[id] = (pts[id] || 0) + n;
  const others = r.players.filter(p => p.id !== g.spy);
  if (outcome === "guessOk") add(g.spy, 4);
  else if (outcome === "guessBad") others.forEach(p => add(p.id, 2));
  else {
    others.forEach(p => { if (g.votes[p.id] === g.spy) add(p.id, 1); });
    if (outcome === "escaped") add(g.spy, 4);
    else { others.forEach(p => add(p.id, 2)); if (outcome === "lastOk") add(g.spy, 3); }
  }
  Object.entries(pts).forEach(([id, n]) => g.scores[id] = (g.scores[id] || 0) + n);
  g.last = pts; g.outcome = outcome; g.phase = "reveal"; g.endAt = null;
  const nm = id => (r.players.find(x => x.id === id) || {}).name || "?";
  const what = { guessOk:"hat den Ort mitten in der Fragerunde erraten und gewinnt die Runde",
    guessBad:"hat sich verraten, weil er den Ort falsch geraten hat (" + g.guess + ")",
    escaped:"blieb unerkannt" + (g.accused ? ", stattdessen wurde " + nm(g.accused) + " verdächtigt" : ", die Abstimmung ging unentschieden aus"),
    caught:"wurde entlarvt" + (g.guess ? " und hat auch den Ort falsch geraten (" + g.guess + ")" : ""),
    lastOk:"wurde zwar entlarvt, hat aber in letzter Sekunde den Ort erraten" }[outcome];
}
function spyNext(r){
  const g = r.g; if (g.phase !== "reveal") return;
  if (g.round + 1 >= g.order.length){ finish(r); return; }
  spyRound(r);
}

/* ---------------- Stirnraten (Punkte pro Person) ----------------
   Jeder denkt sich für die nächste Person im Kreis eine Figur aus. Am Handy sieht man alle Figuren,
   nur die eigene nicht. Reihum stellt eine Person laut Ja/Nein-Fragen, bei einem „Nein“ ist die nächste dran.
   Wer dran ist, darf raten: richtig erkannt (oder von den anderen bestätigt) = gelöst.
   Punkte nach Reihenfolge: als Erste/r gelöst so viele Punkte wie Leute im Spiel, dann je einen weniger (mind. 1). */
const STN_TEMPO = [0, 60, 90];
function stnStart(r, o){
  const tempo = STN_TEMPO.includes(+o.tempo) ? +o.tempo : 0;
  const order = shuffle(r.players.map(p => p.id));
  const forWho = {}; order.forEach((id, i) => forWho[id] = order[(i + 1) % order.length]);
  r.g = { kind:"stn", phase:"write", order, forWho, ident:{}, tempo, scores:{}, solved:{}, nSolved:0,
          turn:null, turnN:0, lastGuess:null, endAt:null };
  r.players.forEach(p => { if (p.conns === 0) stnFill(r, p.id); });   // Bots und Abwesende: Vorschlag aus der Liste
  stnMaybePlay(r);
}
const stnIn = (g, id) => g.order.includes(id);
function stnSuggest(r){
  const used = new Set(Object.values(r.g.ident).map(e => slfNorm(e.t)));
  const free = STN.filter(t => !used.has(slfNorm(t)));
  return pickRand(free.length ? free : STN);
}
function stnFill(r, writer){ const g = r.g; if (!g.forWho[writer] || g.ident[g.forWho[writer]]) return; g.ident[g.forWho[writer]] = { t:stnSuggest(r), by:writer, auto:true }; }
function stnWrite(r, p, text){
  const g = r.g; if (g.phase !== "write" || !g.forWho[p.id]) return "Du bist in dieser Runde nicht dabei.";
  const t = String(text || "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!t) return "Bitte eine Person eingeben.";
  g.ident[g.forWho[p.id]] = { t, by:p.id };
  stnMaybePlay(r);
}
function stnMaybePlay(r){
  const g = r.g; if (!g || g.kind !== "stn" || g.phase !== "write") return;
  Object.keys(g.forWho).forEach(w => { const p = r.players.find(x => x.id === w); if (!p || p.bot) stnFill(r, w); });   // rausgeworfen oder Bot
  if (g.order.every(id => g.ident[id])) stnPlay(r);
}
function stnPlay(r){
  const g = r.g; if (g.phase !== "write") return;
  Object.keys(g.forWho).forEach(w => stnFill(r, w));
  g.phase = "play"; g.turn = null; stnNextTurn(r, true);
}
// Nächste Person, die noch nicht gelöst hat (Abwesende werden übersprungen, solange jemand anwesend ist)
function stnNextTurn(r, first){
  const g = r.g; if (g.phase !== "play") return;
  const open = g.order.filter(id => !g.solved[id] && r.players.some(p => p.id === id));
  if (!open.length){ stnReveal(r); return; }
  const online = open.filter(id => (r.players.find(p => p.id === id) || {}).conns > 0);
  const pool = online.length ? online : open;
  let i = first ? Math.floor(Math.random() * g.order.length) : g.order.indexOf(g.turn) + 1;
  for (let k = 0; k < g.order.length; k++){ const id = g.order[(i + k) % g.order.length]; if (pool.includes(id)){ g.turn = id; break; } }
  g.turnN++;
  if (g.tempo){ g.endAt = Date.now() + g.tempo * 1000; setTimer(r, g.tempo * 1000, () => stnNextTurn(r)); } else { g.endAt = null; clearTimer(r); }
}
// Person am Zug rausgeworfen: gleich die nächste. Wer nur offline ist (Handy gesperrt), bleibt dran: gefragt wird laut,
// das Handy braucht man nur zum Raten. Weiter geht es dann per Host („Nein, weiter“).
function stnFix(r){ const g = r.g; if (g && g.kind === "stn" && g.phase === "play" && g.turn && !r.players.some(p => p.id === g.turn)) stnNextTurn(r); }
function stnNo(r, n){ const g = r.g; if (g.phase === "play" && (n == null || +n === g.turnN)) stnNextTurn(r); }
function stnSolve(r, id, text){
  const g = r.g; if (g.solved[id]) return;
  const pts = g.probe ? 0 : Math.max(1, g.order.length - g.nSolved);
  g.solved[id] = { pts, rank:++g.nSolved, text };
  g.scores[id] = (g.scores[id] || 0) + pts;
}
function stnGuess(r, p, text){
  const g = r.g; if (g.phase !== "play" || g.turn !== p.id || g.solved[p.id]) return;
  const t = String(text || "").replace(/\s+/g, " ").trim().slice(0, 60); if (!t) return;
  const ok = isCorrect(t, g.ident[p.id].t, []);
  g.lastGuess = { id:p.id, text:t, ok, n:g.turnN };
  if (ok) stnSolve(r, p.id, t);
  stnNextTurn(r);   // richtig oder falsch: die nächste Person ist dran
}
// Die anderen dürfen einen als falsch gewerteten Tipp doch gelten lassen (z. B. andere Schreibweise)
function stnConfirm(r, p){
  const g = r.g, lg = g.lastGuess;
  if (g.phase !== "play" || !lg || lg.ok || lg.id === p.id || lg.n !== g.turnN - 1) return;   // nur den gerade abgegebenen Tipp
  lg.ok = true; lg.by = p.id; stnSolve(r, lg.id, lg.text);
  if (g.order.every(id => g.solved[id] || !r.players.some(x => x.id === id))) stnReveal(r);
}
function stnReveal(r){
  const g = r.g; if (g.phase === "reveal" || g.phase === "end") return;
  if (g.probe) return probeBeenden(r);
  clearTimer(r); g.phase = "reveal"; g.endAt = null;
  const nm = id => (r.players.find(x => x.id === id) || {}).name || "?";
}

/* ---------------- Mafia (über mehrere Partien, Punkte pro Person) ----------------
   Geheime Rollen: Mafia, Detektiv, Arzt, Bürger. Der Fernseher erzählt, die Handys sind geheim.
   Sonderrollen (einzeln abschaltbar): Pate (Mafia-Boss, wirkt auf den Detektiv unschuldig), Bürgermeister
   (kann sich tagsüber zeigen, dann zählt seine Stimme doppelt), Narr (spielt allein, gewinnt, wenn die Stadt
   ihn rauswählt), Vigilante (eine Kugel pro Partie, nachts).
   Nacht: Mafia wählt ein Opfer, Detektiv prüft eine Person, Arzt beschützt eine, Bürger tippen ihren Verdacht
   (so hat jeder eine Nachtaufgabe und niemand fällt auf). Tag: diskutieren, dann abstimmen.
   Ende: alle Mafia raus = Stadt gewinnt; Mafia so viele wie der Rest = Mafia gewinnt.
   Gewinnerseite: +2 pro Person, wer dabei noch lebt +1. */
const MAF_ROLES_MS = 45000, MAF_NIGHT_MS = 60000, MAF_MORNING_MS = 15000, MAF_VOTE_MS = 60000, MAF_HUNT_MS = 30000;
// „Augen zu“: Die Zeit zum Wählen beginnt nach der Ansage. Nur das Einschlafen hat eine Mindestdauer.
// Meldet sich der Fernseher nicht (zu, abgestürzt), geht es nach MAF_NARR_MAX trotzdem weiter.
const MAF_NARR_MAX = 60000, MAF_GHOST_MS = 1200;
const MAF_STEP_MS = 20000, MAF_AFTER = { sleep:2500, mafia:25000 };
const MAF_FOLGE_MS = 10000;   // „Augen zu“: so viel Zeit bleibt mindestens für eine Folgefrage
const mafKey = g => [g.round, g.night, g.phase, g.step || ""].join("|");
function mafTimed(r, min, after, fn, max){
  const g = r.g; g.narr = { at:Date.now(), min, after, fn }; g.endAt = null;
  setTimer(r, max || MAF_NARR_MAX, () => mafNarrDone(r));
}
function mafNarrDone(r){
  const g = r.g, n = g && g.narr; if (!n) return;
  mafShown(r, mafKey(g), 9);                             // Ansage durch: spätestens jetzt dürfen alle alles sehen
  g.narr = null; const ms = Math.max(n.after, n.min - (Date.now() - n.at));
  g.endAt = Date.now() + ms; setTimer(r, ms, n.fn); mafAuto(r);
}
// Aufdecken im Takt des Erzählers: Die Handys erfahren Opfer, Urteil und Sieger erst, wenn der Fernseher-Erzähler
// sie ausspricht (der Fernseher meldet „narrShow“: Stufe 1 = Opfer/Urteil, 2 = auch der Schuss des Vigilanten,
// 3 = auch Sieger, 9 = alles). 0.5 = „Augen auf“ gesagt: noch keine Nachricht, aber die Handys werden hell (wach).
// Ohne Meldung (Fernseher zu, Erzähler aus) gibt es alles spätestens nach MAF_REVEAL_MAX.
const MAF_REVEAL_MAX = 45000;
function mafShown(r, key, stage){
  const g = r.g; if (!g || g.kind !== "mafia" || key !== mafKey(g)) return;
  const s = g.shown && g.shown.key === key ? g.shown.stage : 0;
  if (stage > s){ g.shown = { key, stage }; broadcast(r); }
}
function mafRevealLater(r){ const g = r.g, k = mafKey(g); setTimeout(() => { if (r.g === g) mafShown(r, k, 9); }, MAF_REVEAL_MAX); }
// Wie weit der Erzähler schon verkündet hat (siehe oben), 9 = alles
function mafStage(g){
  if (!["morning", "verdict", "over"].includes(g.phase) && !(g.phase === "hunt" && g.step === "shot")) return 9;
  return g.shown && g.shown.key === mafKey(g) ? g.shown.stage : 0;
}
const MAF_NAMES = { mafia:"Mafia", boss:"Pate", det:"Detektiv", doc:"Arzt", cit:"Bürger", mayor:"Bürgermeister", jester:"Narr", vig:"Vigilante",
  witch:"Hexe", hunter:"Mujahid", cupid:"Amor", guard:"Bodyguard", clown:"Clown", seer:"Seher", tracker:"Spurenleser", fool:"Dorfdepp", judge:"Richter",
  medium:"Totenbeschwörer", twin:"Zwilling", elder:"Alter Mann", spy:"Spion", sab:"Saboteur", bomber:"Bombenleger", blackmail:"Erpresser",
  killer:"Serienmörder", exe:"Henker", survivor:"Überlebender", wild:"Wolfskind" };
// Sonderrollen, die der Host einschalten kann. Ohne Angabe: die ursprünglichen vier.
const MAF_EXTRA = ["boss", "mayor", "jester", "vig", "witch", "hunter", "cupid", "guard", "clown", "seer", "tracker", "fool", "judge", "medium", "twin", "elder",
                   "spy", "sab", "bomber", "blackmail", "killer", "exe", "survivor", "wild"];
const MAF_DEFAULT = ["boss", "mayor", "jester", "vig"];
const MAF_MAFIA_SPECIAL = ["spy", "sab", "bomber", "blackmail"];                  // nehmen Mafia-Plätze ein (ab 2 Mafiosi)
const MAF_TOWN_ORDER = ["jester", "mayor", "vig", "witch", "hunter", "cupid", "guard", "clown", "elder", "fool", "seer", "tracker", "judge", "medium", "twin",
                        "killer", "exe", "survivor", "wild"];
const MAF_MIN = { witch:6, hunter:6, cupid:6, guard:7, clown:7, elder:7, fool:7, seer:8, tracker:8, judge:8, medium:8, twin:8, killer:8, exe:8, survivor:8, wild:8 };
// Ohne eigene Nachtaufgabe: tippen nachts (Handy-Modus) nur einen Verdacht an
const MAF_PASSIVE = ["cit", "mayor", "jester", "clown", "hunter", "twin", "elder", "fool", "judge", "survivor", "exe", "wild"];
const mafBad = t => t === "mafia" || t === "boss" || MAF_MAFIA_SPECIAL.includes(t);   // gehört zur Mafia (gewinnt mit ihr)
const mafHidden = t => t === "boss" || t === "spy";                         // erscheinen Detektiv und Seher unschuldig
const mafStepOf = t => mafBad(t) ? "mafia" : t;                            // alle Mafiosi wachen gemeinsam auf
const mafIn = (r, id) => !!(id && r.g.alive[id] && r.players.some(p => p.id === id));   // lebt und ist noch im Raum
const mafLiving = r => r.players.filter(p => r.g.alive[p.id]);
const mafNochMafia = r => mafLiving(r).some(p => mafBad(r.g.roles[p.id]));
const mafWho = (r, t) => mafLiving(r).find(p => r.g.roles[p.id] === t);
function mafStart(r, o){
  const total = [1,3,5].includes(+o.rounds) ? +o.rounds : 3;
  const time = [120,180,300].includes(+o.time) ? +o.time : 180;
  const extra = Array.isArray(o.extra) ? MAF_EXTRA.filter(k => o.extra.includes(k)) : MAF_DEFAULT;
  r.g = { kind:"mafia", total, round:-1, time, nightMode:o.night === "phone" ? "phone" : "eyes", extra, scores:{}, mafCount:{} };
  mafRound(r);
}
function mafRound(r){
  const g = r.g; g.round++;
  const on = r.players.filter(p => p.conns > 0), pl = on.length >= 4 ? on : r.players;
  if (pl.length < 4){ finish(r); return; }
  const n = pl.length, mc = n >= 12 ? 4 : n >= 9 ? 3 : n >= 6 ? 2 : 1;
  // Fair: wer am seltensten Mafia war, ist zuerst dran (bei Gleichstand zufällig)
  const order = shuffle(pl.slice()).sort((a, b) => (g.mafCount[a.id] || 0) - (g.mafCount[b.id] || 0));
  g.roles = {};
  const ex = g.extra || MAF_DEFAULT, maf = shuffle(order.slice(0, mc));
  maf.forEach(p => { g.roles[p.id] = "mafia"; g.mafCount[p.id] = (g.mafCount[p.id] || 0) + 1; });
  let mi = 0;
  if (mc >= 2) for (const k of ["boss", ...MAF_MAFIA_SPECIAL]) if (ex.includes(k) && mi < mc) g.roles[maf[mi++].id] = k;
  const rest = shuffle(order.slice(mc));
  if (n >= 5) g.roles[rest.shift().id] = "det";
  g.roles[rest.shift().id] = "doc";
  // Sonderrollen nehmen Bürger-Plätze ein; ab 7 Personen bleibt mindestens ein normaler Bürger
  const keep = n >= 7 ? 1 : 0;
  for (const k of MAF_TOWN_ORDER){
    const need = k === "twin" ? 2 : 1;
    if (!ex.includes(k) || n < (MAF_MIN[k] || 0) || rest.length - need < keep) continue;
    for (let i = 0; i < need; i++) g.roles[rest.shift().id] = k;
  }
  rest.forEach(p => g.roles[p.id] = "cit");
  g.alive = {}; Object.keys(g.roles).forEach(id => g.alive[id] = true);
  g.night = 0; g.lastProtect = null; g.checks = {}; g.visions = {}; g.tracks = {}; g.tips = {}; g.acts = {}; g.acts2 = {}; g.votes = {}; g.ready = {};
  g.shotUsed = false; g.mayor = null; g.witch = { heal:true, poison:true }; g.healNow = false; g.love = []; g.lovers = null; g.elderHit = {}; g.foolHit = {};
  g.noVote = {}; g.mocked = {}; g.muted = null; g.sabUsed = false; g.bomb = {}; g.mediumUsed = false; g.ghostCall = null; g.judgeUsed = false; g.judgeCancel = false; g.judgeDecreeUsed = false; g.decree = null; g.clownUsed = false; g.exposed = {}; g.clownNews = null;
  g.hunted = {}; g.hunt = null; g.ann = null; g.mentor = null; g.turned = null; g.exeTarget = {};
  // Henker: bekommt eine unschuldige Person als Ziel
  Object.keys(g.roles).filter(id => g.roles[id] === "exe").forEach(id => {
    const opts = Object.keys(g.roles).filter(x => x !== id && !mafBad(g.roles[x]) && !["jester", "exe", "killer"].includes(g.roles[x]));
    if (opts.length) g.exeTarget[id] = pickRand(opts); else g.roles[id] = "jester";
  });
  g.news = null; g.verdict = null; g.winner = null; g.last = null; g.said = false; g.neu = {}; g.punkteVor = null;
  // Aufstellung vom Start: Wechselt später jemand die Rolle (Wolfskind, Henker), darf die Zählung das nicht verraten
  g.aufstellung = Object.values(g.roles); g.namen = {}; pl.forEach(p => g.namen[p.id] = p.name);
  g.phase = "roles"; g.step = null;
  mafTimed(r, MAF_ROLES_MS, 25000, () => mafNight(r), 180000);   // in der 1. Runde erklärt der Erzähler die Rollen: dafür länger warten
}
function mafReady(r, p){
  const g = r.g;
  if (g.phase === "roles" && g.roles[p.id]){ if (g.ready[p.id]) delete g.ready[p.id]; else g.ready[p.id] = true; }
  else if (g.phase === "day" && mafIn(r, p.id)){ if (g.ready[p.id]) delete g.ready[p.id]; else g.ready[p.id] = true; }
  mafAuto(r);
}
// Wolfskind wählt vor der ersten Nacht sein Vorbild
function mafMentor(r, p, id){
  const g = r.g;
  if (g.phase !== "roles" || g.roles[p.id] !== "wild" || id === p.id || !g.roles[id]) return;
  g.mentor = id; broadcast(r);
}
function mafNight(r){
  const g = r.g; if (g.phase !== "roles" && g.phase !== "verdict" && g.phase !== "hunt") return;
  if (mafEntschieden(r)) return;
  if (g.night === 0) mafWildPick(r);
  g.night++; g.acts = {}; g.acts2 = {}; g.ready = {}; g.news = null; g.verdict = null; g.hunt = null; g.closing = false; g.open = {}; g.pending = null; g.einig = null; g.phase = "night"; g.step = null;
  g.healNow = false; g.healDecided = false; g.ghostCall = null; g.muted = null; g.clownNews = null;
  if (g.nightMode === "eyes"){
    g.steps = mafSteps(r); g.ghost = mafGhosts(r);
    g.ghost.forEach(t => { g.mocked[t] = true; });   // jede tote Rolle wird nur einmal verarscht
    mafStep(r, 0); return;
  }
  const hexe = mafWho(r, "witch"); if (hexe && g.witch.heal && !g.witch.poison && mafNochMafia(r)) g.open[hexe.id] = true;   // muss kein Ziel wählen, darf aber noch heilen: auf ihr „fertig“ warten
  mafTimed(r, MAF_NIGHT_MS, MAF_NIGHT_MS, () => mafMorning(r));
}
// Der gerufene Geist hat noch keinen Verdacht genannt (und ist da)
const mafGeistOffen = r => { const c = r.g.ghostCall; return !!c && !c.tip && r.players.some(p => p.id === c.ghost && p.conns > 0); };
function mafWildPick(r){
  const g = r.g, w = Object.keys(g.roles).find(id => g.roles[id] === "wild");
  if (w && !g.mentor){ const opts = Object.keys(g.roles).filter(x => x !== w); if (opts.length) g.mentor = pickRand(opts); }
}
// Wer nachts aufgerufen wird: alle Rollen der Partie. Ist eine Rolle schon raus (dann ist sie ohnehin aufgedeckt), wird sie
// in der ersten Nacht danach noch einmal aufgerufen, nur damit der Erzähler sich über sie lustig macht („ghost“): kurz,
// ohne auf jemanden zu warten. Danach fällt ihr Schritt ganz weg (g.mocked).
// Amor nur in der ersten Nacht. Wer nichts mehr tun kann (Kugel weg, beide Tränke weg, Geist schon gerufen oder noch niemand tot),
// wird gar nicht aufgerufen, auch nicht zum Spott.
const MAF_NIGHT_ORDER = ["mafia", "killer", "witch", "guard", "doc", "det", "seer", "tracker", "medium", "vig"];
function mafSteps(r){
  const g = r.g, has = t => Object.values(g.roles).includes(t);
  const dead = t => t !== "mafia" && !mafWho(r, t), old = t => dead(t) && (g.mocked || {})[t];
  const mafia = mafNochMafia(r);
  function kann(t){
    if (t === "vig") return !g.shotUsed;
    if (t === "witch") return g.witch.poison || (g.witch.heal && mafia);
    if (t === "medium") return !g.mediumUsed && r.players.some(p => g.roles[p.id] && !g.alive[p.id]);
    return true;
  }
  return ["sleep", ...(has("cupid") && !g.lovers ? ["cupid"] : []), ...MAF_NIGHT_ORDER.filter(t => t === "mafia" ? mafia : has(t) && kann(t) && !old(t))];
}
const mafGhosts = r => mafSteps(r).filter(t => !["sleep", "mafia", "cupid"].includes(t) && !mafWho(r, t));
function mafStep(r, i){
  const g = r.g; if (g.phase !== "night") return;
  if (g.step === "cupid") mafLoveSeal(r);
  // Aus der Reihenfolge streichen, damit der Erzähler danach die richtige Rolle schlafen schickt.
  while (i < g.steps.length){
    const t = g.steps[i];
    if (t === "sleep" || g.ghost.includes(t)) break;
    if (t === "witch" && !g.witch.poison && mafWho(r, t)){
      g.stepI = i;
      mafSettle(r);
      if (mafIn(r, g.pending.victim)) break;   // nur Heiltrank: braucht ein Opfer
    } else if (t === "mafia" ? mafNochMafia(r) : mafWho(r, t)) break;
    g.steps.splice(i, 1);
  }
  if (i >= g.steps.length){ g.step = null; mafMorning(r); return; }
  g.stepI = i; g.step = g.steps[i]; g.done = {}; g.frist = {}; g.stepEnd = false; mafSettle(r);
  const extra = g.step === "mafia" && g.night === 1 ? 6000 : 0;   // in der 1. Nacht erkennt sich die Mafia erst
  if ((g.ghost || []).includes(g.step)){ mafTimed(r, 0, MAF_GHOST_MS, () => mafStep(r, i + 1)); return; }   // tot: nur der Spruch
  mafTimed(r, g.step === "sleep" ? 7000 : 0, (MAF_AFTER[g.step] || MAF_STEP_MS) + extra, () => mafStep(r, i + 1));
}
// Öffnet sich spät eine Folgefrage (Gift, Sabotage, zweite Liebe, Geist), bleibt genug Zeit dafür; je Frage nur einmal
function mafFrist(r, frage){
  const g = r.g;
  if (g.nightMode !== "eyes" || g.phase !== "night" || g.stepEnd || g.frist?.[frage]) return;
  (g.frist = g.frist || {})[frage] = true;
  if (g.narr || !g.endAt || g.endAt - Date.now() >= MAF_FOLGE_MS) return;   // während der Ansage läuft die Zeit noch nicht
  const i = g.stepI; g.endAt = Date.now() + MAF_FOLGE_MS; setTimer(r, MAF_FOLGE_MS, () => mafStep(r, i + 1));
}
// Gültige Ziele für die Nachtaufgabe (auch fürs Handy, damit es nur antippbare Namen zeigt)
function mafTargets(r, id){
  const g = r.g, role = g.roles[id], liv = mafLiving(r).map(p => p.id), others = liv.filter(x => x !== id);
  if (mafBad(role)) return liv.filter(x => !mafBad(g.roles[x]));
  switch (role){
    case "vig": return g.shotUsed ? [] : others;    // nur eine Kugel pro Partie
    case "doc": return liv.filter(x => x !== g.lastProtect);
    case "witch": return g.witch.poison ? others : [];
    case "cupid": return g.lovers ? [] : liv;
    case "medium": return g.mediumUsed ? [] : r.players.filter(p => g.roles[p.id] && !g.alive[p.id]).map(p => p.id);
    default: return others;
  }
}
// Zweite Nachtaufgabe der Mafia-Sonderrollen (zusätzlich zum gemeinsamen Opfer)
function mafTargets2(r, id){
  const g = r.g, role = g.roles[id], inno = mafLiving(r).map(p => p.id).filter(x => !mafBad(g.roles[x]));
  if (role === "sab") return g.sabUsed ? [] : inno;
  if (role === "bomber" || role === "blackmail") return inno;
  return [];
}
// Wer heute Nacht gesperrt ist (Saboteur): dessen Nachtaufgabe zählt nicht
function mafBlocked(r){
  const g = r.g, out = [], s = mafWho(r, "sab");
  if (s && !g.sabUsed && mafIn(r, g.acts2[s.id])) out.push(g.acts2[s.id]);
  return out;
}
const mafShows = t => MAF_NAMES[mafHidden(t) ? "cit" : t];   // was der Seher sieht
function mafAct(r, p, target, mehr){
  const g = r.g, role = g.roles[p.id];
  const skip = target === "skip" && ((role === "vig" && !g.shotUsed) || (role === "witch" && g.witch.poison) || (role === "medium" && !g.mediumUsed));
  if (g.phase !== "night" || !mafIn(r, p.id) || role === "cupid" || !(skip || mafTargets(r, p.id).includes(target))) return;
  if (g.nightMode === "eyes" && (g.step !== mafStepOf(role) || g.stepEnd)) return;   // nur wer gerade aufgerufen ist
  if (["det", "seer", "medium"].includes(role) && g.acts[p.id]) return;   // eine Überprüfung pro Nacht, ein Geist pro Partie
  const blocked = mafBlocked(r).includes(p.id);
  if (role === "det") (g.checks[p.id] = g.checks[p.id] || []).push({ night:g.night, id:target, blocked, mafia:!blocked && mafBad(g.roles[target]) && !mafHidden(g.roles[target]) });
  if (role === "seer") (g.visions[p.id] = g.visions[p.id] || []).push({ night:g.night, id:target, blocked, role:blocked ? null : mafShows(g.roles[target]) });
  if (role === "medium" && target !== "skip") { g.ghostCall = { medium:p.id, ghost:target, tip:null }; mafFrist(r, "geist"); }
  g.open[p.id] = !!mehr && g.nightMode !== "eyes" && !(role === "witch" && !mafNochMafia(r));   // Handy-Nacht: Schritt 2 steht noch aus, mafDone meldet ihn fertig
  g.acts[p.id] = target;
  if (g.nightMode === "eyes" && (!mafTargets2(r, p.id).length || g.acts2[p.id])) mafDone(r, p);
  else mafAuto(r);
}
function mafAct2(r, p, target){
  const g = r.g, role = g.roles[p.id];
  if (g.phase !== "night" || !mafIn(r, p.id) || !(target === "skip" || mafTargets2(r, p.id).includes(target))) return;
  if (g.nightMode === "eyes" && (g.step !== "mafia" || g.stepEnd || g.acts2[p.id])) return;
  g.acts2[p.id] = target;
  if (role === "bomber" && target !== "skip") g.bomb[p.id] = target;   // die Bombe bleibt liegen, bis er sie umlegt
  if (g.nightMode === "eyes" && g.acts[p.id]) mafDone(r, p);
  else broadcast(r);
}
// Hexe: Heiltrank für das Opfer der Mafia (an/aus)
function mafHeal(r, p, skip){
  const g = r.g;
  if (g.phase !== "night" || g.roles[p.id] !== "witch" || !mafIn(r, p.id) || !g.witch.heal) return;
  if (g.nightMode === "eyes"){
    if (g.step !== "witch" || g.stepEnd || g.healDecided || !mafIn(r, g.pending?.victim)) return;
    g.healDecided = true; g.healNow = !skip;   // auch „Nicht heilen“ übersteht ein Neuladen
    if (!g.witch.poison) return mafDone(r, p);
    mafFrist(r, "gift");
  } else g.healNow = !g.healNow;
  broadcast(r);
}
// „Augen zu“: Der letzte Tipp meldet die Rolle fertig, auch wenn danach die Verbindung abreißt.
function mafDone(r, p){
  const g = r.g, role = g.roles[p.id];
  if (g.phase === "night" && g.nightMode !== "eyes"){ if (g.open[p.id]){ g.open[p.id] = false; mafAuto(r); } return; }
  if (g.phase !== "night" || g.nightMode !== "eyes" || !mafIn(r, p.id) || g.step !== mafStepOf(role) || g.stepEnd) return;
  g.done = g.done || {}; g.done[p.id] = true;
  mafAuto(r); broadcast(r);
}
// Amor: zwei Verliebte antippen (ein drittes ersetzt das ältere)
function mafLove(r, p, id){
  const g = r.g;
  if (g.phase !== "night" || g.roles[p.id] !== "cupid" || g.lovers || !mafIn(r, id)) return;
  if (g.nightMode === "eyes" && (g.step !== "cupid" || g.stepEnd || g.love.includes(id))) return;
  g.love = g.love.includes(id) ? g.love.filter(x => x !== id) : [...g.love, id].slice(-2);
  if (g.love.length === 2) g.acts[p.id] = "love"; else delete g.acts[p.id];
  if (g.nightMode === "eyes" && g.love.length === 2) return mafDone(r, p);
  if (g.love.length === 1) mafFrist(r, "liebe");
  mafAuto(r); broadcast(r);
}
function mafLoveSeal(r){
  const g = r.g; if (g.lovers || !Object.values(g.roles).includes("cupid")) return;
  const pick = g.love.filter(id => g.alive[id]), opts = shuffle(mafLiving(r).map(p => p.id).filter(id => !pick.includes(id)));
  while (pick.length < 2 && opts.length) pick.push(opts.shift());   // (g.love kennt nur Leute, die noch da sind)
  if (pick.length === 2) g.lovers = pick;
}
// Totenbeschwörer: der gerufene Geist nennt einen Verdacht
function mafTip(r, p, id){
  const g = r.g, c = g.ghostCall;
  if (g.phase !== "night" || !c || c.ghost !== p.id || c.tip || !mafIn(r, id)) return;
  if (g.nightMode === "eyes" && (g.step !== "medium" || g.stepEnd)) return;
  c.tip = id; mafAuto(r); broadcast(r);
}
// Richter: bricht einmal pro Partie die Abstimmung ab
function mafJudge(r, p){
  const g = r.g;
  if (g.phase !== "vote" || g.roles[p.id] !== "judge" || !mafIn(r, p.id) || g.judgeUsed) return;
  g.judgeUsed = true; g.judgeCancel = true; mafTally(r);
}
// Richter: urteilt einmal pro Partie allein und wirft jemanden raus, ganz ohne Abstimmung in dieser Runde
function mafDecree(r, p, target){
  const g = r.g;
  if (!["day", "vote"].includes(g.phase) || g.roles[p.id] !== "judge" || !mafIn(r, p.id) || g.judgeDecreeUsed || target === p.id || !mafIn(r, target)) return;
  g.judgeDecreeUsed = true; g.decree = target;
  if (g.phase === "day"){ g.phase = "vote"; g.votes = {}; }
  mafTally(r);
}
// Clown: deckt einmal pro Partie am Tag die Rolle einer Person vor allen auf
function mafClown(r, p, target){
  const g = r.g;
  if (!["morning", "day", "vote"].includes(g.phase) || g.roles[p.id] !== "clown" || !mafIn(r, p.id) || g.clownUsed || target === p.id || !mafIn(r, target) || g.exposed[target]) return;
  g.clownUsed = true; g.exposed[target] = g.roles[target]; g.clownNews = { by:p.id, target }; broadcast(r);
}
function mafVictim(r){
  const g = r.g, blk = mafBlocked(r), maf = mafLiving(r).filter(p => mafBad(g.roles[p.id]) && !blk.includes(p.id));
  if (g.nightMode === "eyes" && g.einig && mafIn(r, g.einig)) return g.einig;   // die Einigung der Verbundenen gilt, wie am Handy angezeigt
  const cnt = {}; maf.forEach(p => { const t = g.acts[p.id]; if (mafIn(r, t) && !mafBad(g.roles[t])) cnt[t] = (cnt[t] || 0) + 1; });
  const max = Math.max(0, ...Object.values(cnt)), top = Object.keys(cnt).filter(k => cnt[k] === max);
  return top.length ? pickRand(top) : null;   // uneinig: zufällig eines der meistgewählten Ziele
}
// Ist die Mafia fertig (kann nichts mehr ändern)? Dann das Opfer festlegen: Morgen und Vorab-Ansage nutzen dasselbe.
function mafSettle(r){
  const g = r.g; if (g.phase !== "night" || g.pending) return;
  const past = g.nightMode !== "eyes" ? g.closing : !g.steps.slice(g.stepI).includes("mafia");
  if (past) g.pending = { victim:mafVictim(r) };
}
// Wer stirbt noch mit: Verliebte und die Bombe des Bombenlegers (ändert dead und more)
function mafCascade(r, dead, more){
  const g = r.g, gone = id => !g.alive[id] || dead.includes(id);
  for (let i = 0; i < dead.length; i++){
    const id = dead[i];
    if (g.lovers && g.lovers.includes(id)){ const o = g.lovers.find(x => x !== id); if (!gone(o)){ dead.push(o); more.push({ id:o, how:"love" }); } }
    if (g.roles[id] === "bomber" && g.bomb[id] && !gone(g.bomb[id])){ dead.push(g.bomb[id]); more.push({ id:g.bomb[id], how:"bomb" }); }
  }
  return dead;
}
// Nach Todesfällen: Wolfskind wechselt zur Mafia, Henker ohne Ziel wird zum Narren
function mafAfterDeaths(r){
  const g = r.g, alt = { ...g.roles }; g.neu = {};
  Object.keys(g.roles).forEach(id => {
    if (g.roles[id] === "wild" && g.alive[id] && g.mentor && !g.alive[g.mentor]){ g.roles[id] = "mafia"; g.turned = id; }
    if (g.roles[id] === "exe" && g.alive[id] && g.exeTarget[id] && !g.alive[g.exeTarget[id]]) g.roles[id] = "jester";
    if (g.roles[id] !== alt[id]) g.neu[id] = alt[id];
  });
}
// Was am Morgen herauskommt, nach jetzigem Stand (auch für die Vorschau des Erzählers).
// Der Arzt schützt vor der Mafia, dem Serienmörder und der Kugel des Vigilanten. Der Bodyguard stirbt statt seines Schützlings.
// Die Hexe heilt nur das Opfer der Mafia, ihr Gift wirkt immer. Der Alte Mann übersteht den ersten Angriff der Mafia.
function mafOutcome(r){
  const g = r.g, blk = mafBlocked(r), who = t => { const p = mafWho(r, t); return p && !blk.includes(p.id) ? p : null; };
  const aimOf = t => { const p = who(t); return p && mafIn(r, g.acts[p.id]) ? g.acts[p.id] : null; };
  const target = g.pending && (!g.pending.victim || mafIn(r, g.pending.victim)) ? g.pending.victim : mafVictim(r);
  const prot = aimOf("doc"), guard = who("guard"), guarded = aimOf("guard");
  const w = who("witch"), heal = !!(w && g.witch.heal && g.healNow && target), poison = w && g.witch.poison ? aimOf("witch") : null;
  const aim = g.shotUsed ? null : aimOf("vig"), kill = aimOf("killer");
  const dead = [], more = [];
  const shield = t => guard && guarded === t && guard.id !== t && !dead.includes(guard.id) ? (dead.push(guard.id), more.push({ id:guard.id, how:"guard" }), true) : false;
  let victim = null, saved = false, savedBy = null;
  if (target){
    if (target === prot){ saved = true; savedBy = "doc"; }
    else if (shield(target)){ saved = true; savedBy = "guard"; }
    else if (heal){ saved = true; savedBy = "witch"; }
    else if (g.roles[target] === "elder" && !g.elderHit[target]){ saved = true; savedBy = "elder"; }
    else { victim = target; dead.push(target); }
  }
  const shot = aim && aim !== prot && !dead.includes(aim) ? aim : null, shotSaved = !!aim && aim === prot && aim !== target;
  if (shot) dead.push(shot);
  if (kill && !dead.includes(kill)){
    if (kill === prot) more.push({ id:kill, how:"killSaved" });
    else if (!shield(kill)){ dead.push(kill); more.push({ id:kill, how:"killer" }); }
  }
  if (poison && !dead.includes(poison)){ dead.push(poison); more.push({ id:poison, how:"poison" }); }
  mafCascade(r, dead, more);
  return { target, prot, aim, victim, saved, savedBy, shot, shotSaved, heal, poison, dead, more };
}
// Wen hat jemand heute Nacht besucht? (für den Spurenleser; Leute ohne Nachtaufgabe bleiben zu Hause)
function mafVisit(r, id){
  const g = r.g, role = g.roles[id];
  if (!role || MAF_PASSIVE.includes(role) || mafBlocked(r).includes(id)) return null;
  if (role === "cupid") return g.night === 1 && g.love[0] ? g.love[0] : null;
  const t = g.acts[id]; return mafIn(r, t) || (role === "medium" && g.roles[t]) ? t : null;
}
function mafMorning(r){
  const g = r.g; if (g.phase !== "night") return;
  clearTimer(r); g.narr = null;
  mafLoveSeal(r);
  const liv = mafLiving(r), o = mafOutcome(r), blk = mafBlocked(r);
  // Ergebnisse der Nacht, solange alle noch leben, wie sie die Nacht begonnen haben
  liv.filter(p => g.roles[p.id] === "tracker" && !blk.includes(p.id) && mafIn(r, g.acts[p.id])).forEach(p =>
    (g.tracks[p.id] = g.tracks[p.id] || []).push({ night:g.night, id:g.acts[p.id], visit:mafVisit(r, g.acts[p.id]) }));
  const c = g.ghostCall;
  if (c && mafIn(r, c.medium) && !blk.includes(c.medium)){ (g.tips[c.medium] = g.tips[c.medium] || []).push({ night:g.night, ghost:c.ghost, tip:c.tip }); g.mediumUsed = true; }
  g.ghostCall = null;
  const bm = mafWho(r, "blackmail");
  g.muted = bm && !blk.includes(bm.id) && mafIn(r, g.acts2[bm.id]) ? g.acts2[bm.id] : null;
  const sab = mafWho(r, "sab"); if (sab && mafIn(r, g.acts2[sab.id])) g.sabUsed = true;
  g.pending = null; g.lastProtect = o.prot;
  if (o.aim) g.shotUsed = true;
  if (o.savedBy === "elder") g.elderHit[o.target] = true;
  if (o.heal) g.witch.heal = false;
  if (o.poison) g.witch.poison = false;
  g.healNow = false;
  o.dead.forEach(id => g.alive[id] = false);
  if (g.muted && !g.alive[g.muted]) g.muted = null;
  mafAfterDeaths(r);
  // Verdacht der Bürger (harmlos, macht ihre Nachtaufgabe sinnvoll)
  const sus = {}; liv.forEach(p => { const t = g.acts[p.id]; if (MAF_PASSIVE.includes(g.roles[p.id]) && mafIn(r, t)) sus[t] = (sus[t] || 0) + 1; });
  const smax = Math.max(0, ...Object.values(sus)), stop = Object.keys(sus).filter(k => sus[k] === smax);
  g.news = { victim:o.victim, saved:o.saved, savedBy:o.savedBy, shot:o.shot, shotSaved:o.shotSaved, more:o.more, muted:g.muted,
             suspect:stop.length === 1 ? stop[0] : null, sus:smax };
  g.phase = "morning"; g.ann = "news"; mafRevealLater(r);
  if (!mafHunter(r) && mafWin(r)) return;
  mafTimed(r, MAF_MORNING_MS, 5000, () => mafHuntStart(r, "day") || mafDay(r));
  const nm = id => (r.players.find(x => x.id === id) || {}).name || "?", rn = id => MAF_NAMES[g.roles[id]];
  const HOW = { guard:"ist als Bodyguard für jemanden gestorben", killer:"wurde vom Serienmörder erwischt", poison:"wurde von der Hexe vergiftet", love:"ist vor Liebeskummer gestorben", bomb:"wurde von der Bombe des Bombenlegers erwischt" };
}
function mafDay(r){
  const g = r.g; if (g.phase !== "morning" && g.phase !== "hunt") return;
  if (mafEntschieden(r)) return;
  g.phase = "day"; g.step = null; g.ready = {}; mafTimed(r, 0, g.time * 1000, () => mafVote(r));
}
// Mujahid: Ist er gestorben und hat noch nicht geschossen, nimmt er jetzt jemanden mit
const mafHunter = r => Object.keys(r.g.roles).find(id => r.g.roles[id] === "hunter" && !r.g.alive[id] && !r.g.hunted[id] && r.players.some(p => p.id === id));
function mafHuntStart(r, then){
  const g = r.g, id = mafHunter(r); if (!id) return false;
  clearTimer(r); g.narr = null;
  g.hunted[id] = true; g.hunt = { id, then, target:null, more:[] }; g.phase = "hunt"; g.step = "aim";
  mafTimed(r, MAF_HUNT_MS, MAF_HUNT_MS, () => mafShoot(r, null, null));
  return true;
}
function mafShoot(r, p, target){
  const g = r.g, h = g.hunt; if (g.phase !== "hunt" || g.step !== "aim" || (p && p.id !== h.id)) return;
  if (p && target === "skip") target = null;             // „Verzichten“
  else if (p && !(mafIn(r, target) && target !== h.id)) return;
  clearTimer(r); g.narr = null;
  g.neu = {};
  if (target){ const dead = mafCascade(r, [target], h.more); dead.forEach(x => g.alive[x] = false); h.target = target; mafAfterDeaths(r); }
  g.step = "shot"; g.ann = "hunt"; mafRevealLater(r);
  mafTimed(r, 3000, 4000, () => mafHuntDone(r));
}
function mafHuntDone(r){
  const g = r.g; if (g.phase !== "hunt") return;
  if (mafWin(r)) return;
  if (g.hunt.then === "day") mafDay(r); else mafNight(r);
}
function mafVote(r){
  const g = r.g; if (g.phase !== "day") return;
  g.phase = "vote"; g.votes = {}; mafTimed(r, 0, MAF_VOTE_MS, () => mafTally(r));
}
// Bürgermeister zeigt sich: ab jetzt zählt seine Stimme doppelt, alle wissen, wer er ist
function mafMayor(r, p){
  const g = r.g; if (!["morning", "day", "vote"].includes(g.phase) || g.roles[p.id] !== "mayor" || !mafIn(r, p.id) || g.mayor) return;
  g.mayor = p.id; broadcast(r);
}
const mafWeight = (g, id) => g.mayor === id ? 2 : 1;
const mafCanVote = (r, id) => mafIn(r, id) && !r.g.noVote[id] && r.g.muted !== id;   // Dorfdepp nach Rauswahl, Erpresste
function mafCount(r){
  const g = r.g, cnt = {}; let skip = 0;
  Object.entries(g.votes).forEach(([v, t]) => { if (!mafCanVote(r, v)) return; const w = mafWeight(g, v); if (t === "skip") skip += w; else if (mafIn(r, t)) cnt[t] = (cnt[t] || 0) + w; });
  const max = Math.max(0, ...Object.values(cnt)), top = Object.keys(cnt).filter(k => cnt[k] === max);
  return { cnt, skip, max, top, out:top.length === 1 && max > skip ? top[0] : null };
}
function mafCast(r, p, target){
  const g = r.g; if (g.phase !== "vote" || !mafCanVote(r, p.id)) return;
  if (target !== "skip" && (!mafIn(r, target) || target === p.id)) return;
  g.votes[p.id] = target; mafAuto(r);
}
// Raus ist, wer allein die meisten Stimmen hat und mehr als „Niemand“. Gleichstand: keiner.
// Der Dorfdepp überlebt seine erste Rauswahl (darf dann nicht mehr abstimmen), der Richter kann die Abstimmung abbrechen.
function mafTally(r){
  const g = r.g; if (g.phase !== "vote") return;
  if (g.probe) return probeBeenden(r);
  clearTimer(r); g.narr = null;
  g.neu = {};
  const { skip, max, top } = mafCount(r), cancel = g.judgeCancel, decree = g.decree; g.judgeCancel = false; g.decree = null;
  const out = decree || (cancel ? null : mafCount(r).out), fool = !!out && g.roles[out] === "fool" && !g.foolHit[out], more = [];
  const role = out ? g.roles[out] : null, exe = out && Object.keys(g.exeTarget).find(e => g.exeTarget[e] === out && g.roles[e] === "exe" && g.alive[e]);
  if (fool){ g.foolHit[out] = true; g.noVote[out] = true; }
  else if (out){ mafCascade(r, [out], more).forEach(x => g.alive[x] = false); }
  g.verdict = { out, tie:!cancel && !decree && top.length > 1, skip, max, fool, cancel:!!cancel, decree:!!decree, more };
  g.phase = "verdict"; g.ann = "verdict"; g.endAt = null; mafRevealLater(r);
  if (out && !fool && role === "jester"){ mafWin(r, "jester", out); return; }   // genau das wollte der Narr
  if (exe && !fool){ mafWin(r, "exe", exe); return; }                           // der Henker hat sein Ziel
  mafAfterDeaths(r);
  if (mafHunter(r)){ mafTimed(r, 0, 3000, () => mafHuntStart(r, "night")); }
  else if (mafWin(r)) return;
  const nm = id => (r.players.find(x => x.id === id) || {}).name || "?";
}
// Für den Erzähler: was gleich verkündet wird (nur der Fernseher bekommt das, nie ein Handy)
function mafPreview(r){
  const g = r.g, nm = id => (r.players.find(x => x.id === id) || {}).name || "?", role = id => MAF_NAMES[g.roles[id]];
  // win: endet das Spiel, wenn diese Leute rausfliegen? Dann sagt der Erzähler gleich die Schlussansage (mit dem Mujahid noch nicht)
  const win = (...gone) => { const all = mafCascade(r, gone.filter(Boolean), []); return all.some(id => g.roles[id] === "hunter" && !g.hunted[id]) ? null : mafWinner(r, all); };
  const vwin = id => g.roles[id] === "jester" ? "jester" : Object.keys(g.exeTarget).some(e => g.exeTarget[e] === id && g.roles[e] === "exe" && g.alive[e]) ? "exe" : g.roles[id] === "fool" && !g.foolHit[id] ? null : win(id);
  const mores = list => list.map(m => ({ name:nm(m.id), role:role(m.id), how:m.how }));
  if (g.phase === "night" && g.pending){   // was Arzt, Hexe usw. noch machen, steht evtl. nicht fest: Varianten vorbereiten
    const o = mafOutcome(r);
    const mk = (v, saved, s, ss, by, more) => ({ victim:v ? nm(v) : null, victimRole:v ? role(v) : null, saved, savedBy:saved ? by : null, shot:s ? nm(s) : null, shotRole:s ? role(s) : null,
                                                  shotSaved:ss, more:mores(more || []), win:win(v, s, ...(more || []).filter(m => !/Saved$/.test(m.how)).map(m => m.id)) });
    const list = [mk(o.victim, o.saved, o.shot, o.shotSaved, o.savedBy, o.more)];
    if (o.target) list.push(mk(o.target, false, null, false), mk(null, true, null, false, "doc"));
    const seen = new Set(); return { news:list.filter(n => { const k = JSON.stringify(n); if (seen.has(k)) return false; seen.add(k); return true; }) };
  }
  const verdictOf = id => { if (g.roles[id] === "fool" && !g.foolHit[id]) return { out:nm(id), outRole:role(id), fool:true, more:[] };
    const more = []; mafCascade(r, [id], more); return { out:nm(id), outRole:role(id), more:mores(more), win:vwin(id) }; };
  if (g.phase === "day")   // schon während der Diskussion alle möglichen Urteile vorbereiten (der Mac hat da Zeit)
    return { also:mafLiving(r).map(p => verdictOf(p.id)) };
  if (g.phase === "vote"){
    const { cnt, top, out } = mafCount(r);
    // Die letzte Stimme kann noch alles drehen: auch die Urteile für alle anderen vorbereiten (mit den meisten Stimmen zuerst)
    const also = mafLiving(r).filter(p => p.id !== out).sort((a, b) => (cnt[b.id] || 0) - (cnt[a.id] || 0)).map(p => verdictOf(p.id));
    return { verdict:out ? verdictOf(out) : { tie:top.length > 1 }, also };
  }
  return null;
}
// Wer gewinnt, wenn diese Leute (zusätzlich) raus sind? Narr, Henker und Überlebender zählen dabei zum Rest der Stadt.
// Ein gemischtes Liebespaar gewinnt, wenn nur noch die beiden leben. Solange der Serienmörder lebt, gewinnt keine Seite;
// er gewinnt, wenn höchstens noch einer neben ihm lebt.
function mafWinner(r, gone = []){
  const g = r.g, liv = mafLiving(r).filter(p => !gone.includes(p.id)), ids = liv.map(p => p.id), m = liv.filter(p => mafBad(g.roles[p.id])).length;
  if (g.lovers && g.lovers.length === 2 && liv.length === 2 && g.lovers.every(x => ids.includes(x)) && mafBad(g.roles[g.lovers[0]]) !== mafBad(g.roles[g.lovers[1]])) return "lovers";
  if (liv.some(p => g.roles[p.id] === "killer")) return liv.length <= 2 ? "killer" : null;
  return m === 0 ? "town" : m >= liv.length - m ? "mafia" : null;
}
const mafSide = t => mafBad(t) ? "mafia" : ["jester", "exe", "killer", "survivor"].includes(t) ? t : "town";
function mafWin(r, force, allein){
  const g = r.g, w = force || mafWinner(r);
  if (!w) return false;
  if (g.probe){ probeBeenden(r); return true; }
  clearTimer(r); g.narr = null;
  // Gewinnerseite +2, wer noch lebt +1; Narr, Henker, Serienmörder und Liebespaar allein +3; Überlebender lebend +2
  const pts = {};
  Object.keys(g.roles).forEach(id => {
    const t = g.roles[id];
    if (w === "lovers"){ if (g.lovers.includes(id)) pts[id] = 3; }
    else if (mafSide(t) === w && (!allein || id === allein)) pts[id] = ["jester", "exe", "killer"].includes(w) ? 3 : 2 + (g.alive[id] ? 1 : 0);
    if (t === "survivor" && g.alive[id]) pts[id] = (pts[id] || 0) + 2;
  });
  g.punkteVor = { ...g.scores };
  Object.entries(pts).forEach(([id, n]) => g.scores[id] = (g.scores[id] || 0) + n);
  g.said = g.phase === "hunt" || !g.ann;   // die Nachricht ist schon durch, es fehlt nur noch der Sieger
  g.winner = w; g.last = pts; g.phase = "over"; g.step = null; g.endAt = null;
  if (g.said) g.shown = { key:mafKey(g), stage:2 };
  mafRevealLater(r);
  const nm = id => (r.players.find(x => x.id === id) || {}).name || "?";
  const WT = { town:"Die Stadt hat alle Mafiosi gefunden und gewinnt.", mafia:"Die Mafia hat die Stadt übernommen und gewinnt.",
    jester:"Die Stadt hat den Narren rausgewählt, genau das wollte er: Der Narr gewinnt allein.", exe:"Die Stadt hat genau das Ziel des Henkers rausgewählt: Der Henker gewinnt allein.",
    killer:"Der Serienmörder hat alle anderen überlebt und gewinnt allein.", lovers:"Nur noch das Liebespaar lebt: Die beiden Verliebten gewinnen zusammen." };
  return true;
}
// Vom Host aus dem Raum geworfen: zählt ab jetzt als ausgeschieden. Was an der Person hing, wird gelöst; ist die Partie
// damit entschieden, endet sie gleich (nachts am Morgen, bei einer laufenden Ansage direkt danach).
function mafRauswurf(r){
  const g = r.g; if (!g || g.kind !== "mafia" || g.phase === "over") return;
  const weg = Object.keys(g.roles).filter(id => g.alive[id] && !r.players.some(p => p.id === id)); if (!weg.length) return;
  weg.forEach(id => { g.alive[id] = false; if (!mafBad(g.roles[id]) && !mafWho(r, g.roles[id])) g.mocked[g.roles[id]] = true; });   // ist nicht tot, sondern weg: kein Spott
  if (g.phase === "roles" && weg.includes(g.mentor)) g.mentor = null;      // vor der ersten Nacht: neu wählen
  g.love = g.love.filter(id => g.alive[id]);
  if (g.lovers && g.lovers.some(id => weg.includes(id))) g.lovers = [];    // kein Liebeskummer, aber auch kein neues Paar
  Object.keys(g.bomb).forEach(id => { if (weg.includes(g.bomb[id])) delete g.bomb[id]; });
  if (g.ghostCall && !r.players.some(p => p.id === g.ghostCall.ghost)) g.ghostCall.tip = null;
  mafAfterDeaths(r); g.neu = {};
  if (g.phase === "night" && g.nightMode !== "eyes" && !mafNochMafia(r)){
    const hexe = mafWho(r, "witch");
    if (hexe && !g.witch.poison) g.open[hexe.id] = false;
  }
  if (g.phase === "hunt" && g.step === "aim" && weg.concat(g.hunt.id).some(id => id === g.hunt.id && !r.players.some(p => p.id === id))) mafShoot(r, null, null);
  else if (["roles", "day", "vote"].includes(g.phase)) mafEntschieden(r);
  else if (g.phase === "night" && g.step === "mafia" && !mafLiving(r).some(p => mafBad(g.roles[p.id]))){ clearTimer(r); g.narr = null; mafStep(r, g.stepI + 1); }
}
// Sieg ohne neue Nachricht (nach einem Rauswurf)
function mafEntschieden(r){
  const g = r.g; if (g.probe || !mafWinner(r)) return false;
  g.ann = null; g.news = null; g.verdict = null; g.hunt = null;
  return mafWin(r);
}
// Alle fertig? Dann automatisch weiter (auch nach Verbindungsabbruch oder Rauswurf)
function mafAuto(r){
  const g = r.g; if (!g || g.kind !== "mafia" || g.narr) return;   // erst die Ansage ausreden lassen
  if (g.phase === "roles"){
    const on = r.players.filter(p => p.conns > 0 && g.roles[p.id]);
    if (on.length && on.every(p => g.ready[p.id])) mafNight(r);
  } else if (g.phase === "night" && g.nightMode !== "eyes"){
    const on = mafLiving(r).filter(p => p.conns > 0), maf = on.filter(p => mafBad(g.roles[p.id]));
    const agree = maf.every(p => g.acts[p.id]) && new Set(maf.map(p => g.acts[p.id])).size <= 1;   // Mafia muss sich einig sein
    // Alle fertig: noch 3 Sekunden, damit z. B. der Detektiv sein Ergebnis in Ruhe sieht
    if (on.length && on.every(p => g.acts[p.id] || !mafTargets(r, p.id).length) && !on.some(p => g.open[p.id]) && !mafGeistOffen(r) && agree && !g.closing){ g.closing = true; mafSettle(r); g.endAt = Date.now() + 3000; setTimer(r, 3000, () => mafMorning(r)); }
  } else if (g.phase === "night" && g.step && g.step !== "sleep" && !g.stepEnd && !(g.ghost || []).includes(g.step)){
    const on = mafLiving(r).filter(p => p.conns > 0 && mafStepOf(g.roles[p.id]) === g.step), d = g.done || {};
    const agree = g.step !== "mafia" || (on.every(p => g.acts[p.id]) && new Set(on.map(p => g.acts[p.id])).size <= 1);
    if (g.step === "mafia"){
      g.einig = on.length && agree ? g.acts[on[0].id] : null;
      if (g.einig && on.some(p => !g.acts2[p.id] && mafTargets2(r, p.id).length)) mafFrist(r, "zweite");
    }
    if (on.length && on.every(p => d[p.id]) && agree && !(g.step === "medium" && mafGeistOffen(r))){
      // Auch beim letzten möglichen Tipp bleibt das Prüfergebnis noch vier Sekunden lesbar.
      const i = g.stepI, ms = ["det", "seer"].includes(g.step) ? 4000 : 1500;
      g.stepEnd = true; mafSettle(r); g.endAt = Date.now() + ms; setTimer(r, ms, () => mafStep(r, i + 1));
    }
  } else if (g.phase === "day"){
    const on = mafLiving(r).filter(p => p.conns > 0);
    if (on.length && on.filter(p => g.ready[p.id]).length * 2 > on.length) mafVote(r);
  } else if (g.phase === "vote"){
    const on = mafLiving(r).filter(p => p.conns > 0 && mafCanVote(r, p.id));
    if (on.length && on.every(p => g.votes[p.id])) mafTally(r);
  }
}
// Host-Knopf: eine Phase weiter
function mafAdvance(r){
  const g = r.g;
  if (g.phase === "roles") mafNight(r);
  else if (g.phase === "verdict"){ if (!mafHuntStart(r, "night")) mafNight(r); }
  else if (g.phase === "night"){ if (g.nightMode === "eyes") mafStep(r, g.stepI + 1); else mafMorning(r); }
  else if (g.phase === "morning"){ if (!mafHuntStart(r, "day")) mafDay(r); }
  else if (g.phase === "hunt"){ if (g.step === "aim") mafShoot(r, null, null); else mafHuntDone(r); }
  else if (g.phase === "day") mafVote(r);
  else if (g.phase === "vote") mafTally(r);
  else if (g.phase === "over"){ if (g.round + 1 >= g.total) finish(r); else mafRound(r); }
}

/* ---------------- Wortbombe (Team gegen Team, laut rufen) ----------------
   Die Bombe hat immer eine Person. Sie ruft laut ein passendes Wort und tippt „Weiter“, dann springt die Bombe
   zur nächsten Person im nächsten Team. Kurz nach einer Übergabe dürfen die anderen Teams Einspruch einlegen,
   dann springt die Bombe zurück. Die Laufzeit ist geheim. Beim Knall bekommen alle anderen Teams einen Punkt. */
const WB_FUSE = { kurz:[15,35], normal:[25,55], lang:[40,80] };
const WB_SAFE = 3000, WB_LOCK = 1000, WB_OBJ = 4000, WB_AUTO = 9000, WB_GONE = 3000;   // WB_GONE: so lange darf der Halter offline sein
function wbStart(r, o){
  const probeThema = r.g?.phase === "probeEnde" ? r.g.topic : null;
  r.g = { kind:"wb", goal:[3,5,7].includes(+o.goal) ? +o.goal : 5, art:["themen","teile","mix"].includes(o.art) ? o.art : "mix",
          fuse:WB_FUSE[o.fuse] ? o.fuse : "normal", teamScores:Array(r.teamCount).fill(0), round:0, pi:{}, turnT:pickRand(activeTeams(r)) };
  wbRound(r, probeThema);
}
function wbTopic(r, probeThema){
  const g = r.g, themen = g.art === "themen" || (g.art === "mix" && Math.random() < 0.6);
  const list = themen ? WB.themen.map(t => ["thema", t]) : WB.teile, key = x => "w|" + x[0] + "|" + x[1];
  let opts = list.filter(x => !seenHas(r, key(x)));
  if (!opts.length){ list.forEach(x => seenDel(r, key(x))); opts = list.slice(); }
  if (probeThema && opts.length > 1) opts = opts.filter(([k,t]) => k !== probeThema.k || t !== probeThema.t);
  const x = pickRand(opts); seenAdd(r, key(x)); return { k:x[0], t:x[1] };
}
// Reihum im Team, Leute ohne Verbindung werden übersprungen (Bots spielen mit)
function wbPick(r, t){
  const g = r.g, ms = membersOf(r, t), on = ms.filter(p => p.conns > 0 || p.bot), list = on.length ? on : ms;
  if (!list.length) return null;
  const i = (g.pi[t] || 0) % list.length; g.pi[t] = i + 1; return list[i].id;
}
const wbNextTeam = (r, t) => { const at = activeTeams(r); return at[(at.indexOf(t) + 1) % at.length] ?? at[0]; };
const wbTeamOf = r => { const p = r.players.find(x => x.id === r.g.holder); return p ? p.team : r.g.turnT; };
function wbRound(r, probeThema){
  const g = r.g; clearTimer(r);
  if (!activeTeams(r).includes(g.turnT)) g.turnT = activeTeams(r)[0];
  Object.assign(g, { round:g.round + 1, topic:wbTopic(r, probeThema), phase:"ready", boom:null, log:[], prev:null, passN:0, runAt:null, endAt:null });
  g.holder = wbPick(r, g.turnT); g.passAt = Date.now();
}
function wbLight(r){   // Zündschnur an, die Laufzeit bleibt geheim
  const g = r.g; if (g.phase !== "ready") return;
  const [a, b] = WB_FUSE[g.fuse];
  g.phase = "run"; g.runAt = g.passAt = Date.now(); g.boomAt = g.runAt + (a + Math.random() * (b - a)) * 1000;
  wbArm(r); wbBot(r);
}
function wbArm(r){ const g = r.g; setTimer(r, Math.max(0, g.boomAt - Date.now()), () => wbBoom(r)); }
function wbGive(r, id){
  const g = r.g, now = Date.now();
  g.holder = id; g.passAt = now; g.passN++;
  if (g.boomAt - now < WB_SAFE){ g.boomAt = now + WB_SAFE; wbArm(r); }   // direkt nach der Übergabe knallt es nie
  wbBot(r); wbFix(r);   // neuer Halter gerade offline (z. B. nach Einspruch): auch dann weiterreichen
}
// p = Halter am Handy, null = Host (Leertaste) oder Bot
function wbPass(r, p){
  const g = r.g; if (g.phase !== "run") return;
  if (p && (p.id !== g.holder || Date.now() - g.passAt < WB_LOCK)) return;
  const fromT = wbTeamOf(r), toT = wbNextTeam(r, fromT), to = wbPick(r, toT);
  if (!to) return;
  g.prev = { id:g.holder, team:fromT, to:toT, n:g.passN + 1, obj:false };
  g.log.push({ id:g.holder, team:fromT }); if (g.log.length > 60) g.log.shift();
  g.turnT = toT; wbGive(r, to);
}
function wbObject(r, p){
  const g = r.g, pv = g.prev;
  if (g.phase !== "run" || !pv || pv.obj || pv.n !== g.passN || p.team === pv.team || Date.now() - g.passAt > WB_OBJ) return;
  if (!r.players.some(x => x.id === pv.id)) return;
  pv.obj = true; pv.by = p.id;
  g.pi[pv.to] = Math.max(0, (g.pi[pv.to] || 1) - 1);   // die Person, die sie bekommen hat, ist beim nächsten Mal wieder dran
  const last = g.log[g.log.length - 1]; if (last) last.obj = true;
  g.turnT = pv.team; wbGive(r, pv.id);
}
function wbBoom(r){
  const g = r.g; if (g.phase !== "run") return;
  if (g.probe){ probeBeenden(r); r.g.probeKnall = true; return; }
  const t = wbTeamOf(r);
  activeTeams(r).forEach(x => { if (x !== t) g.teamScores[x]++; });
  g.phase = "boom"; g.boom = { id:g.holder, team:t }; g.turnT = t;   // wer explodiert ist, fängt die nächste Runde an
  setTimer(r, WB_AUTO, () => { if (r.g === g && g.phase === "boom") wbNext(r); });
}
function wbNext(r){
  const g = r.g;
  if (g.phase === "ready"){ if (Date.now() - g.passAt >= WB_LOCK) wbLight(r); }   // Doppelklick auf „Nächste Runde“ zündet nicht gleich
  else if (g.phase === "boom"){ if (g.teamScores.some(s => s >= g.goal)) finish(r); else wbRound(r); }
}
function wbBot(r){
  const g = r.g, p = r.players.find(x => x.id === g.holder), n = g.passN;
  if (!p || !p.bot || g.phase !== "run") return;
  setTimeout(() => { if (r.g === g && g.phase === "run" && g.passN === n){ wbPass(r, null); broadcast(r); } }, 1500 + Math.random() * 3500);
}
// Halter weg (rausgeworfen): Bombe geht an die nächste Person im selben Team
function wbFix(r){
  const g = r.g; if (!g || g.kind !== "wb" || (g.phase !== "run" && g.phase !== "ready")) return;
  const h = r.players.find(x => x.id === g.holder);
  if (h){ wbGone(r, h); return; }
  let t = g.turnT; if (!activeTeams(r).includes(t)) t = g.turnT = activeTeams(r)[0];
  const id = t != null ? wbPick(r, t) : null; if (!id) return;
  if (g.phase === "run") wbGive(r, id); else g.holder = id;
}

// Halter offline (Handy gesperrt, Netz weg): nach WB_GONE geht die Bombe an die nächste Person im selben Team, die online ist
function wbGone(r, h){
  const g = r.g, key = g.round + "|" + g.passN + "|" + h.id;
  if (h.bot || h.conns > 0 || g.goneKey === key) return;
  g.goneKey = key;
  setTimeout(() => {
    if (r.g !== g || (g.phase !== "run" && g.phase !== "ready") || g.round + "|" + g.passN + "|" + g.holder !== key) return;
    const h2 = r.players.find(x => x.id === g.holder); if (!h2 || h2.conns > 0) return;
    if (!membersOf(r, h2.team).some(p => p !== h2 && (p.conns > 0 || p.bot))) return;   // niemand sonst im Team online: bleibt
    const id = wbPick(r, h2.team); if (!id || id === h2.id) return;
    if (g.phase === "run") wbGive(r, id); else { g.holder = id; g.passAt = Date.now(); }
    broadcast(r);
  }, WB_GONE);
}

// Wenn alle (die online sind) fertig sind, geht es automatisch weiter. Auch nach einem Verbindungsabbruch prüfen.
function autoAdvance(r){ if (aufTafel(r.g)) return; schMaybeAuto(r); blfMaybeVote(r); blfMaybeReveal(r); whoMaybeReveal(r); spyMaybeVote(r); spyMaybeTally(r); mafAuto(r); stnMaybePlay(r); stnFix(r); wbFix(r); }

/* ---------------- Spielende ---------------- */
const SOLO_GAMES = ["slf", "bluff", "who", "spy", "mafia", "stn"];
function finish(r){
  const g = r.g; clearTimer(r);
  if (g.probe) return probeBeenden(r);
  let ranking;
  if ((g.kind === "sch" && g.mode === "solo") || SOLO_GAMES.includes(g.kind))
    ranking = r.players.map(p => ({ id:p.id, name:p.name, team:p.team, score:g.scores[p.id] || 0 })).sort((a,b) => b.score - a.score);
  else
    ranking = activeTeams(r).map(t => ({ name:r.teamNames[t], team:t, score:g.teamScores[t] })).sort((a,b) => b.score - a.score);
  // Gleiche Punktzahl, gleicher Platz (z. B. 1, 1, 3).
  ranking.forEach((x, i) => { x.rank = i && x.score === ranking[i-1].score ? ranking[i-1].rank : i+1; });
  g.phase = "end"; g.endAt = null; g.ranking = ranking;
  g.feierAt = r.fx && ranking.length > 1 && ranking[ranking.length - 1].rank > 1 ? Date.now() + 5400 : null;   // Siegerehrung am Fernseher, die Handys verraten vorher nichts
}

/* ---------------- Ansichten ---------------- */
let lanCache = null, lanAt = 0;
function lanUrls(){
  if (lanCache && Date.now() - lanAt < 15000) return lanCache;
  const out = []; lanCache = out; lanAt = Date.now();
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list || []) if (a.family === "IPv4" && !a.internal) out.push(`http://${a.address}:${PORT}`);
  return out;
}
// Reaktionen vom Handy (👏 😂 😱 🥁): nur in Lobby, Auflösungen und am Ende, nie bei Spion und Mafia.
// Sperre 3 s pro Person, höchstens 3 gleichzeitig am Fernseher (jede bleibt 2,5 s in der Liste).
const REACT_E = ["klatsch", "lach", "schreck", "tusch"], REACT_SPERRE = 3000, REACT_DAUER = 2500, REACT_MAX = 3;
const REACT_PHASEN = ["reveal", "result", "review", "boom", "end"];
function reactOk(r){ const g = r.g; return !g || (g.kind !== "spy" && g.kind !== "mafia" && REACT_PHASEN.includes(g.phase)); }
const reactsJetzt = r => (r.reacts || []).filter(x => Date.now() - x.at < REACT_DAUER);
function react(r, p, e){
  const now = Date.now();
  if (!REACT_E.includes(e) || !reactOk(r)) return { ok:false };
  if (now - (p.reactAt || 0) < REACT_SPERRE) return { ok:false, wait:true };
  r.reacts = reactsJetzt(r); if (r.reacts.length >= REACT_MAX) return { ok:false, voll:true };
  p.reactAt = now; r.reactN = (r.reactN || 0) + 1; r.reacts.push({ n:r.reactN, e, at:now });
  setTimeout(() => { if (rooms.get(r.code) === r) broadcast(r); }, REACT_DAUER + 50);   // aus der Liste nehmen
  return { ok:true };
}

function view(r, me, host){
  const g = r.g;
  const v = {
    now:Date.now(), code:r.code, host:!!host, urls:lanUrls(),
    you: me ? { id:me.id, name:me.name, team:me.team, av:me.av } : null,
    reactOk:reactOk(r), reacts: host ? reactsJetzt(r).map(x => ({ n:x.n, e:x.e })) : undefined,
    teamCount:r.teamCount,
    teams:[...Array(r.teamCount).keys()].map(t => ({ name:r.teamNames[t], members:membersOf(r,t).map(p => ({ id:p.id, name:p.name, av:p.av, online:p.conns > 0, bot:!!p.bot })) })),
    game:g ? g.kind : null, lastResult:r.lastResult, schCats:SCH_CATS, leoCats:LEO.pool.map(c => c.name),
    ai: host ? { ...AI.status(), enabled:r.ai !== false } : undefined,
    voice: host ? (voiceOnline() ? voice.tag || true : false) : undefined   // Mac-Stimme verbunden? (welche Stimme)
  };
  if (!g) return v;
  v.phase = g.phase; v.endAt = g.endAt || null; v.ranking = g.ranking || null; v.feierAt = g.feierAt || null;
  if (g.probe) v.probe = true;
  if (g.mitEinstieg) v.mitEinstieg = true;
  if (aufTafel(g)){
    if (g.phase === "einstieg") v.schritt = g.schritt;
    if (host && g.probeKnall) v.probeKnall = true;
    return v;
  }
  if (g.teamScores) v.teamScores = g.teamScores;
  const nameOf = id => (r.players.find(p => p.id === id) || {}).name || ((r.g && r.g.namen) || {})[id] || "?";   // namen: auch wer inzwischen aus dem Raum geworfen wurde

  if (g.kind === "sch"){
    const Q = SCH[g.order[g.round]], show = g.phase !== "guess";
    Object.assign(v, { mode:g.mode, round:g.round, total:g.order.length, time:g.time,
      q:{ text:Q[0], unit:Q[2], cat:Q[3], year:schJahr(Q) },
      answer: show ? { value:Q[1], note:Q[4] || "" } : null,
      scores:g.scores,
      guesses: r.players.map(p => ({ id:p.id, name:p.name, team:p.team, submitted:g.guesses[p.id] != null,
        value: show || p === me ? (g.guesses[p.id] ?? null) : null,
        pts: show && g.last ? g.last.pts[p.id] || 0 : 0, hit: show && g.last ? !!g.last.hit[p.id] : false })),
      closest: show && g.last ? g.last.closest : [] });
  }
  if (g.kind === "leo"){
    v.board = { cats:g.cats.map(i => LEO.pool[i].name), rows:g.rows.map(lv => ({ lv, value:LEO_VALUES[lv] })), used:g.used };
    v.turn = g.turn;
    if (g.cur){
      const [q, a, note] = leoEntry(r), c = g.cur, res = g.phase === "result";
      v.cur = { cat:leoCat(g, c.ci).name, value:c.v, q, ok:c.ok, winner:c.winner, stage:c.stage, turn0:c.turn0, next:leoNext(r, c.turn0),
                answer: res ? a : null, note: res ? (note || "") : null,
                canSwap: g.phase === "all" && c.stage === "own" && !Object.keys(c.ans).length,
                waiting: !!c.waitEnd, secs:(c.stage === "own" ? OWN_MS : STEAL_MS) / 1000,
                // Texte sieht nur das eigene Team; die falsche Antwort des Teams am Zug sehen beim Klauen alle
                ans: activeTeams(r).map(t => { const e = c.ans[t];
                  if (!e) return { team:t, done:false };
                  const show = res || (me && me.team === t) || (c.stage === "steal" && t === c.turn0);
                  return { team:t, done:true, text:show ? e.text : null, by:show ? nameOf(e.by) : null, pend:e.pend,
                           ok:res || (c.stage === "steal" && t === c.turn0) ? e.ok : null, sec:Math.round(e.at / 100) / 10, pts:res ? (c.pts[t] || 0) : 0, byHost:!!e.byHost }; }) };
    }
  }
  if (g.kind === "slf"){
    const review = g.phase === "review", sc = slfScore(r);
    Object.assign(v, { letter:g.letter, cats:g.cats, round:g.round, rounds:g.rounds, stopBy:g.stopBy ? nameOf(g.stopBy) : null,
      scores:g.scores, roundPts: review ? sc.tot : null,
      mine: me && g.ans ? (g.ans[me.id] || []).map(e => e && { t:e.t, st:e.st, hint:e.hint }) : null,
      prog: r.players.map(p => { const row = (g.ans && g.ans[p.id]) || []; return { id:p.id, name:p.name, online:p.conns > 0,
        ok:row.filter(e => e && e.st === "ok").length, filled:row.filter(Boolean).length }; }),
      table: review ? g.cats.map((c, ci) => r.players.map(p => { const e = (g.ans[p.id] || [])[ci];
        return { id:p.id, name:p.name, t:e ? e.t : "", st:e ? e.st : "empty", hint:e ? e.hint : "", info:e && e.st === "ok" ? e.info || "" : "", by:e ? e.by : "", pts:(sc.pts[p.id] || [])[ci] || 0 }; })) : null });
  }
  if (g.kind === "bluff"){
    const [q, a, cat, note] = blfQ(g), rev = g.phase === "reveal";
    const voters = o => Object.keys(g.votes).filter(k => g.votes[k] === o.id).map(nameOf);
    Object.assign(v, { round:g.round, total:g.order.length, q, cat:cat || "", scores:g.scores, roundPts: rev ? g.last : null,
      truth: rev ? blfNice(a) : null, note: rev ? (note || "") : null,
      myLie: me ? g.lies[me.id] || null : null, myVote: me ? (g.votes[me.id] ?? null) : null,
      prog: r.players.map(p => ({ id:p.id, name:p.name, online:p.conns > 0, wrote:!!g.lies[p.id], voted:g.votes[p.id] != null })),
      // Wer was geschrieben hat und welche die echte ist, erst bei der Auflösung
      opts: g.opts && g.phase !== "write" ? g.opts.map(o => ({ id:o.id, text:o.text, mine: !!me && o.by.includes(me.id),
        truth: rev ? o.truth : undefined, by: rev ? o.by.map(nameOf) : undefined, voters: rev ? voters(o) : undefined })) : null });
  }
  if (g.kind === "who"){
    const W = whoW(g), rev = g.phase === "reveal";
    Object.assign(v, { round:g.round, total:g.order.length, cat:W.cat, hints:W.h.slice(0, rev ? W.h.length : g.hint + 1), hint:g.hint,
      pts:WHO_PTS[g.hint], tempo:g.tempo, scores:g.scores, answer: rev ? W.a : null,
      prog: r.players.map(p => { const s = g.solved[p.id], gs = g.guesses[p.id] || [];
        return { id:p.id, name:p.name, online:p.conns > 0, solved:!!s, pts:s ? s.pts : 0, at:s ? s.h + 1 : null,
                 locked:!s && g.lock[p.id] === g.hint, guesses: rev ? gs.map(e => ({ text:e.text, ok:e.ok })) : undefined }; }),
      mine: me ? { solved:g.solved[me.id] || null, locked:!g.solved[me.id] && g.lock[me.id] === g.hint,
                   last:(g.guesses[me.id] || []).slice(-1)[0] || null } : null });
  }
  if (g.kind === "spy"){
    const rev = g.phase === "reveal", isSpy = !!me && me.id === g.spy;
    Object.assign(v, { round:g.round, total:g.order.length, time:g.time, places:g.places, starter:nameOf(g.starter), scores:g.scores,
      roundPts: rev ? g.last : null, outcome: rev ? g.outcome : null, guess: rev || g.phase === "last" ? g.guess : null,
      place: rev ? spyP(g).o : null, spyName: rev || g.phase === "last" ? nameOf(g.spy) : null, spyId: rev || g.phase === "last" ? g.spy : null,
      accused: rev && g.accused ? nameOf(g.accused) : null,
      prog: r.players.map(p => ({ id:p.id, name:p.name, online:p.conns > 0, ready:!!g.ready[p.id], voted:!!g.votes[p.id],
        votes: rev ? Object.values(g.votes).filter(t => t === p.id).length : undefined,
        voteFor: rev && g.votes[p.id] ? nameOf(g.votes[p.id]) : undefined, role: rev ? g.roles[p.id] || null : undefined })),
      // Geheim: nur das eigene Handy erfährt Ort und Rolle bzw. dass man der Spion ist
      mine: me ? { spy:isSpy, place:isSpy ? null : spyP(g).o, role:isSpy ? null : g.roles[me.id] || null,
                   ready:!!g.ready[me.id], vote:g.votes[me.id] || null } : null });
  }
  if (g.kind === "wb"){
    const pl = id => { const p = r.players.find(x => x.id === id); return p ? { id, name:p.name, av:p.av, team:p.team } : { id, name:"?", av:null, team:null }; };
    const pv = g.prev, objOpen = g.phase === "run" && !!pv && !pv.obj && pv.n === g.passN;
    Object.assign(v, { goal:g.goal, round:g.round, topic:g.topic, art:g.art, fuse:g.fuse, turn:g.turnT, holder:g.holder ? pl(g.holder) : null,
      passAt:g.passAt, passN:g.passN, runAt:g.runAt, lock:WB_LOCK, objMs:WB_OBJ, passes:g.log.length,
      log:g.log.slice(-8).map(x => ({ name:pl(x.id).name, team:x.team, obj:!!x.obj })),
      prev: pv ? { name:pl(pv.id).name, team:pv.team, obj:pv.obj, byName:pv.by ? nameOf(pv.by) : null } : null,
      objOpen, boom: g.boom ? { ...pl(g.boom.id), team:g.boom.team } : null,
      isHolder: !!me && me.id === g.holder, canObject: !!me && objOpen && me.team !== pv.team });
  }
  if (g.kind === "stn"){
    const rev = g.phase === "reveal" || g.phase === "end", inGame = !!me && stnIn(g, me.id);
    // Geheim: die eigene Figur sieht man erst, wenn man sie gelöst hat. Der Fernseher zeigt nur gelöste.
    const sees = id => rev || !!g.solved[id] || (!host && (!me || me.id !== id));
    const lg = g.lastGuess;
    Object.assign(v, { tempo:g.tempo, scores:g.scores, turn:g.turn, turnName:g.turn ? nameOf(g.turn) : null, turnN:g.turnN,
      lastGuess: lg ? { id:lg.id, name:nameOf(lg.id), text:lg.text, ok:lg.ok, by:lg.by ? nameOf(lg.by) : null, fresh:lg.n === g.turnN - 1 } : null,
      prog: g.order.filter(id => r.players.some(p => p.id === id)).map(id => { const p = r.players.find(x => x.id === id), e = g.ident[id], s = g.solved[id];
        return { id, name:p.name, av:p.av, online:p.conns > 0, solved:!!s, rank:s ? s.rank : null, pts:s ? s.pts : 0,
                 wrote: g.phase === "write" ? !!e : undefined, ident: e && g.phase !== "write" && sees(id) ? e.t : null,
                 by: e && rev ? nameOf(e.by) : null, forWho: nameOf(g.forWho[id]) }; }),
      mine: me ? { inGame, solved:g.solved[me.id] || null, target: inGame ? nameOf(g.forWho[me.id]) : null,
                   wrote: inGame && g.ident[g.forWho[me.id]] && g.ident[g.forWho[me.id]].by === me.id ? g.ident[g.forWho[me.id]].t : null,
                   ident: inGame && (rev || g.solved[me.id]) ? (g.ident[me.id] || {}).t || null : null } : null });
  }
  if (g.kind === "mafia"){
    // Handys: was der Erzähler noch nicht verkündet hat, bleibt geheim (wer gerade rausflog, gilt bis dahin als lebendig)
    // Stufe: 1 = Hauptnachricht (Opfer, Urteil, Schuss des Mujahids), 2 = auch alles Weitere der Nacht, 3 = auch der Sieger
    const st = host ? 9 : mafStage(g), hideMain = st < 1, hideShot = st < 2, hideWin = st < 3;
    const ann = g.phase === "hunt" ? (g.step === "shot" ? "hunt" : null) : g.phase === "morning" ? "news" : g.phase === "verdict" ? "verdict" : g.phase === "over" ? g.ann : null;
    const hold = host ? 0 : g.phase === "over" ? (hideMain ? 1 : hideWin ? 2 : 0) : ann && hideMain ? 1 : 0;
    const annMain = ann === "news" ? [g.news.victim] : ann === "verdict" ? [g.verdict.out] : ann === "hunt" ? [g.hunt.target] : [];
    const annMore = ann === "news" ? [g.news.shot, ...g.news.more.map(m => m.id)] : ann === "verdict" ? g.verdict.more.map(m => m.id) : ann === "hunt" ? g.hunt.more.map(m => m.id) : [];
    const fresh = [...(hideMain ? annMain : []), ...(hideShot ? annMore : [])].filter(Boolean);
    const alive = id => !!g.alive[id] || fresh.includes(id);
    const rolle = id => (hideShot && ann && g.neu[id]) || g.roles[id];   // Wolfskind/Henker erfahren den Wechsel erst mit der Nachricht
    const depp = hideMain && ann === "verdict" && g.verdict.fool ? g.verdict.out : null;   // gerade entlarvt, aber noch nicht verkündet
    const over = g.phase === "over" && !hold, role = me ? rolle(me.id) : null, isMaf = mafBad(role);
    const showVotes = (g.phase === "verdict" || (g.phase === "over" && g.verdict)) && !(hideMain && ann === "verdict");
    // Erst wenn ein übergelaufenes Wolfskind raus ist (dann als Mafia bekannt), zählt es öffentlich zur Mafia
    const auf = g.aufstellung.slice(); if (g.turned && !alive(g.turned)) auf[auf.indexOf("wild")] = "mafia";
    const roleCount = t => auf.filter(x => x === t).length;
    const setup = { mafia:auf.filter(mafBad).length }; Object.keys(MAF_NAMES).forEach(t => { if (t !== "mafia") setup[t] = roleCount(t); });
    const rn = id => MAF_NAMES[g.roles[id]], mores = (list, hide) => hide ? [] : list.map(m => ({ name:nameOf(m.id), role:/Saved$/.test(m.how) ? null : rn(m.id), how:m.how }));
    const newsMain = !(hideMain && ann === "news"), newsMore = !(hideShot && ann === "news");
    const mineOf = me && mafIn(r, me.id), night = g.phase === "night", myTurn = night && mineOf && (g.nightMode !== "eyes" || g.step === mafStepOf(role));
    const call = g.ghostCall, list = (o, f) => (o[me.id] || []).map(f);
    Object.assign(v, { round:g.round, total:g.total, time:g.time, night:g.night, scores:hold && g.punkteVor ? g.punkteVor : g.scores, closing:!!g.closing && night, nightMode:g.nightMode,
      narrating:!!g.narr, narrKey:host ? mafKey(g) : undefined, preview:host ? mafPreview(r) : undefined,
      step: (night && g.nightMode === "eyes") || g.phase === "hunt" ? g.step : null, steps: g.nightMode !== "eyes" ? null : ["night","morning"].includes(g.phase) ? g.steps || null : mafSteps(r),   // sonst: die kommende Nacht
      // Für passende Sätze: keine Mafia mehr da (nur noch der Serienmörder), und nur am Fernseher: Kugel weg, übrige Tränke
      mafiaWeg: (host || ["night", "day", "vote"].includes(g.phase)) && g.phase !== "over" && !mafLiving(r).some(p => mafBad(g.roles[p.id])),
      lage: host ? { kugelWeg:g.shotUsed, traenke:+(g.witch.heal && mafNochMafia(r)) + +g.witch.poison } : undefined,
      ghost: g.nightMode !== "eyes" ? null : ["night","morning"].includes(g.phase) ? g.ghost || [] : mafGhosts(r),
      roundPts: over ? g.last : null, winner: over ? g.winner : null, ann: g.phase === "over" ? g.ann : null,
      said: g.phase === "over" ? !!g.said : undefined,
      clown: g.clownNews && alive(g.clownNews.target) ? { by:nameOf(g.clownNews.by), name:nameOf(g.clownNews.target), role:MAF_NAMES[g.exposed[g.clownNews.target]] } : null,
      setup, hold, wach:!host && hold === 1 && st > 0, mayor: g.mayor && alive(g.mayor) ? nameOf(g.mayor) : null, muted: g.muted && !["night"].includes(g.phase) && newsMore ? nameOf(g.muted) : null,
      news: g.news && newsMain ? { victim:g.news.victim ? nameOf(g.news.victim) : null, victimRole:g.news.victim ? rn(g.news.victim) : null,
                       saved:g.news.saved, savedBy:g.news.savedBy, suspect:g.news.suspect ? nameOf(g.news.suspect) : null, sus:g.news.sus,
                       shot:g.news.shot && newsMore ? nameOf(g.news.shot) : null, shotRole:g.news.shot && newsMore ? rn(g.news.shot) : null,
                       shotSaved:!!g.news.shotSaved && newsMore, more:mores(g.news.more, !newsMore), muted:g.news.muted && newsMore ? nameOf(g.news.muted) : null } : null,
      verdict: g.verdict && !(hideMain && ann === "verdict") ? { out:g.verdict.out ? nameOf(g.verdict.out) : null, outRole:g.verdict.out ? rn(g.verdict.out) : null, tie:g.verdict.tie, skip:g.verdict.skip,
                       fool:g.verdict.fool, cancel:g.verdict.cancel, decree:g.verdict.decree, more:mores(g.verdict.more, hideShot && ann === "verdict") } : null,
      hunt: g.hunt ? { name:nameOf(g.hunt.id), step:g.phase === "hunt" ? g.step : "shot", shown:!(hideMain && ann === "hunt"),
                       target:g.hunt.target && !(hideMain && ann === "hunt") ? nameOf(g.hunt.target) : null, targetRole:g.hunt.target && !(hideMain && ann === "hunt") ? rn(g.hunt.target) : null,
                       more:mores(g.hunt.more, hideShot && ann === "hunt") } : null,
      prog: r.players.map(p => ({ id:p.id, name:p.name, online:p.conns > 0, inGame:!!g.roles[p.id], alive:alive(p.id),
        ready:!!g.ready[p.id], acted: night && g.nightMode !== "eyes" && !!g.acts[p.id], voted: g.phase === "vote" && !!g.votes[p.id],
        // Rollen sind geheim, außer bei Ausgeschiedenen, dem gezeigten Bürgermeister, dem entlarvten Dorfdepp und am Ende der Partie
        // (vom Clown aufgedeckt: die Rolle von damals, ein späterer Wechsel bleibt geheim)
        role: !g.roles[p.id] ? null : over || !alive(p.id) || g.mayor === p.id || (g.foolHit[p.id] && p.id !== depp) ? rn(p.id) : g.exposed[p.id] ? MAF_NAMES[g.exposed[p.id]] : null, mayor:g.mayor === p.id, exposed:!!g.exposed[p.id],
        noVote: !!g.noVote[p.id] && p.id !== depp, muted: g.muted === p.id && !night && newsMore,
        voteFor: showVotes && g.votes[p.id] ? (g.votes[p.id] === "skip" ? "niemanden" : nameOf(g.votes[p.id])) : null })),
      // Geheim: nur das eigene Handy
      mine: me ? { role, roleName:role ? MAF_NAMES[role] : null, alive:alive(me.id), ready:!!g.ready[me.id],
        act: night ? g.acts[me.id] || null : null, act2: night ? g.acts2[me.id] || null : null, vote: g.phase === "vote" ? g.votes[me.id] || null : null,
        myStep: night && g.nightMode === "eyes" && g.step === mafStepOf(role) && mineOf, done: night && !!(g.done || {})[me.id], stepEnd: night && !!g.stepEnd,
        targets: myTurn ? mafTargets(r, me.id) : [], targets2: myTurn ? mafTargets2(r, me.id) : [],
        bullet: role === "vig" ? !g.shotUsed : undefined, canShow: role === "mayor" && !g.mayor && ["morning", "day", "vote"].includes(g.phase) && newsMore && mineOf,
        canVote: mafCanVote(r, me.id), canJudge: role === "judge" && g.phase === "vote" && !g.judgeUsed && mineOf, judgeUsed: role === "judge" ? g.judgeUsed : undefined,
        canDecree: role === "judge" && ["day", "vote"].includes(g.phase) && !g.judgeDecreeUsed && mineOf, decreeUsed: role === "judge" ? g.judgeDecreeUsed : undefined,
        canClown: role === "clown" && ["morning", "day", "vote"].includes(g.phase) && newsMore && !g.clownUsed && mineOf, clownUsed: role === "clown" ? g.clownUsed : undefined,
        dayTargets: mineOf && (role === "judge" || role === "clown") ? r.players.map(x => x.id).filter(x => g.roles[x] && alive(x) && x !== me.id && !(role === "clown" && g.exposed[x])) : [],
        mates: isMaf ? r.players.filter(p => mafBad(rolle(p.id)) && p.id !== me.id).map(p => ({ id:p.id, name:p.name, boss:g.roles[p.id] === "boss", roleName:rn(p.id), alive:alive(p.id),
          pick: night && g.acts[p.id] ? nameOf(g.acts[p.id]) : null, done: night && !!(g.done || {})[p.id] })) : null,
        checks: role === "det" ? list(g.checks, c => ({ night:c.night, name:nameOf(c.id), mafia:c.mafia, blocked:c.blocked })) : null,
        visions: role === "seer" ? list(g.visions, c => ({ night:c.night, name:nameOf(c.id), role:c.role, blocked:c.blocked })) : null,
        tracks: role === "tracker" ? list(g.tracks, c => ({ night:c.night, name:nameOf(c.id), visit:c.visit ? nameOf(c.visit) : null })) : null,
        tips: role === "medium" ? list(g.tips, c => ({ night:c.night, ghost:nameOf(c.ghost), tip:c.tip ? nameOf(c.tip) : null })) : null,
        medium: role === "medium" ? !g.mediumUsed : undefined,
        potions: role === "witch" ? { heal:g.witch.heal, poison:g.witch.poison, healNow:g.healNow, decided:g.nightMode === "eyes" ? g.healDecided : undefined } : null,
        // Hexe sieht das Opfer der Mafia (Augen zu: steht fest; am Handy: der jetzige Stand, wenn die Mafia sich einig ist)
        prey: role === "witch" && myTurn ? (() => { const t = g.pending ? g.pending.victim : null; if (t) return nameOf(t);
          const ms = mafLiving(r).filter(p => mafBad(g.roles[p.id])).map(p => g.acts[p.id]); return ms.length && ms.every(x => x && x === ms[0]) ? nameOf(ms[0]) : null; })() : null,
        love: role === "cupid" && night && !g.lovers ? g.love.slice() : null,
        lover: g.lovers && g.lovers.includes(me.id) ? nameOf(g.lovers.find(x => x !== me.id)) : null,
        twin: role === "twin" ? Object.keys(g.roles).filter(x => x !== me.id && g.roles[x] === "twin").map(nameOf)[0] || null : null,
        exeTarget: role === "exe" && g.exeTarget[me.id] ? nameOf(g.exeTarget[me.id]) : null, wasExe: role === "jester" && !!g.exeTarget[me.id],
        mentor: role === "wild" && g.mentor ? nameOf(g.mentor) : null, turned: g.turned === me.id && isMaf,
        mentorPick: role === "wild" && g.phase === "roles" ? Object.keys(g.roles).filter(x => x !== me.id) : null,
        bomb: role === "bomber" && g.bomb[me.id] ? nameOf(g.bomb[me.id]) : null, sabUsed: role === "sab" ? g.sabUsed : undefined,
        ghostCall: !g.alive[me.id] && night && call && call.ghost === me.id && (g.nightMode !== "eyes" || g.step === "medium") ? { tip:call.tip ? nameOf(call.tip) : null, targets:mafLiving(r).map(p => p.id) } : null,
        hunting: g.phase === "hunt" && g.step === "aim" && g.hunt.id === me.id ? mafLiving(r).map(p => p.id).filter(x => x !== me.id) : null } : null });
  }
  if (g.kind === "act"){
    const isExp = me && me.id === g.explainer;
    // Begriff sehen: wer dran ist, und zum Mitfiebern alle aus Teams, die gerade nicht raten
    const watch = !!me && !isExp && !g.all && me.team !== g.turn && (g.phase === "ready" || g.phase === "run");
    Object.assign(v, { finalRound:g.teamScores.some(s => s >= g.goal) && !(g.phase === "result" && actRoundDone(r)), finale:!!g.finale, runde1:g.expIdx.reduce((s, n) => s + n, 0) < activeTeams(r).length, turn:g.turn, explainer:g.explainer, explainerName:g.explainer ? nameOf(g.explainer) : null,
      suggest:g.suggest, suggestName:g.suggest ? nameOf(g.suggest) : null,
      mode:g.mode, modes:g.modes, all:g.all, level:g.level, pts:g.level ? actPts(g) : null, goal:g.goal, time:g.time, drawN:g.drawN,
      word: g.word != null && g.phase !== "result" && (isExp || watch) ? g.word : null, isExplainer:!!isExp, watching:watch,
      guessed: g.words.filter(x => x.team != null).length, wn:g.words.length, input:g.input, feed:g.feed.slice(-8),
      canType: !!me && g.input === "tippen" && g.phase === "run" && !isExp && (g.all || me.team === g.turn),
      words: g.phase === "result" ? g.words : null });
  }
  return v;
}

/* ---------------- Live-Verbindungen ---------------- */
function send(c){
  const r = rooms.get(c.code); if (!r) return;
  const me = c.host ? null : r.players.find(p => p.token === c.token);
  c.res.write(`data: ${JSON.stringify(view(r, me, c.host))}\n\n`);
}
// Mehrere Änderungen kurz hintereinander (z. B. 25 KI-Ergebnisse auf einmal) gehen als EIN Update raus
function broadcast(r){
  r.touched = Date.now(); if (r.bcQueued) return; r.bcQueued = true;
  setImmediate(() => { r.bcQueued = false; if (rooms.get(r.code) !== r) return; for (const c of r.clients) send(c); flushSeen(r); });
}
setInterval(() => {
  for (const r of rooms.values()){
    for (const c of r.clients) c.res.write(": ping\n\n");
    if (!r.clients.size && Date.now() - r.touched > 6*3600e3){ clearTimer(r); rooms.delete(r.code); }
  }
}, 20000);

/* ---------------- Erzählerstimme: kommt vom Mac des Gastgebers (Qwen3-TTS, siehe Ordner stimme/) ----------------
   Der Mac holt sich Sätze über /voice/next ab (lange Anfrage) und liefert die WAV über /voice/done zurück.
   Geschützt mit VOICE_KEY. Gleiche Sätze werden nur einmal erzeugt und hier zwischengespeichert. */
const VOICE_KEY = String(process.env.VOICE_KEY || "").trim();
const voice = { lastSeen:0, waiting:[], urgent:[], normal:[], jobs:new Map(), online:false, tag:"" };   // tag = welche Stimme der Mac gerade spricht
const ttsCache = new Map(); let ttsBytes = 0;
const voiceOnline = () => !!VOICE_KEY && (voice.waiting.length > 0 || Date.now() - voice.lastSeen < 60000);
function voiceCheck(){                                   // Hosts Bescheid geben, wenn der Mac kommt oder geht
  const on = voiceOnline();
  if (on !== voice.online){ voice.online = on; for (const r of rooms.values()) broadcast(r);
    if (!on) for (const j of voice.jobs.values()) j.fail(new Error("Mac-Stimme nicht verbunden")); }
  if (voiceRequeue(j => Date.now() - j.sent > 60000)) voiceHandOut();   // Notbremse: nach 1 Minute ohne Antwort neu vergeben
}
// Die Leitung zum Mac reißt ab und zu kurz ab (WLAN, TLS). Ein Satz, dessen Auftrag oder Antwort dabei verloren ging,
// würde sonst ewig als „in Arbeit“ gelten und die Ansage hinge. Solche Sätze kommen wieder vorn in die Warteschlange.
function voiceRequeue(lost){
  const js = [...voice.jobs.values()].filter(j => j.sent && lost(j));
  for (const j of js.reverse()){ j.sent = 0; (j.urgent ? voice.urgent : voice.normal).unshift(j); }
  return js.length;
}
setInterval(voiceCheck, 5000);
function ttsKeep(text, buf){
  ttsCache.set(text, buf); ttsBytes += buf.length;
  while (ttsBytes > 60e6 && ttsCache.size){ const [k, b] = ttsCache.entries().next().value; ttsCache.delete(k); ttsBytes -= b.length; }
}
function voiceHandOut(){                                 // wartendem Mac den nächsten Satz geben: Dringendes zuerst
  while (voice.waiting.length && (voice.urgent.length || voice.normal.length)){
    const w = voice.waiting[0], jobs = [];
    // Mehrere Sätze auf einmal: der Mac rechnet sie gemeinsam fast doppelt so schnell.
    // Dringendes (die Ansage, die gerade läuft) bis zu 4 und nie mit Vorbestelltem gemischt, Vorbestelltes nur 2,
    // damit Dringendes nie lange hinter einem Stapel warten muss.
    while (voice.urgent.length && jobs.length < Math.min(w.n, 4)){ const j = voice.urgent.shift(); if (voice.jobs.has(j.id)) jobs.push(j); }
    while (!jobs.some(j => j.urgent) && jobs.length < Math.min(w.n, 2)){ const j = voice.normal.shift(); if (!j) break; if (voice.jobs.has(j.id)) jobs.push(j); }
    if (!jobs.length) continue;
    voice.waiting.shift(); clearTimeout(w.to); voice.lastSeen = Date.now();
    for (const j of jobs){ j.sent = voice.lastSeen; j.by = w.by; }
    json(w.res, 200, { jobs:jobs.map(j => ({ id:j.id, text:j.text })) });
  }
}
// Wie lange ein Satz auf den Mac warten darf: wer gerade zuhört, höchstens 2 Minuten (dann springt die Browserstimme ein).
// Vorbestelltes darf in der Schlange warten, bis es drankommt, sonst schafft der Mac bei vielen Sätzen nur die ersten.
const TTS_WAIT_NOW = 120000, TTS_WAIT_LATER = 30 * 60000;
function ttsAudio(text, urgent, front){
  if (ttsCache.has(text)) return Promise.resolve(ttsCache.get(text));
  const old = [...voice.jobs.values()].find(j => j.text === text);
  if (old){
    const i = voice.normal.indexOf(old);
    if (urgent) old.limit(TTS_WAIT_NOW);                // jetzt hört jemand zu: nicht mehr ewig warten
    if (urgent && !old.sent && i >= 0){ voice.normal.splice(i, 1); old.urgent = true; voice.urgent.push(old); }
    else if (front && !old.sent && i > 0){ voice.normal.splice(i, 1); voice.normal.unshift(old); }   // wird bald gebraucht: nach vorn
    return old.p;
  }
  if (!voiceOnline()) return Promise.reject(new Error("Mac-Stimme nicht verbunden"));
  const j = { id:rid(10), text, sent:0, urgent:!!urgent };
  j.p = new Promise((ok, fail) => {
    let to = null, until = Infinity;
    j.limit = ms => { if (Date.now() + ms >= until) return;   // Frist nur verkürzen, nie verlängern
      until = Date.now() + ms; clearTimeout(to); to = setTimeout(() => j.fail(new Error("Mac-Stimme zu langsam")), ms); };
    const end = () => { clearTimeout(to); voice.jobs.delete(j.id); for (const q of [voice.urgent, voice.normal]){ const i = q.indexOf(j); if (i >= 0) q.splice(i, 1); } };
    j.done = (buf, keep) => { end(); if (keep) ttsKeep(text, buf); ok(buf); };
    j.fail = e => { end(); fail(e); };
  });
  j.limit(urgent ? TTS_WAIT_NOW : TTS_WAIT_LATER);
  voice.jobs.set(j.id, j);
  if (urgent) voice.urgent.push(j); else if (front) voice.normal.unshift(j); else voice.normal.push(j);
  voiceHandOut();
  return j.p;
}
function rawBody(req, max){
  return new Promise((ok, fail) => { const parts = []; let n = 0;
    req.on("data", d => { n += d.length; if (n > max){ fail(new Error("zu groß")); req.destroy(); } else parts.push(d); });
    req.on("end", () => ok(Buffer.concat(parts))); req.on("error", fail); });
}
// Ist irgendwo eine Host-Seite offen und wird dort gespielt (in den letzten 30 Minuten etwas passiert)? Dann bleibt die Stimme
// aus der App an. Sonst beendet sie sich nach 20 Minuten ohne Sätze, auch wenn die Host-Seite nur vergessen offen ist.
const hostOpen = () => [...rooms.values()].some(r => Date.now() - r.touched < 30 * 60000 && [...r.clients].some(c => c.host));
function voiceRoute(req, res, url){
  if (!VOICE_KEY || url.searchParams.get("key") !== VOICE_KEY){ res.writeHead(403, { "Content-Type":"text/plain; charset=utf-8" }); return res.end(VOICE_KEY ? "Falscher Schlüssel" : "VOICE_KEY ist auf dem Server nicht gesetzt"); }
  voice.lastSeen = Date.now();
  const tag = String(url.searchParams.get("v") || "").slice(0, 40);
  if (req.method === "GET" && url.pathname === "/voice/next" && tag !== voice.tag){   // andere Stimme: alte Aufnahmen weg, Hosts holen neu
    voice.tag = tag; ttsCache.clear(); ttsBytes = 0; for (const r of rooms.values()) broadcast(r);
  }
  if (req.method === "GET" && url.pathname === "/voice/next"){
    // Der Mac fragt erst wieder, wenn er alles Bisherige abgeliefert hat: was er noch „hat“, ist unterwegs verloren gegangen
    const by = String(url.searchParams.get("w") || "").slice(0, 40);
    voiceRequeue(j => j.by === by);
    const w = { res, by, n:Math.max(1, Math.min(6, Number(url.searchParams.get("n")) || 1)), to:setTimeout(() => { voice.waiting.splice(voice.waiting.indexOf(w), 1); voice.lastSeen = Date.now(); res.writeHead(204, hostOpen() ? { "X-Host":"1" } : {}); res.end(); }, 25000) };
    req.on("close", () => { const i = voice.waiting.indexOf(w); if (i < 0) return;   // Mac plötzlich weg: gilt nach 10 s als getrennt,
      clearTimeout(w.to); voice.waiting.splice(i, 1); voice.lastSeen = Math.min(voice.lastSeen, Date.now() - 50000); });   // außer er meldet sich gleich wieder
    voice.waiting.push(w); voiceCheck(); voiceHandOut(); return;
  }
  const j = voice.jobs.get(url.searchParams.get("id") || "");
  if (req.method === "POST" && url.pathname === "/voice/done"){
    return rawBody(req, 8e6).then(buf => {
      if (j && buf.slice(0, 4).toString() === "RIFF") j.done(buf, tag === voice.tag); else if (j) j.fail(new Error("keine WAV vom Mac"));
      res.writeHead(204); res.end();
    }, () => { res.writeHead(413); res.end(); });
  }
  if (req.method === "POST" && url.pathname === "/voice/fail"){
    return rawBody(req, 1e4).then(b => { if (j) j.fail(new Error("Mac: " + b.toString().slice(0, 150))); res.writeHead(204); res.end(); }, () => { res.writeHead(413); res.end(); });
  }
  res.writeHead(404); res.end();
}

/* ---------------- HTTP ---------------- */
function body(req){
  return new Promise(res => { let s = ""; req.on("data", d => { s += d; if (s.length > 3e5) req.destroy(); });
    req.on("end", () => { try { res(JSON.parse(s || "{}")); } catch { res({}); } }); });
}
function json(res, code, obj){ res.writeHead(code, { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store" }); res.end(JSON.stringify(obj)); }
const FILES = { "/":"player.html", "/host":"host.html", "/style.css":"style.css", "/sterne.css":"sterne.css", "/common.js":"common.js", "/einstieg.js":"einstieg.js", "/qrcode.js":"qrcode.js", "/avatars.js":"avatars.js", "/klang.js":"klang.js", "/musik.js":"musik.js", "/dran.js":"dran.js" };
const TYPES = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8" };
// Bilder, CSS und Skripte tragen beim Ausliefern eine Kennung aus ihrem Inhalt (?v=…). So darf der Browser sie dauerhaft
// behalten und lädt sie nach einer Änderung trotzdem sofort neu. Neu gebaut wird nur, wenn sich eine Datei geändert hat.
const IMMER = "public, max-age=31536000, immutable", IMG = path.join(ROOT, "public", "img");
const kennung = d => crypto.createHash("sha1").update(d).digest("hex").slice(0, 10);
let paket = { stempel:"" };
function dateien(){
  const bilder = fs.readdirSync(IMG).filter(n => /^[\w-]+\.(svg|png|webp)$/.test(n)), namen = [...new Set(Object.values(FILES))];
  const stempel = [...bilder.map(n => path.join(IMG, n)), ...namen.map(n => path.join(ROOT, "public", n))].map(f => f + fs.statSync(f).mtimeMs).join();
  if (stempel === paket.stempel) return paket;
  const v = {}, inhalt = {};
  for (const n of bilder) v["/img/" + n] = kennung(fs.readFileSync(path.join(IMG, n)));
  const mitV = (ganz, u) => v[u] ? u + "?v=" + v[u] : ganz;
  for (const n of namen) inhalt[n] = fs.readFileSync(path.join(ROOT, "public", n), "utf8").replace(/(\/img\/[\w-]+\.(?:svg|png|webp))(?:\?v=\w+)?/g, mitV);
  for (const n of namen) if (!n.endsWith(".html")) v["/" + n] = kennung(inhalt[n]);
  for (const n of namen) if (n.endsWith(".html")) inhalt[n] = inhalt[n].replace(/((?:src|href)=")(\/[\w-]+\.(?:css|js))(?=")/g, (g, a, u) => a + mitV(u, u));
  return paket = { stempel, v, inhalt };
}
const Figuren = require("./public/avatars.js");
const AVATAR_COUNT = Figuren.count;
function freeAvatar(r){ const used = new Set(r.players.map(p => p.av)), free = [...Array(AVATAR_COUNT).keys()].filter(i => !used.has(i));
  return free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * AVATAR_COUNT); }
const cleanName = s => String(s || "").replace(/\s+/g, " ").trim().slice(0, 20);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method === "GET" && FILES[url.pathname]){
    const p = dateien(), n = FILES[url.pathname], v = url.searchParams.get("v");
    res.writeHead(200, { "Content-Type":TYPES[path.extname(n)], "Cache-Control":v && v === p.v[url.pathname] ? IMMER : "no-store" });
    return res.end(p.inhalt[n]);
  }
  // Erzähler ohne Mac: Pocket TTS im Browser (/pocket/) und fertige Aufnahmen der Stimme „h“ (/pack/); Logo und Icon (/img/); Erzähler-Geräusche (/sfx/)
  const sd = req.method === "GET" && /^\/(pocket|pack|img|sfx)\/([\w.-]+)$/.exec(url.pathname);
  if (sd){
    const f = path.join(ROOT, "public", sd[1], sd[2]), ext = path.extname(f);
    const type = { ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8", ".f32":"application/octet-stream", ".mp3":"audio/mpeg", ".png":"image/png", ".webp":"image/webp", ".svg":"image/svg+xml" }[ext];
    const v = sd[1] === "img" && url.searchParams.get("v"), fest = v && v === dateien().v[url.pathname];
    return fs.stat(f, (err, s) => {
      if (err || !s.isFile() || !type){ res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type":type, "Content-Length":s.size, "Cache-Control":fest ? IMMER : v ? "no-cache" : ext === ".mp3" || ext === ".f32" || ext === ".png" || ext === ".webp" ? "public, max-age=86400" : "no-cache" });
      fs.createReadStream(f).pipe(res);
    });
  }
  if (url.pathname === "/ping"){ res.writeHead(204); return res.end(); }   // hält Gratis-Hoster wach
  // Erzählerstimme: nur für den Host eines Raums
  if (req.method === "GET" && url.pathname === "/tts"){
    const r = rooms.get((url.searchParams.get("room") || "").toUpperCase());
    const text = String(url.searchParams.get("t") || "").slice(0, 500).trim();
    if (!r || url.searchParams.get("host") !== r.hostToken || !text){ res.writeHead(403); return res.end(); }
    return ttsAudio(text, url.searchParams.get("now") === "1").then(buf => { res.writeHead(200, { "Content-Type":"audio/wav", "Content-Length":buf.length, "Cache-Control":"private, max-age=86400" }); res.end(buf); },
      e => { res.writeHead(503, { "Content-Type":"text/plain; charset=utf-8" }); res.end(String(e.message || e).slice(0, 200)); });
  }
  if (req.method === "POST" && url.pathname === "/tts/prefetch"){          // Host meldet Sätze an, die bald gebraucht werden
    const b = await body(req), r = rooms.get(String(b.room || "").toUpperCase());
    if (!r || b.host !== r.hostToken){ res.writeHead(403); return res.end(); }
    // Rückwärts nach vorn schieben: danach steht der erste Satz der Liste ganz vorn in der Warteschlange
    const list = (Array.isArray(b.texts) ? b.texts : []).slice(0, 200).map(t => String(t || "").slice(0, 500).trim()).filter(Boolean);
    if (voiceOnline()) for (const text of b.later ? list : list.reverse()) ttsAudio(text, false, !b.later).catch(() => {});   // later: hinten anstellen
    res.writeHead(204); return res.end();
  }
  if (url.pathname.startsWith("/voice/")) return voiceRoute(req, res, url);
  // Leichte Prüfung, ob ein Raum noch existiert (für den automatischen Neustart der Seiten)
  if (req.method === "GET" && url.pathname === "/exists"){
    const ok = rooms.has((url.searchParams.get("room") || "").toUpperCase());
    res.writeHead(ok ? 204 : 404, { "Cache-Control":"no-store" }); return res.end();
  }
  if (req.method === "GET" && url.pathname === "/events"){
    const r = rooms.get((url.searchParams.get("room") || "").toUpperCase());
    if (!r){ res.writeHead(404); return res.end(); }
    const host = url.searchParams.get("host") === r.hostToken;
    const token = url.searchParams.get("token") || "";
    res.writeHead(200, { "Content-Type":"text/event-stream", "Cache-Control":"no-store", Connection:"keep-alive", "X-Accel-Buffering":"no" });
    res.write("retry: 2000\n\n");
    const c = { res, code:r.code, token, host };
    r.clients.add(c);
    const p = r.players.find(x => x.token === token); if (p) p.conns++;
    send(c); broadcast(r);   // der Neue sofort, die anderen sehen ihn als online
    if (r.g && r.g.kind === "act" && r.g.strokes && r.g.strokes.length) drawSync(r, c);
    req.on("close", () => {
      r.clients.delete(c);
      const p2 = r.players.find(x => x.token === token); if (p2) p2.conns = Math.max(0, p2.conns - 1);
      setTimeout(() => { autoAdvance(r); broadcast(r); }, 50);
    });
    return;
  }
  if (req.method !== "POST" || !url.pathname.startsWith("/api/")){ res.writeHead(404); return res.end("Nicht gefunden"); }

  const b = await body(req), action = url.pathname.slice(5);
  if (action === "create"){ const r = createRoom(b.seen); return json(res, 200, { room:r.code, hostToken:r.hostToken }); }
  const r = rooms.get(String(b.room || "").toUpperCase());
  if (!r) return json(res, 404, { error:"Diesen Raum gibt es nicht (mehr). Bitte den QR-Code neu scannen." });

  if (action === "join"){
    const name = cleanName(b.name);
    if (!name) return json(res, 400, { error:"Bitte gib einen Namen ein." });
    let p = r.players.find(x => x.token === b.token);
    // Figur: jede gibt es nur einmal im Raum. Ohne Wahl (oder schon vergeben) bekommt man eine freie.
    const av = Figuren.decode(b.av) ? b.av : null, taken = av !== null && r.players.find(x => x.av === av && x !== p);
    if (taken && b.strict) return json(res, 409, { error:"Die Figur hat schon " + taken.name + ". Such dir eine andere aus." });
    if (p){ p.name = name; if (av !== null && !taken) p.av = av; broadcast(r); return json(res, 200, { token:p.token, av:p.av }); }
    if (r.players.length >= 30) return json(res, 400, { error:"Der Raum ist voll." });
    p = { id:rid(5), token:rid(16), name, team:0, conns:0, av:av !== null && !taken ? av : freeAvatar(r) };
    assignTeam(r, p); r.players.push(p); broadcast(r);
    return json(res, 200, { token:p.token, av:p.av });
  }

  if (action === "host"){
    if (b.hostToken !== r.hostToken) return json(res, 403, { error:"Kein Host" });
    const g = r.g, k = g && g.kind;
    if (aufTafel(g) && !["ueberspringen","runde1","lobby","fx"].includes(b.do)) return json(res, 200, { ok:true });
    switch (b.do){
      case "teams":   r.teamCount = Math.min(4, Math.max(2, +b.n || 2)); shuffleTeams(r); break;
      case "shuffle": shuffleTeams(r); break;
      case "rename":  if (b.team >= 0 && b.team < 4) r.teamNames[b.team] = cleanName(b.name) || TEAM_NAMES[b.team]; break;
      case "kick":    r.players = r.players.filter(p => p.id !== b.id); if (g){ mafRauswurf(r); autoAdvance(r); } break;
      case "addBot": {   // Platzhalter zum Testen: nimmt einen Platz ein, tut selbst nichts (zählt als offline)
        if (r.players.length >= 30) return json(res, 400, { error:"Der Raum ist voll." });
        let n = 1; while (r.players.some(x => x.name === "Bot " + n)) n++;
        const bp = { id:rid(5), token:rid(16), name:"Bot " + n, team:0, conns:0, av:freeAvatar(r), bot:true };
        assignTeam(r, bp); r.players.push(bp); break;
      }
      case "clearBots": r.players = r.players.filter(p => !p.bot); if (g){ mafRauswurf(r); autoAdvance(r); } break;
      case "start": {
        if (!Object.hasOwn(SPIELSTART, b.game) || (g && b.einstieg)) break;
        const fehler = startFehler(r, b.game);
        if (fehler) return json(res, 400, { error:fehler });
        // Der TV fordert die Tafel an. Direkte API-Starts bleiben mit bisherigen Clients kompatibel.
        if (b.einstieg) einstieg(r, b);
        else SPIELSTART[b.game](r, b.opts || {});
        break;
      }
      case "ueberspringen": if (g?.phase === "einstieg") spielBeginnen(r, g); break;
      case "runde1": if (g?.phase === "probeEnde") spielBeginnen(r, g); break;
      case "lobby":   clearTimer(r); if (g && g.phase === "end") r.lastResult = { kind:k, ranking:g.ranking }; r.g = null; break;
      case "finish":  if (g) finish(r); break;
      case "fx":      r.fx = !!b.on; break;                       // Fernseher macht Ton (für die Siegerehrung)
      case "reveal":  if (k === "bluff"){ if (g.phase === "write") blfVote(r); else blfReveal(r); } if (k === "who") whoReveal(r); if (k === "stn"){ if (g.phase === "write") stnPlay(r); else stnReveal(r); }
                      if (k === "mafia") mafAdvance(r);
                      if (k === "spy"){ if (g.phase === "talk") spyVote(r); else if (g.phase === "vote") spyTally(r); else if (g.phase === "last") spyReveal(r, "caught"); }
                      if (k === "sch") schReveal(r); if (k === "leo") leoAllEnd(r, true); break;
      case "next":    if (k === "sch") schNext(r); if (k === "leo") leoContinue(r); if (k === "act") actNext(r); if (k === "slf") slfNext(r);
                      if (k === "bluff") blfNext(r); if (k === "who"){ if (g.phase === "hints") whoNextHint(r); else whoNext(r); } if (k === "spy") spyNext(r); if (k === "mafia") mafAdvance(r);
                      if (k === "stn"){ if (g.phase === "play") stnNo(r, b.n); else if (g.phase === "reveal") finish(r); } if (k === "wb") wbNext(r); break;
      case "wbPass":  if (k === "wb") wbPass(r, null); break;
      case "narrDone": if (k === "mafia" && g.narr && String(b.key) === mafKey(g)) mafNarrDone(r); break;   // Erzähler ist fertig
      case "narrShow": if (k === "mafia") mafShown(r, String(b.key), Math.max(0, Math.min(9, +b.stage || 0))); break;   // Erzähler hat es gerade gesagt
      case "strike":  if (k === "bluff") blfStrike(r, +b.id); break;
      case "slfToggle": if (k === "slf") slfToggle(r, String(b.id), +b.ci); break;
      case "slfStop":   if (k === "slf") slfStop(r, null); break;
      case "ai":        r.ai = !!b.on; break;
      case "pick":    if (k === "leo") leoPick(r, +b.ci, +b.lv); break;
      case "swap":    if (k === "leo") leoSwap(r); break;
      case "leoToggle": if (k === "leo") leoAllToggle(r, +b.team); break;
      case "skipExp": if (k === "act" && g.phase !== "result" && g.phase !== "run"){ g.explainer = null; g.level = null; g.word = null; g.phase = "who"; } break;
      case "actGot":  if (k === "act" && (b.wn == null || +b.wn === g.words.length) && (b.team == null || (+b.team >= 0 && +b.team < r.teamCount))) actMark(r, b.team == null ? null : +b.team); break;
      case "actEnd":  if (k === "act") actEnd(r); break;
      case "score":   if (g && !g.probe && g.teamScores && g.teamScores[b.team] != null) g.teamScores[b.team] += +b.delta || 0; break;
    }
    broadcast(r); return json(res, 200, { ok:true });
  }

  const p = r.players.find(x => x.token === b.token);
  if (!p) return json(res, 401, { error:"unknown" });
  const g = r.g, k = g && g.kind;
  if (action === "react"){ const x = react(r, p, String(b.e || "")); if (x.ok) broadcast(r); return json(res, 200, x); }
  if (action === "act" && g && !aufTafel(g)){
    switch (b.do){
      case "guess": {
        const v = Number(b.value);
        if (k !== "sch" || g.phase !== "guess" || !Number.isFinite(v)) break;
        g.guesses[p.id] = v; schMaybeAuto(r); break;
      }
      case "pick":   if (k === "leo" && p.team === g.turn) leoPick(r, +b.ci, +b.lv); break;
      case "slfAns": if (k === "slf") slfAnswer(r, p, +b.ci, b.text, !!b.draft, b.seq); break;
      case "lie":    if (k === "bluff"){ const err = blfLie(r, p, b.text); if (err) return json(res, 400, { error:err }); } break;
      case "vote":   if (k === "bluff") blfCast(r, p, +b.id); break;
      case "spyReady": if (k === "spy") spyReady(r, p); break;
      case "spyVote":  if (k === "spy") spyCast(r, p, String(b.id)); break;
      case "spyGuess": if (k === "spy") spyGuess(r, p, String(b.place)); break;
      case "mafReady": if (k === "mafia") mafReady(r, p); break;
      case "mafAct":   if (k === "mafia") mafAct(r, p, String(b.id), b.mehr); break;
      case "mafVote":  if (k === "mafia") mafCast(r, p, String(b.id)); break;
      case "mafMayor": if (k === "mafia") mafMayor(r, p); break;
      case "mafAct2":  if (k === "mafia") mafAct2(r, p, String(b.id)); break;
      case "mafHeal":  if (k === "mafia") mafHeal(r, p, b.skip); break;
      case "mafDone":  if (k === "mafia") mafDone(r, p); break;
      case "mafLove":  if (k === "mafia") mafLove(r, p, String(b.id)); break;
      case "mafTip":   if (k === "mafia") mafTip(r, p, String(b.id)); break;
      case "mafJudge": if (k === "mafia") mafJudge(r, p); break;
      case "mafDecree":if (k === "mafia") mafDecree(r, p, String(b.id)); break;
      case "mafClown": if (k === "mafia") mafClown(r, p, String(b.id)); break;
      case "mafShoot": if (k === "mafia") mafShoot(r, p, String(b.id)); break;
      case "mafMentor":if (k === "mafia") mafMentor(r, p, String(b.id)); break;
      case "whoGuess": if (k === "who") whoGuess(r, p, b.text); break;
      case "stnWrite":   if (k === "stn"){ const err = stnWrite(r, p, b.text); if (err) return json(res, 400, { error:err }); } break;
      case "stnSuggest": if (k === "stn" && g.phase === "write") return json(res, 200, { t:stnSuggest(r) }); break;
      case "stnNo":      if (k === "stn" && stnIn(g, p.id)) stnNo(r, b.n); break;
      case "stnGuess":   if (k === "stn") stnGuess(r, p, b.text); break;
      case "stnOk":      if (k === "stn") stnConfirm(r, p); break;
      case "wbPass":     if (k === "wb" && p.id === g.holder){ if (g.phase === "ready") wbLight(r); else wbPass(r, p); } break;
      case "wbObject":   if (k === "wb") wbObject(r, p); break;
      case "answer": if (k === "leo") leoAllAnswer(r, p, b.text); break;
      case "claim":  if (k === "act" && g.phase === "who" && p.team === g.turn){ g.explainer = p.id; g.phase = "choose"; } break;
      case "unclaim":if (k === "act" && (g.phase === "choose" || g.phase === "ready") && p.id === g.explainer){ g.explainer = null; g.level = null; g.word = null; g.phase = "who"; } break;
      case "diff":   if (k === "act" && g.phase === "choose" && p.id === g.explainer && [1,2,3].includes(+b.level)){ g.level = g.base = +b.level; actNewWord(r); g.phase = "ready"; } break;
      case "swapWord": if (k === "act" && g.phase === "ready" && p.id === g.explainer) actNewWord(r, g.word); break;
      case "skip":   if (k === "act" && g.phase === "run" && p.id === g.explainer && (b.wn == null || +b.wn === g.words.length)) actMark(r, null); break;
      case "draw":
        if (k === "act" && g.phase === "run" && g.mode === "draw" && p.id === g.explainer && +b.n === g.drawN) actDrawIn(r, b.segs);
        return json(res, 200, { ok:true });   // kein volles Update, nur der Strich-Stream
      case "undo":   if (k === "act" && g.mode === "draw" && p.id === g.explainer && +b.n === g.drawN){ const st = g.strokes.pop(); if (st) g.drawPts -= st.p.length; drawSync(r); } return json(res, 200, { ok:true });
      case "clear":  if (k === "act" && g.mode === "draw" && p.id === g.explainer && +b.n === g.drawN){ g.strokes = []; g.drawPts = 0; drawSync(r); } return json(res, 200, { ok:true });
      case "go":     if (k === "act" && g.phase === "ready" && p.id === g.explainer){ g.phase = "run"; g.endAt = Date.now() + g.time*1000; setTimer(r, g.time*1000, () => actEnd(r)); } break;
      // wn = Anzahl Begriffe bisher: ein doppelter Tipp auf „Richtig“ zählt nicht für den nächsten Begriff
      case "got":    if (k === "act" && p.id === g.explainer && g.input === "rufen" && (b.wn == null || +b.wn === g.words.length)){ const t = g.all ? +b.team : g.turn; if (r.teamNames[t] && t < r.teamCount) actMark(r, t); } break;
      case "guessWord": {
        if (k !== "act" || g.phase !== "run" || g.input !== "tippen" || p.id === g.explainer || !(g.all || p.team === g.turn)) break;
        const text = String(b.text || "").slice(0, 80).trim(); if (!text) break;
        const ok = isCorrect(text, g.word);
        const fe = { name:p.name, team:p.team, text: ok ? g.word : text, ok, pending: !ok && aiOn(r) };
        g.feed.push(fe); if (g.feed.length > 30) g.feed.shift();
        if (ok) actMark(r, p.team);
        else if (fe.pending){
          const word = g.word;
          guessChecker.check("act|" + hk(word) + "|" + slfNorm(text), { loesung:word, eingabe:text }, res => {
            fe.pending = false;
            if (res && res.ok && r.g === g && g.phase === "run" && g.word === word){ fe.ok = true; fe.text = word + " (" + text + ")"; actMark(r, p.team); }
            broadcast(r);
          });
        }
        break;
      }
      case "fail":   if (k === "act" && p.id === g.explainer) actEnd(r); break;
      case "actNext":if (k === "act" && p.id === g.explainer) actNext(r); break;
    }
    broadcast(r); return json(res, 200, { ok:true });
  }
  json(res, 400, { error:"Unbekannte Aktion" });
});

server.listen(PORT, "0.0.0.0", () => {
  const u = lanUrls();
  console.log("\n  Spieleabend läuft!\n");
  console.log("  Host-Bildschirm (auf diesem Gerät öffnen):  http://localhost:" + PORT + "/host");
  if (u.length) console.log("  Im WLAN erreichbar unter:  " + u.join("  ") + "\n  Die Handys scannen einfach den QR-Code am Host-Bildschirm.");
  console.log("\n  Beenden mit Strg+C.\n");
});
