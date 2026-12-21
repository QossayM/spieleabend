// Spielgeräusche am Fernseher. Oben die Regeln (reine Funktionen, tests/klang.js), unten das Abspielen.
// Die Klänge baut klang/effekte.py. Regel: Geräusche verraten nichts, darum bei Spion und Mafia keine Töne für Handlungen Einzelner.

// Phasen mit Zeitdruck: hier tickt es zum Schluss. Mafia und Wortbombe haben eigene Uhren.
const KLANG_UHR = { sch:["guess"], leo:["all"], act:["run"], slf:["write"], bluff:["write", "vote"], who:["hints"], spy:["talk", "vote", "last"], stn:["play"] };
const KLANG_AUFL = { sch:"reveal", leo:"result", bluff:"reveal", who:"reveal", spy:"reveal", stn:"reveal" };
const KLANG_RUNDE = { sch:"guess", leo:"all", act:"run", slf:"write", bluff:"write", who:"hints", spy:"talk" };   // hier geht es los (Wortbombe tickt selbst)
const klangUhr = v => !!v && !!v.endAt && (KLANG_UHR[v.game] || []).includes(v.phase);
// Kurze Uhren (20 s pro Hinweis) ticken kürzer, sonst nervt es
const klangFenster = v => { const t = v.time || v.tempo || (v.cur && v.cur.secs) || 60; return Math.max(3, Math.min(10, Math.round(t / 4))); };
const klangTick = (v, left) => !klangUhr(v) || left < 1 || left > klangFenster(v) ? null : left <= 3 ? "puls" + (4 - left) : left % 2 ? "tick" : "tack";
// Kommt jetzt die Auflösung? Dann hält der Fernseher einen Moment die Luft an.
const klangAufl = (a, b) => !!a && !!b && a.game === b.game && a.phase !== b.phase && a.phase !== "end" &&
  (b.phase === KLANG_AUFL[b.game] || (b.game === "spy" && b.phase === "last"));

