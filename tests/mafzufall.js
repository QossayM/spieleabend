// Mafia: viele zufällige ganze Partien ohne Netz und mit künstlicher Uhr (Tausende Partien in Sekunden).
// Jede Nacht, jedes Urteil, jeder Sieger und alle Punkte werden unabhängig nachgerechnet; dazu Geheimnisse, Hängenbleiben, Rauswurf.
// node tests/mafzufall.js [Partien] [Startwert]    MAFZ_LOG=1 = Ablauf der ersten fehlerhaften Partie
const fs = require("fs"), path = require("path"), Module = require("module");
const ANZ = +process.argv[2] || 3000, SAAT = +process.argv[3] || 1, ROOT = path.join(__dirname, "..");
let saat = SAAT; const rnd = () => { saat = (saat + 0x6D2B79F5) | 0; let t = Math.imul(saat ^ saat >>> 15, 1 | saat); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const eins = l => l[Math.floor(rnd() * l.length)], ja = p => rnd() < p;
// Künstliche Uhr
let jetzt = 1.8e12, nr = 0; let uhren = new Map();
const uhr = { set:(fn, ms = 0) => { uhren.set(++nr, { at:jetzt + ms, fn }); return nr; }, clear:id => uhren.delete(id) };
class Zeit extends Date { constructor(...a){ a.length ? super(...a) : super(jetzt); } static now(){ return jetzt; } }
const naechste = () => { let b = null; for (const [id, t] of uhren) if (!b || t.at < b.at) b = { id, ...t }; return b; };
function lauf(ms){ const ende = jetzt + ms; for (let n; (n = naechste()) && n.at <= ende; ){ uhren.delete(n.id); jetzt = Math.max(jetzt, n.at); n.fn(); } jetzt = ende; }
// Server laden, ohne ihn zu starten
const NAMEN = ["createRoom","view","mafStart","mafNight","mafStep","mafAdvance","mafNarrDone","mafShown","mafKey","mafReady","mafAct","mafAct2","mafHeal","mafDone","mafLove","mafTip","mafCast","mafMayor","mafJudge","mafDecree","mafClown","mafShoot","mafMentor","autoAdvance","mafRauswurf","MAF_NAMES","MAF_EXTRA","MAF_MIN"];
const datei = path.join(ROOT, "server.js"), req = Module.createRequire(datei);
const M = { exports:{} }, stub = n => n === "http" ? { createServer:() => ({ listen(){}, on(){} }) } : req(n);
const Mathe = Object.create(Math); Object.getOwnPropertyNames(Math).forEach(k => Mathe[k] = Math[k]); Mathe.random = rnd;
new Function("require", "module", "exports", "__dirname", "__filename", "setTimeout", "clearTimeout", "setInterval", "Date", "Math", "setImmediate",
  fs.readFileSync(datei, "utf8").replace(/^#!.*/, "") + "\nmodule.exports={" + NAMEN.join(",") + "};")(stub, M, M.exports, ROOT, datei, uhr.set, uhr.clear, () => 0, Zeit, Mathe, () => 0);
const S = M.exports;

// MAFZ_SAMMEL=datei: verschiedene Spielstände (TV und Handys) für tests/mafbild.js aufheben
const SAMMEL = process.env.MAFZ_SAMMEL, stand = new Map(), LEUTE = ["Maximilian-Alexander","Zoë","Ali","Bea","Cem","Dana","Emre","Fatma","Gül","Hans-Peter","Ines","Jan","Katharina","Lou","Mustafa","Noor"];
function sammeln(art, v){
  const n = v.news, d = v.verdict, h = v.hunt, m = v.mine, hows = l => (l || []).map(x => x.how).sort().join("+");
  const k = JSON.stringify([art, v.phase, v.step, v.nightMode, v.hold, v.ann, v.said, v.winner, v.prog.length > 11, n && [!!n.victim, n.savedBy, !!n.shot, n.shotSaved, hows(n.more), !!n.muted], d && [!!d.out, d.tie, d.fool, d.cancel, d.decree, hows(d.more)], h && [h.step, !!h.target, hows(h.more)],
    !!v.clown, !!v.mayor, (v.ghost || []).includes(v.step), m && [m.role, m.alive, m.myStep, !!m.act, !!m.act2, m.canVote, m.canClown, m.canShow, m.canDecree, m.canJudge, !!m.ghostCall, !!m.hunting, !!m.prey, m.potions, !!m.lover, m.turned, m.wasExe]]);
  if (!stand.has(k)) stand.set(k, JSON.stringify(v));
}
const fehler = new Map(), stat = {};
let log = [], wo = "";
const melde = (art, text) => { const f = fehler.get(art); if (f) f.n++; else fehler.set(art, { n:1, wo, text, log:log.slice(-60) }); };
const pruef = (c, art, text) => { stat.pruef = (stat.pruef || 0) + 1; if (!c) melde(art, typeof text === "function" ? text() : text || ""); };
const BOESE = ["mafia","boss","spy","sab","bomber","blackmail"], boese = t => BOESE.includes(t), VERDECKT = ["boss","spy"];
const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// Gezielte Fälle, die nur selten in einer zufälligen Partie zusammentreffen.
for (const night of ["eyes", "phone"]) for (const mafia of [false, true]) for (const opfer of [false, true]) for (const gift of [false, true]){
  if (!mafia && opfer) continue;
  wo = [night, mafia, opfer, gift].join("/");
  const r = S.createRoom([]);
  const rollen = [mafia ? "mafia" : "killer", "witch", "vig", "medium", "doc", "town"];
  rollen.forEach((role, i) => r.players.push({ id:"p" + i, name:"N" + i, conns:1 }));
  S.mafStart(r, { rounds:1, time:120, night, extra:[] });
  const g = r.g;
  rollen.forEach((role, i) => g.roles["p" + i] = role);
  g.witch = { heal:true, poison:gift }; g.shotUsed = true;
  S.mafNight(r);
  pruef(S.view(r, null, true).lage.traenke === +mafia + +gift, "Erzähler bietet einen Trank an, der nichts bringt");
  pruef(!!S.view(r, r.players[1], false).mafiaWeg === !mafia, "Hexe erfährt nicht, dass es kein Mafia-Opfer gibt");
  if (night === "phone"){
    if (gift){ g.narr = null; S.mafAct(r, r.players[1], "skip", true); pruef(!!g.open.p1 === mafia, "Handy-Nacht wartet auf unmöglichen Heiltrank"); g.open.p1 = mafia && !gift; }
    pruef(!!g.open.p1 === (mafia && !gift), "Falsche Wartepflicht für Heiltrank");
  } else {
    pruef(g.step === "sleep", "Einschlafen übersprungen");
    S.mafStep(r, 1);
    if (opfer) g.acts.p0 = "p5";
    S.mafStep(r, 2);
    pruef(g.step === (gift || opfer ? "witch" : "doc"), "Falscher Hexenaufruf", g.step);
    pruef(!g.steps.includes("vig") && !g.steps.includes("medium"), "Kugel verbraucht oder keine Toten");
  }
  uhren.clear();
}

// Getrennte Mafia und späte Folgefragen („Augen zu“)
{
  wo = "Einigung und Folgezeit";
  const r = S.createRoom([]), rollen = ["mafia", "mafia", "medium", "town", "town", "town", "town"];
  rollen.forEach((role, i) => r.players.push({ id:"p" + i, name:"N" + i, conns:1 }));
  S.mafStart(r, { rounds:1, time:120, night:"eyes", extra:[] });
  const g = r.g; rollen.forEach((role, i) => g.roles["p" + i] = role); g.roles.p6 = "town"; g.alive.p6 = false;
  S.mafNight(r); S.mafStep(r, 1); S.mafNarrDone(r);
  S.mafAct(r, r.players[1], "p4"); r.players[1].conns = 0; S.mafAct(r, r.players[0], "p3");
  pruef(g.einig === "p3", "Einigung der Verbundenen nicht festgehalten");
  lauf(2000);
  pruef(g.pending && g.pending.victim === "p3", "Opfer weicht von der Ansage am Handy ab", () => JSON.stringify(g.pending));
  pruef(g.step === "medium", "Totenbeschwörer nicht aufgerufen", g.step);
  S.mafNarrDone(r); lauf(18000); S.mafAct(r, r.players[2], "p6"); lauf(8000);
  pruef(g.step === "medium", "Spät gerufener Geist hat keine Zeit mehr");
  lauf(3000); pruef(g.step !== "medium", "Verlängerung endet nicht");
  uhren.clear();
}

function partie(i){
  uhren = new Map(); log = [];
  const n = 4 + Math.floor(rnd() * 13), augen = ja(.5), tv = ja(.85), kicks = ja(.25), extra = ja(.3) ? S.MAF_EXTRA.slice() : S.MAF_EXTRA.filter(() => ja(.45));
  wo = `Partie ${i} (${n} Pers., ${augen ? "Augen zu" : "Handy"}${tv ? "" : ", ohne TV"}${kicks ? ", Rauswurf" : ""})`;
  const r = S.createRoom([]);
  for (let k = 0; k < n; k++) r.players.push({ id:"p" + k, token:"t" + k, name:"N" + k, team:k % 2, conns:1, av:k });
  if (SAMMEL) r.players.forEach((p, k) => p.name = LEUTE[k]);
  S.mafStart(r, { rounds:1, time:120, night:augen ? "eyes" : "phone", extra });
  const g = r.g, start = { ...g.roles }, ziel0 = { ...g.exeTarget }, genutzt = {};
  const P = id => r.players.find(p => p.id === id), da = id => !!P(id), lebt = id => g.alive[id] && da(id), nm = id => (P(id) || {}).name || "N" + id.slice(1);
  const v = p => S.view(r, p, false), tvv = () => S.view(r, null, true);
  const wer = t => r.players.filter(p => g.alive[p.id] && g.roles[p.id] === t)[0];
  log.push(Object.entries(start).map(([a, b]) => nm(a) + "=" + b).join(" "));
  // Verteilung
  const zahl = t => Object.values(start).filter(x => x === t).length;
  pruef(Object.values(start).filter(boese).length === (n >= 12 ? 4 : n >= 9 ? 3 : n >= 6 ? 2 : 1), "Verteilung: Mafia-Zahl");
  pruef(zahl("doc") === 1 && zahl("det") === (n >= 5 ? 1 : 0), "Verteilung: Arzt/Detektiv");
  S.MAF_EXTRA.forEach(t => { const z = zahl(t); pruef(z === 0 || (n >= (S.MAF_MIN[t] || 0) && (extra.includes(t) || t === "jester") && z <= (t === "twin" ? 2 : 1)), "Verteilung: Sonderrolle", t + " " + z); });
  Object.entries(ziel0).forEach(([e, z]) => pruef(e !== z && !boese(start[z]), "Henker-Ziel ist unschuldig"));

  const setup0 = JSON.stringify(tvv().setup);
  // Was jedes Handy sieht: keine fremden Rollen, nichts vor dem Erzähler
  let vorher = null;
  function sicht(){
    const still = ["morning","verdict","over"].includes(g.phase) || (g.phase === "hunt" && g.step === "shot");
    const stufe = still ? (g.shown && g.shown.key === S.mafKey(g) ? g.shown.stage : 0) : 9, bild = {};
    const t = tvv(); if (SAMMEL) sammeln("tv", t);
    pruef(g.phase === "over" || (g.turned && !g.alive[g.turned]) || JSON.stringify(t.setup) === setup0, "Aufstellung verrät Rollenwechsel (Wolfskind/Henker)", () => setup0 + " → " + JSON.stringify(t.setup));
    pruef(!JSON.stringify(t).includes("undefined") && !JSON.stringify([t.news, t.verdict, t.hunt, t.clown]).includes('"?"'), "TV-Daten mit Lücke „?“", () => JSON.stringify([g.phase, t.news, t.verdict, t.hunt]));
    if (g.phase !== "over") t.prog.forEach(x => pruef(!x.role || !g.alive[x.id] || g.mayor === x.id || g.foolHit[x.id] || g.exposed[x.id], "TV zeigt geheime Rolle"));
    pruef(!t.mine, "TV hat geheime Daten");
    for (const p of r.players){
      const s = v(p), m = s.mine, txt = JSON.stringify(s), _ = SAMMEL && sammeln("ph", s), alt = vorher && vorher[p.id];
      pruef(!s.preview && !s.narrKey, "Handy bekommt die Erzähler-Vorschau");
      if (s.phase !== "over" || s.hold) s.prog.forEach(x => { if (x.role && x.id !== p.id) pruef(!g.alive[x.id] || g.mayor === x.id || g.foolHit[x.id] || g.exposed[x.id], "Handy zeigt fremde Rolle"); });
      pruef(!m.mates || boese(g.roles[p.id]), "Mafia-Partner bei Nicht-Mafia");
      pruef(!/undefined|NaN/.test(txt), "Handy-Daten mit undefined");
      if (!["over"].includes(g.phase)) pruef(![m.lover, m.twin, m.exeTarget, m.mentor, m.prey, m.bomb].includes("?"), "Handy-Notiz zeigt „?“ statt Namen", () => JSON.stringify([m.role, m.lover, m.twin, m.exeTarget, m.mentor, m.prey, m.bomb]));
      const b = bild[p.id] = { lebt:s.prog.map(x => x.id + x.alive), rollen:s.prog.map(x => x.id + x.role), nv:s.prog.map(x => x.id + x.noVote), mayor:s.mayor, punkte:JSON.stringify(s.scores),
        rolle:m.role, ich:m.alive, turned:!!m.turned, ziel:m.dayTargets, zeigen:m.canShow };
      if (stufe < 1 && alt){
        const weg = r.players.length !== alt.n;
        if (!weg) for (const k of ["lebt","rollen","nv","mayor","punkte","rolle","ich","turned"]) pruef(JSON.stringify(b[k]) === JSON.stringify(alt[k]), "vor dem Erzähler verraten: " + k, () => g.phase + "/" + g.ann + ": " + JSON.stringify(alt[k]) + " → " + JSON.stringify(b[k]));
        const tot = r.players.filter(x => !g.alive[x.id] && alt.lebt.includes(x.id + "true"));
        if (tot.length && b.ziel.length) pruef(tot.every(x => x.id === p.id || (g.exposed[x.id]) || b.ziel.includes(x.id)), "vor dem Erzähler verraten: Zielliste der geheimen Aktion");
      }
      b.n = r.players.length;
    }
    vorher = bild;
  }
  const sag = (...a) => log.push(a.join(" "));

  // Ein Handy tut irgendetwas Erlaubtes, dazu verbotene Versuche
  function nachtzug(p, wild){
    const m = v(p).mine; if (!m.role) return;
    if (m.ghostCall && !m.ghostCall.tip && ja(.7)){ S.mafTip(r, p, eins(m.ghostCall.targets)); return; }
    if (!m.alive){ const a = JSON.stringify([g.acts, g.acts2]); S.mafAct(r, p, eins(r.players).id); S.mafAct2(r, p, eins(r.players).id); pruef(JSON.stringify([g.acts, g.acts2]) === a, "Tote handeln nachts"); return; }
    if (augen && !m.myStep){ const a = JSON.stringify([g.acts, g.acts2, g.healNow]); if (wild){ S.mafAct(r, p, eins(r.players).id); S.mafAct2(r, p, eins(r.players).id); S.mafHeal(r, p); pruef(JSON.stringify([g.acts, g.acts2, g.healNow]) === a, "handelt außerhalb des eigenen Schritts"); } return; }
    if (m.role === "cupid" && m.love){ while (g.love.length < 2){ const z = eins(m.targets); if (!g.love.includes(z)) S.mafLove(r, p, z); } }
    else {
      if (m.targets2.length && ja(.7)) S.mafAct2(r, p, eins(m.targets2));
      if (m.role === "witch" && m.potions.heal && m.prey && ja(.4) && !m.potions.healNow) S.mafHeal(r, p);
      if (m.targets.length && !(m.act && ["det","seer","medium"].includes(m.role))){
        let z = eins(m.targets); if (boese(m.role)){ const a = r.players.map(x => boese(g.roles[x.id]) && g.alive[x.id] && g.acts[x.id]).filter(Boolean)[0]; if (a && ja(.9)) z = a; }
        if (["vig","witch","medium"].includes(m.role) && ja(.4)) z = "skip";
        S.mafAct(r, p, z);
      }
    }
    if (augen ? !(g.done || {})[p.id] : g.open[p.id]) S.mafDone(r, p);
  }
  // Nachrechnen der Nacht aus den Spielregeln
  function nachtSoll(){
    const lebend = r.players.filter(p => g.alive[p.id]).map(p => p.id), sab = wer("sab");
    const gesperrt = sab && !genutzt.sab && lebend.includes(g.acts2[sab.id]) ? g.acts2[sab.id] : null;
    const tut = t => { const p = wer(t); return p && p.id !== gesperrt ? p.id : null; }, wahl = t => { const p = tut(t), z = p && g.acts[p]; return z && lebend.includes(z) ? z : null; };
    let opfer = g.pending ? g.pending.victim : null, moeglich = null;
    if (opfer && !lebend.includes(opfer)) opfer = null;
    if (!opfer){ const c = {}; lebend.filter(x => boese(g.roles[x]) && x !== gesperrt).forEach(x => { const z = g.acts[x]; if (lebend.includes(z)) c[z] = (c[z] || 0) + 1; }); const mx = Math.max(0, ...Object.values(c)); moeglich = g.pending && g.pending.victim === null ? [] : Object.keys(c).filter(k => c[k] === mx); }
    return { lebend, gesperrt, opfer, moeglich, arzt:wahl("doc"), waechter:tut("guard"), schutz:wahl("guard"), heil:!!(tut("witch") && g.witch.heal && g.healNow), gift:g.witch.poison ? wahl("witch") : null,
      kugel:genutzt.vig ? null : wahl("vig"), killer:wahl("killer"), elder:{ ...g.elderHit }, rollen:{ ...g.roles }, liebe:g.lovers && g.lovers.slice(), bombe:{ ...g.bomb } };
  }
  function kette(tot, a){ const w = [...tot]; for (let k = 0; k < w.length; k++){ const x = w[k], add = y => { if (y && a.lebend.includes(y) && !w.includes(y)) w.push(y); };
    if (g.lovers && g.lovers.includes(x)) add(g.lovers.find(y => y !== x)); if (a.rollen[x] === "bomber") add(a.bombe[x]); } return w; }
  function nachtPruefen(a){
    const N = g.news, tot = a.lebend.filter(x => !g.alive[x]); let ziel = a.opfer;
    if (!ziel && a.moeglich.length){ if (a.moeglich.length === 1) ziel = a.moeglich[0]; else return; }   // Mafia uneinig: Zufall, hier nicht nachrechenbar
    const w = new Set(); let wache = a.waechter;
    const fuer = x => { if (wache && a.schutz === x && wache !== x && !w.has(wache)){ w.add(wache); return true; } return false; };
    if (ziel && ziel !== a.arzt && !fuer(ziel) && !a.heil && !(a.rollen[ziel] === "elder" && !a.elder[ziel])) w.add(ziel);
    if (a.kugel && a.kugel !== a.arzt) w.add(a.kugel);
    if (a.killer && !w.has(a.killer) && a.killer !== a.arzt && !fuer(a.killer)) w.add(a.killer);
    if (a.gift) w.add(a.gift);
    const soll = kette([...w], a);
    pruef(gleich(soll, tot), "Nacht: falsche Tote", () => "soll " + soll.map(nm) + " ist " + tot.map(nm) + " " + JSON.stringify(a));
    const gesagt = [N.victim, N.shot, ...N.more.filter(m => !/Saved/.test(m.how)).map(m => m.id)].filter(Boolean);
    pruef(gleich(gesagt, tot), "Nacht: Nachricht passt nicht zu den Toten", () => gesagt + " / " + tot);
    pruef(!N.saved || !!ziel, "Nacht: gerettet ohne Angriff");
    if (a.kugel) genutzt.vig = true; if (a.gesperrt) genutzt.sab = true;
    pruef(!a.gift || !g.witch.poison, "Gift nicht verbraucht"); pruef(!a.heil || !ziel || !g.witch.heal, "Heiltrank nicht verbraucht");
    pruef(!N.muted || g.alive[N.muted], "Toter erpresst");
  }
  // Sieger nach den Regeln
  function sieger(){
    const l = r.players.filter(p => g.alive[p.id]).map(p => p.id), b = l.filter(x => boese(g.roles[x])).length;
    if (g.lovers && g.lovers.length === 2 && l.length === 2 && g.lovers.every(x => l.includes(x)) && boese(g.roles[l[0]]) !== boese(g.roles[l[1]])) return "lovers";
    if (l.some(x => g.roles[x] === "killer")) return l.length <= 2 ? "killer" : null;
    return !b ? "town" : b >= l.length - b ? "mafia" : null;
  }
  let sonder = null; const lebendWeg = new Set();   // lebend rausgeworfen
  function schluss(){
    const w = sonder ? sonder.art : sieger();
    stat[g.winner] = (stat[g.winner] || 0) + 1;
    pruef(g.winner === w, "falscher Sieger", () => g.winner + " statt " + w);
    Object.keys(g.roles).forEach(id => { const t = g.roles[id]; let s = 0;
      if (w === "lovers") s = g.lovers.includes(id) ? 3 : 0;
      else if (w === "killer") s = t === "killer" ? 3 : 0;
      else if (sonder) s = sonder.id === id ? 3 : 0;
      else if (w === "mafia" ? boese(t) : !boese(t) && !["jester","exe","killer","survivor"].includes(t)) s = 2 + (g.alive[id] ? 1 : 0);
      if (t === "survivor" && g.alive[id]) s += 2;
      if (da(id)) pruef((g.scores[id] || 0) === s, "Punkte falsch bei Sieg " + w, () => nm(id) + " " + start[id] + "→" + t + (g.alive[id] ? "" : " (tot)") + ": " + (g.scores[id] || 0) + " statt " + s); });
  }
  // TV: Stufen melden, dann fertig
  function erzaehler(){ if (!tv) return; const k = S.mafKey(g); for (const s of [.5, 1, 2, 3]){ if (g.phase === "over" || s < 3){ S.mafShown(r, k, s); sicht(); lauf(700); if (S.mafKey(g) !== k) return; } } S.mafNarrDone(r); if (g.phase === "over") S.mafShown(r, k, 9); sicht(); }
  function rauswurf(){
    if (!kicks || !ja(.12) || r.players.length <= 3 || g.phase === "over") return;
    const x = eins(r.players); if (g.alive[x.id]) lebendWeg.add(x.id); r.players = r.players.filter(p => p !== x); sag("  Rauswurf", x.name, start[x.id], "in", g.phase); if (S.mafRauswurf) S.mafRauswurf(r); S.autoAdvance(r); vorher = null;
    const s = g.phase !== "over" && !["night","hunt"].includes(g.phase) ? sieger() : null;
    if (g.phase === "day" || g.phase === "vote") pruef(!s, "nach Rauswurf entschieden, Spiel läuft weiter", () => g.phase + ": eigentlich " + s);
  }
  sicht();
  const w0 = r.players.find(p => g.roles[p.id] === "wild"); if (w0 && ja(.7)){ const z = eins(r.players.filter(p => p !== w0)).id; S.mafMentor(r, w0, z); }
  let t0 = jetzt, schritte = 0, letzt = "";
  while (g.phase !== "over" && schritte++ < 600){
    const k = S.mafKey(g); if (k !== letzt){ letzt = k; t0 = jetzt; sag("·", k); }
    pruef(jetzt - t0 < 200000, "hängt in " + g.phase); if (jetzt - t0 > 400000) return;
    if (r.g !== g) return;
    rauswurf(); if (g.phase === "over") break;
    if (g.phase === "roles"){ erzaehler(); r.players.forEach(p => S.mafReady(r, p)); if (g.phase === "roles") lauf(30000); if (g.phase === "roles" && !tv) lauf(180000); continue; }
    if (g.phase === "night"){
      if (!augen && !g.witch.poison && !r.players.some(p => g.alive[p.id] && boese(g.roles[p.id])))
        pruef(!r.players.some(p => g.roles[p.id] === "witch" && g.open[p.id]), "Handy wartet ohne Mafia auf Heiltrank");
      const vorN = g.night, st = g.step; if (augen && st && st !== "sleep" && tv){ if (st === "mafia") pruef(r.players.some(p => g.alive[p.id] && boese(g.roles[p.id])), "tote Mafia wird aufgerufen"); 
        // Wer lebend aufgerufen wird, muss auch etwas tun können
        const dran = r.players.filter(p => g.alive[p.id] && v(p).mine.myStep), spott = g.ghost.includes(st);
        if (st === "witch" && !spott && !g.witch.poison && !g.witch.healNow)
          pruef(g.witch.heal && !!g.pending?.victim, "Hexe ohne Gift und ohne Mafia-Opfer aufgerufen");
        if (!spott) pruef(!dran.length || dran.some(p => { const m = v(p).mine; return m.targets.length || (m.potions && m.potions.heal) || m.love; }), "aufgerufen, obwohl nichts zu tun ist: " + st);
        if (spott) pruef(Object.keys(g.roles).some(x => g.roles[x] === st && !g.alive[x] && !lebendWeg.has(x)), "Spott über jemanden, der nicht tot ist: " + st);
        pruef(!(genutzt.vig && st === "vig"), "Vigilante ohne Kugel aufgerufen"); erzaehler(); } else erzaehler();
      for (const p of r.players.slice()) if (g.phase === "night" && g.step === st) nachtzug(p, ja(.3));
      if (g.phase !== "night"){ continue; }
      // bis zum nächsten Zeitpunkt laufen und beim Morgen nachrechnen
      let runden = 0;
      while (g.phase === "night" && g.step === st && runden++ < 40){ const nx = naechste(); if (!nx) { melde("Nacht ohne Uhr", S.mafKey(g)); return; }
        if (!g.lovers && [...Object.values(g.roles)].includes("cupid") && !augen && nx.at - jetzt < 5000 && g.closing){ /* Amor wird am Morgen besiegelt */ }
        const a = nachtSoll(); jetzt = Math.max(jetzt, nx.at); uhren.delete(nx.id); nx.fn();
        if (g.phase !== "night"){ nachtPruefen(a); sag("  tot:", a.lebend.filter(x => !g.alive[x]).map(nm).join(",") || "-", g.news ? JSON.stringify(g.news.more) : ""); } }
      sicht(); continue;
    }
    if (g.phase === "morning"){ erzaehler(); if (g.phase === "morning"){ tagsueber(); S.mafAdvance(r); } sicht(); continue; }
    if (g.phase === "hunt"){
      if (g.step === "aim"){ erzaehler(); const h = P(g.hunt.id);
        if (h){ const m = v(h).mine; pruef(m.hunting && m.hunting.length, "Mujahid ohne Ziele");
          if (ja(.25)){ S.mafShoot(r, h, "skip"); pruef(g.step === "shot", "Mujahid: „Verzichten“ wirkt nicht"); }
          else { const a = { lebend:r.players.filter(p => g.alive[p.id]).map(p => p.id), rollen:{ ...g.roles }, bombe:{ ...g.bomb } }, z = eins(m.hunting); S.mafShoot(r, h, z); const tot = a.lebend.filter(x => !g.alive[x]), so = kette([z], a); pruef(gleich(tot, so), "Schuss: falsche Tote"); } }
        if (g.step === "aim") lauf(95000); sicht(); }
      else { erzaehler(); lauf(tv ? 4500 : 65000); sicht(); }
      continue;
    }
    if (g.phase === "day"){ erzaehler(); tagsueber(); if (g.phase !== "day"){ sicht(); continue; } if (ja(.8)) r.players.forEach(p => { if (g.phase === "day" && !g.ready[p.id]) S.mafReady(r, p); }); if (g.phase === "day") lauf(tv ? 121000 : 181000); sicht(); continue; }
    if (g.phase === "vote"){
      erzaehler(); if (ja(.2)) tagsueber();
      const opf = eins(r.players.filter(p => g.alive[p.id])).id;
      for (const p of r.players.slice()){ if (g.phase !== "vote") break; const m = v(p).mine, a = JSON.stringify(g.votes); const z = ja(.1) ? "skip" : ja(.7) && opf !== p.id ? opf : eins(r.players).id;
        if (r.players.filter(q => g.alive[q.id] && !g.noVote[q.id] && g.muted !== q.id && !g.votes[q.id]).length === 1 && m.canVote && !g.votes[p.id]){ urteil(() => S.mafCast(r, p, z), p, z); }
        else S.mafCast(r, p, z);
        if (g.phase === "vote" && (!m.alive || !m.canVote)) pruef(JSON.stringify(g.votes) === a, "stimmt ab ohne Stimmrecht"); }
      if (g.phase === "vote") urteil(() => lauf(tv ? 61000 : 121000)); sicht(); continue;
    }
    if (g.phase === "verdict"){ erzaehler(); if (g.phase === "verdict"){ const key = S.mafKey(g); lauf(3500); if (S.mafKey(g) === key) S.mafAdvance(r); } sicht(); continue; }
  }
  if (g.phase === "over"){ if (g.said) pruef(v(r.players[0]).hold !== 1, "schon Angesagtes wird wieder versteckt"); erzaehler(); schluss(); if (!tv){ lauf(46000); pruef(!v(r.players[0]).hold, "ohne TV bleibt das Ende verdeckt"); } stat.partien = (stat.partien || 0) + 1; }
  else melde("Partie endet nicht", S.mafKey(g));

  function urteil(tun, letzter, z){
    const lebend = r.players.filter(p => g.alive[p.id]).map(p => p.id), rollen = { ...g.roles }, fool0 = { ...g.foolHit }, votes = { ...g.votes }, zi = { ...g.exeTarget };
    if (letzter && (z === "skip" || (lebend.includes(z) && z !== letzter.id))) votes[letzter.id] = z;
    const stumm = g.muted, nv = { ...g.noVote }, chef = g.mayor, henkerLebt = id => g.alive[id]; const henker = Object.keys(zi).filter(e => rollen[e] === "exe" && henkerLebt(e));
    const dec = g.decree;
    tun(); if (!g.verdict) return;
    let out; if (g.verdict.decree || g.verdict.cancel) out = g.verdict.decree ? g.verdict.out : null;
    else { const c = {}; let nie = 0; Object.entries(votes).forEach(([a, b]) => { if (!lebend.includes(a) || nv[a] || a === stumm) return; const w = a === chef ? 2 : 1; if (b === "skip") nie += w; else if (lebend.includes(b)) c[b] = (c[b] || 0) + w; });
      const mx = Math.max(0, ...Object.values(c)), top = Object.keys(c).filter(x => c[x] === mx); out = top.length === 1 && mx > nie ? top[0] : null; }
    pruef(g.verdict.out === out, "falsches Urteil", () => g.verdict.out + " statt " + out + " " + JSON.stringify(votes));
    const depp = out && rollen[out] === "fool" && !fool0[out], soll = out && !depp ? kette([out], { lebend, rollen, bombe:g.bomb }) : [], tot = lebend.filter(x => !g.alive[x]);
    pruef(gleich(soll, tot), "Urteil: falsche Tote", () => soll + " / " + tot);
    if (out && !depp){ if (rollen[out] === "jester") sonder = { art:"jester", id:out }; else { const e = henker.find(x => zi[x] === out); if (e) sonder = { art:"exe", id:e }; } }
    pruef(!sonder || g.phase === "over", "Narr/Henker gewinnt nicht sofort"); sag("  Urteil:", out ? nm(out) + " " + rollen[out] : "niemand", JSON.stringify(g.verdict.more));
  }
  function tagsueber(){
    for (const p of r.players.slice()){
      if (!["morning","day","vote"].includes(g.phase)) return; const m = v(p).mine; if (!m.role) continue;
      if (m.canShow && ja(.4)) S.mafMayor(r, p);
      if (m.canClown && ja(.4) && m.dayTargets.length){ const z = eins(m.dayTargets); S.mafClown(r, p, z); pruef(g.exposed[z] && !v(p).mine.canClown, "Clown-Aktion wirkt nicht"); }
      if (m.canDecree && ja(.15) && m.dayTargets.length) urteil(() => S.mafDecree(r, p, eins(m.dayTargets)));
      else if (m.canJudge && ja(.2)) urteil(() => S.mafJudge(r, p));
      if (["morning","day","vote"].includes(g.phase)) sicht();
    }
  }
}
const t = process.hrtime.bigint(); process.on("exit", () => { if (SAMMEL) fs.writeFileSync(SAMMEL, "[" + (() => { const je = {}; return [...stand].filter(([k]) => { const a = JSON.parse(k), g = [a[0], a[1], a[0] === "ph" && a.at(-1) ? a.at(-1)[0] : 0, a[4], a[5], a[2]].join(); return (je[g] = (je[g] || 0) + 1) <= (a[0] === "tv" ? 60 : 9); }); })().map(([k, v]) => `[${JSON.stringify(JSON.parse(k)[0])},${v}]`).join(",\n") + "]"); });
for (let i = 1; i <= ANZ; i++){ saat = SAAT * 1e6 + i; try { partie(i); } catch (e){ melde("Absturz: " + e.message, (e.stack || "").split("\n").slice(1, 4).join(" ").slice(0, 400)); } }
console.log(`${ANZ} Partien, ${stat.pruef} Prüfungen, ${Number((process.hrtime.bigint() - t) / 1000000n) / 1000} s · Sieger: ` + ["town","mafia","killer","jester","exe","lovers"].map(k => k + " " + (stat[k] || 0)).join(", "));
[...fehler].sort((a, b) => b[1].n - a[1].n).forEach(([k, f]) => console.log("  ✗ " + k + " (" + f.n + "×), zuerst " + f.wo + (f.text ? "\n      " + String(f.text).slice(0, 500) : "") + (process.env.MAFZ_LOG ? "\n      " + f.log.join("\n      ") : "")));
console.log(fehler.size ? "FEHLER: " + fehler.size : stat.pruef + " Prüfungen bestanden");
process.exit(fehler.size ? 1 : 0);