function klangFertig(v){   // wie viele haben schon abgegeben? (steht auch am Fernseher)
  const n = (l, f) => (l || []).filter(f).length;
  if (v.game === "sch" && v.phase === "guess") return n(v.guesses, p => p.submitted);
  if (v.game === "bluff" && v.phase === "write") return n(v.prog, p => p.wrote);
  if (v.game === "bluff" && v.phase === "vote") return n(v.prog, p => p.voted);
  if (v.game === "stn" && v.phase === "write") return n(v.prog, p => p.wrote);
  if (v.game === "leo" && v.phase === "all" && v.cur.stage === "steal") return n(v.cur.ans, x => x.done && x.team !== v.cur.turn0);
  return 0;
}
// Unterschied zweier Stände -> Geräusche [[Name, Verzögerung in s, Lautstärke]]. „gag“ = nur selten spielen.
function klangDiff(a, b){
  if (!a || !b || a.code !== b.code) return [];
  if (!b.game && a.game) return [];
  if (!b.game){   // Lobby: wer dazukommt, klingt; jeder Weitere einen Ton höher
    const da = v => v.teams.flatMap(t => t.members).map(p => p.id), alt = new Set(da(a)), n = da(b);
    return n.some(id => !alt.has(id)) ? [["dazu" + ((n.length - 1) % 5 + 1), 0]] : [];
  }
  if (b.phase !== "end" && (a.game !== b.game || a.phase === "end")) return b.game === "mafia" ? [] : [["start", 0]];   // Mafia eröffnet der Erzähler
  if (a.game !== b.game) return [];
  const g = b.game, neu = a.phase !== b.phase;
  if (b.phase === "end") return neu ? [["ENDE", 0]] : [];
  if (klangAufl(a, b)){
    if (g === "sch"){
      const da = b.guesses.filter(p => p.value != null), w = b.answer.value;
      if (!da.length) return [["falsch", 0]];
      if (da.some(p => p.hit)) return [["volltreffer", 0]];
      const wild = !b.q.year && w > 0 && da.some(p => p.value >= w * 10 || p.value <= w / 10);
      return [["aufloesung", 0], ...(wild ? [["gag", 1.5]] : [])];
    }
    if (g === "leo") return [[b.cur.ok ? "richtig" : "falsch", 0]];
    if (g === "who") return [[b.prog.some(p => p.solved) ? "aufloesung" : "falsch", 0]];
    if (g === "bluff") return [["aufloesung", 0], ...(b.opts.some(o => o.truth && !o.voters.length) && b.opts.some(o => o.voters.length) ? [["gag", 1.5]] : [])];
    return [["aufloesung", 0]];
  }
  if (neu){
    if ((g === "act" && a.phase === "run") || (g === "slf" && a.phase === "write") || (g === "spy" && b.phase === "vote")) return [["zeit", 0]];
    if ((g === "bluff" && b.phase === "vote") || (g === "stn" && a.phase === "write")) return [["fertig", 0]];
    if (KLANG_RUNDE[g] === b.phase) return [["runde", 0]];
    return [];
  }
  if (a.round !== b.round) return [];
  if (g === "act" && b.phase === "run" && b.guessed > a.guessed) return [["treffer" + Math.min(5, b.guessed), 0]];
  if (g === "who" && b.phase === "hints"){
    const n = (v, k) => v.prog.filter(p => p[k]).length;
    return n(b, "solved") > n(a, "solved") ? [["richtig", 0]] : a.hint === b.hint && n(b, "locked") > n(a, "locked") ? [["falsch", 0, 0.6]] : [];
  }
  if (g === "stn" && b.phase === "play" && b.turnN !== a.turnN) return b.lastGuess && b.lastGuess.fresh ? [[b.lastGuess.ok ? "richtig" : "falsch", 0]] : [];
  if (g === "leo" && b.phase === "all" && a.cur && a.cur.stage === "own" && b.cur.stage === "steal") return [["falsch", 0]];
  const n = klangFertig(b); return n <= klangFertig(a) ? [] : g === "sch" && n === b.guesses.length ? [["fertig", 0]] : [["ab" + Math.min(8, n), 0]];
}
// Siegerehrung: wann wird welcher Platz sichtbar (Sekunden)? null = keine (alle gleich oder nur einer)
function klangEhrung(ranking){
  const r = ranking || []; if (r.length < 2 || r[r.length - 1].rank === 1) return null;
  let t = 0.5; const s = [];
  for (const k of [3, 2]) if (r.some(x => x.rank === k)){ s.push({ rank:k, name:"platz" + k, at:t }); t += 1.3; }
  s.push({ rank:0, name:"wirbel", at:t }, { rank:1, name:"sieg", at:t + 2.25 });   // Wirbel 1,9 s, dann kurz Stille
  return s;
}
if (typeof module !== "undefined") module.exports = { klangDiff, klangTick, klangAufl, klangEhrung };

/* ---------- Abspielen (nutzt audioCtx, actx, tonZiel, music, V, render, host aus host.html) ---------- */
const KLANG_NAMEN = ["tick", "tack", "start", "runde", ...[1, 2, 3, 4, 5].map(i => "dazu" + i), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => "ab" + i), ...[1, 2, 3, 4, 5].map(i => "treffer" + i), "puls1", "puls2", "puls3",
  "fertig", "richtig", "falsch", "aufloesung", "volltreffer", "posaune", "zeit", "wirbel", "platz3", "platz2", "sieg"];
let klangAn = true, klangBufs = {}, klangVor = null, klangFx = null, musG = null, musF = null, gagAt = 0, falschAt = 0, uhrLast = "", dumpf = false;
let ehrung = null;   // { ab: Plätze ab hier sichtbar, srcs, timer }
const klangHoerbar = () => klangAn && !!actx && actx.state === "running" && !!klangBufs.aufloesung && !!klangBufs.sieg;
function klangLaden(){
  if (!klangAn || !audioCtx()) return;
  KLANG_NAMEN.forEach(n => { if (klangBufs[n] !== undefined) return; klangBufs[n] = null;
    fetch("/sfx/" + n + ".mp3").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => actx.decodeAudioData(a))
      .then(b => { klangBufs[n] = b; klangMelden(); }).catch(() => { delete klangBufs[n]; }); });
}
function klang(name, in_ = 0, vol = 1){
  if (!klangAn || !actx || actx.state !== "running" || !klangBufs[name]) return null;
  const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = klangBufs[name]; g.gain.value = 0.9 * vol;
  s.connect(g).connect(tonZiel("effekte")); s.start(actx.currentTime + 0.01 + in_); return s;
}
// Musik läuft über Web Audio, sobald es wach ist: so kann sie für Effekte leiser und bei Zeitdruck dumpf werden
function musikWeg(){
  if (musG || !actx || actx.state !== "running") return;
  try {
    const s = actx.createMediaElementSource(music); musG = actx.createGain(); musF = actx.createBiquadFilter();
    musF.type = "lowpass"; musF.frequency.value = 20000; musF.Q.value = 0.5; s.connect(musF).connect(musG).connect(tonZiel("musik"));
    actx.addEventListener("statechange", () => { if (actx.state !== "running") actx.resume().catch(() => {}); });   // sonst bliebe die Musik mit stehen
  } catch(e){ musG = null; }
}
function musikLeise(auf, sek){   // schnell runter, nach sek sanft zurück
  if (!musG) return; const p = musG.gain, t = actx.currentTime;
  p.cancelScheduledValues(t); p.setTargetAtTime(auf, t, 0.05); p.setTargetAtTime(1, t + sek, 0.5);
}
// Handys zeigen den Endstand erst nach der Siegerehrung, dafür muss der Server wissen, ob der Fernseher Ton macht
function klangMelden(){ const on = klangHoerbar(); if (V && V.game && on !== klangFx){ klangFx = on; host("fx", { on }); } }
function ehrungAus(){ if (!ehrung) return; clearTimeout(ehrung.timer); ehrung.srcs.forEach(s => { try { s && s.stop(); } catch(e){} }); ehrung = null; musikLeise(1, 0); }
function ehrungAn(ranking){
  const plan = klangEhrung(ranking); if (!plan){ klang("aufloesung"); musikLeise(0.25, 1.5); return; }
  ehrungAus(); const e = ehrung = { ab:4, srcs:plan.map(p => klang(p.name, p.at)), timer:null }, t0 = performance.now();
  musikLeise(0.12, plan[plan.length - 1].at + 5.5);
  const schritte = plan.filter(p => p.rank), weiter = () => {
    const p = schritte.shift(); if (!p || ehrung !== e) return;
    e.timer = setTimeout(() => { if (ehrung !== e) return; e.ab = p.rank; render(); weiter(); }, Math.max(0, p.at * 1000 - (performance.now() - t0)));
  }; weiter();
}
const ehrungZeigt = rank => !ehrung || rank >= ehrung.ab;
// Vor jedem Zeichnen: was hat sich geändert?
function klangSync(){
  const a = klangVor, b = V; if (a === b) return; klangVor = b;
  if (b.game || (actx && actx.state === "running")){ klangLaden(); musikWeg(); klangMelden(); }
  if (ehrung && b.phase !== "end") ehrungAus();
  if (!klangHoerbar()) return;
  for (let [n, at, vol] of klangDiff(a, b)){
    if (n === "ENDE"){ ehrungAn(b.ranking); continue; }
    if (n === "gag"){ if (Date.now() - gagAt < 240000 || Math.random() < 0.4) continue; gagAt = Date.now(); n = "posaune"; }   // selten, sonst ist er nicht mehr lustig
    if (n === "falsch"){ if (Date.now() - falschAt < 1200) continue; falschAt = Date.now(); }
    if (klang(n, at, vol) && !/^ab/.test(n)) musikLeise(/^(treffer|dazu)/.test(n) ? 0.55 : 0.25, at + (/^(treffer|dazu)/.test(n) ? 0.5 : 1.4));
  }
}
// Neuer Stand vom Server: vor einer Auflösung 0,45 s Stille, dann erst zeigen
let klangWarte = null, klangNeu = null;
function klangEmpfang(v, zeigen){
  klangNeu = v; if (klangWarte) return;
  if (!klangHoerbar() || !klangAufl(V, v)) return zeigen(v);
  musikLeise(0, 0.6); klangWarte = setTimeout(() => { klangWarte = null; zeigen(klangNeu); }, 450);
}
if (typeof document !== "undefined") setInterval(() => {
  if (!V) return; const an = klangHoerbar() && klangUhr(V) && !klangWarte, left = an ? secsLeft(V.endAt) : 0, n = an ? klangTick(V, left) : null;
  if (musF && dumpf !== !!n){ dumpf = !!n; musF.frequency.setTargetAtTime(n ? 700 : 20000, actx.currentTime, n ? 0.5 : 0.15); }
  if (!n) return; const k = V.endAt + "|" + left; if (k === uhrLast) return; uhrLast = k;
  klang(n, 0, n[0] === "t" ? 0.25 + 0.3 * (1 - left / 10) : 0.9);
}, 100);
