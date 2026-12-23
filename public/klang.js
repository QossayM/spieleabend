// Spielgeräusche am Fernseher. Oben die Regeln (reine Funktionen, tests/klang.js), unten das Abspielen.
// Die Klänge baut klang/effekte.py. Regel: Geräusche verraten nichts, darum bei Spion und Mafia keine Töne für Handlungen Einzelner.

// Phasen mit Zeitdruck: hier tickt es zum Schluss. Mafia und Wortbombe haben eigene Uhren.
const KLANG_UHR = { sch:["guess"], leo:["all"], act:["run"], slf:["write"], bluff:["write", "vote"], who:["hints"], spy:["talk", "vote", "last"], stn:["play"] };
const KLANG_AUFL = { sch:"reveal", leo:"result", bluff:"reveal", who:"reveal", spy:"reveal", stn:"reveal", slf:"review" };   // Auflösungen mit eigenem Klang (vgl. AUFL in common.js)
const KLANG_RUNDE = { sch:"guess", act:"run", slf:"write", bluff:"write", who:"hints", spy:"talk" };   // hier geht es los (Wortbombe tickt selbst, Leopardy klingt je nach Feld)
const klangUhr = v => !!v && !!v.endAt && (KLANG_UHR[v.game] || []).includes(v.phase);
// Eigene Klangfarbe pro Spiel: Datei „name-spiel“, sonst der gemeinsame Klang. Bei Spion und Mafia nur Auftakt (und Runde), nie Abgaben.
const KLANG_EIGEN = { sch:8, leo:5, act:0, slf:0, bluff:8, who:0, spy:0, stn:8, wb:0, mafia:0 };   // Zahl = eigene Abgabetöne
const klangEigene = g => !(g in KLANG_EIGEN) ? [] : ["start", ...(KLANG_RUNDE[g] ? ["runde"] : []), ...Array.from({ length:KLANG_EIGEN[g] }, (_, i) => "ab" + (i + 1))].map(n => n + "-" + g);
// Klänge, die es nur in einem Spiel gibt
const KLANG_EXTRA = { leo:["feld1", "feld2", "feld3"], who:[1, 2, 3, 4].map(i => "hinweis" + i), slf:[...[1, 2, 3, 4, 5].map(i => "zeile" + i), "strich", "gilt"], wb:[1, 2, 3, 4].map(i => "wbgeb" + i) };
const ZEILE_AB = 1.6, ZEILE_TAKT = 0.5;   // Stadt-Land-Fluss: nach dem Gong erscheint alle 0,5 s eine Kategorie (host.html, renderSlf)
// Kurze Uhren (20 s pro Hinweis) ticken kürzer, sonst nervt es
const klangFenster = v => { const t = v.time || v.tempo || (v.cur && v.cur.secs) || 60; return Math.max(3, Math.min(10, Math.round(t / 4))); };
const klangTick = (v, left) => !klangUhr(v) || left < 1 || left > klangFenster(v) ? null : left <= 3 ? "puls" + (4 - left) : left % 2 ? "tick" : "tack";
// Kommt jetzt die Auflösung? Dann hält der Fernseher einen Moment die Luft an.
const klangAufl = (a, b) => !!a && !!b && a.game === b.game && a.phase !== b.phase && a.phase !== "end" &&
  (b.phase === KLANG_AUFL[b.game] || (b.game === "spy" && b.phase === "last"));

// Steht fest, dass danach Schluss ist? Dann gibt es Motiv, treibende Musik (musik.js) und den Hinweis am Fernseher.
// Leopardy: das letzte Feld. Erklären: jemand ist am Ziel, die anderen ziehen nach. Wortbombe: egal, wer explodiert, ein Team gewinnt. Stirnraten hat keine Runden.
function letzteRunde(v){
  if (!v || !v.game || v.probe || v.phase === "einstieg" || v.phase === "probeEnde" || v.phase === "end") return false;
  if (v.game === "leo"){ const b = v.board; return !!b && b.cats.length * b.rows.length - Object.keys(b.used).length === (v.phase === "result" ? 0 : 1); }
  if (v.game === "act") return !!v.finale;
  if (v.game === "wb") return v.phase !== "boom" && v.teams.filter((t, i) => t.members.length && v.teamScores[i] >= v.goal - 1).length > 1;
  const n = v.game === "slf" ? v.rounds : v.total; return n > 1 && v.round + 1 >= n;
}
// ---------- Punkte: zählen am Fernseher hoch, wer die Führung übernimmt, bekommt einen Akzent ----------
const KLANG_ZAEHL = 8, KLANG_SCHRITT = 0.125;   // höchstens 8 Schritte, alle 0,125 s (Sechzehntel zur Musik)
// Punktestand, wie er unten am Fernseher steht: pro Person oder pro Team. Mafia zählt nie (der Erzähler führt, kein Ton verrät etwas).
function klangStand(v){
  if (!v || !v.game || v.game === "mafia" || v.phase === "end") return null;
  if (v.teamScores && !(v.game === "sch" && v.mode === "solo")) return Object.fromEntries(v.teamScores.map((p, i) => [i, p]));
  const s = { ...v.scores }; if (v.game === "slf") for (const id in v.roundPts || {}) s[id] = (s[id] || 0) + v.roundPts[id];
  return s;
}
function klangFuehrer(stand){   // wer führt allein? Bei Gleichstand oder ohne Punkte niemand
  const e = Object.entries(stand || {}).sort((x, y) => y[1] - x[1]);
  return e.length && e[0][1] > 0 && (e.length < 2 || e[0][1] > e[1][1]) ? e[0][0] : null;
}
const klangRunde1 = v => v.game === "act" ? !!v.runde1 : v.game === "wb" ? v.round <= 1 :
  v.game === "leo" ? Object.keys(v.board ? v.board.used : {}).length <= v.teams.filter(t => t.members.length).length : !v.round;
// fuehrer = wer zuletzt allein vorn lag. Ergebnis: null oder { von, bis, einheit, n Schritte, ab Sekunden, vorn = neuer Führender }
function klangPunkte(a, b, fuehrer){
  const von = klangStand(a), bis = klangStand(b);
  if (!von || !bis || a.code !== b.code || a.game !== b.game) return null;
  const neu = a.phase !== b.phase; if (!neu && b.game !== "who" && b.game !== "stn") return null;   // Korrektur von Hand, Erklären (hat eigene Töne): sofort zeigen
  const einheit = b.game === "leo" ? 100 : 1, mehr = Math.max(0, ...Object.keys(bis).map(k => bis[k] - (von[k] || 0)));
  const n = Math.min(KLANG_ZAEHL, Math.ceil(mehr / einheit)), f = klangFuehrer(bis);
  const vorn = f != null && fuehrer != null && f !== fuehrer && !klangRunde1(b) && (n > 0 || (b.game === "act" && b.phase === "result")) ? f : null;
  const sig = vorn != null && !(b.teamScores && !(b.game === "sch" && b.mode === "solo")) ? klangSig(b, vorn) : null;   // nur wenn eine Person vorn liegt
  return n || vorn != null ? { von, bis, einheit, n, vorn, sig, ab: !neu ? 0.6 : b.game === "wb" ? 2 :
    b.game === "slf" ? ZEILE_AB + ((b.cats || []).length - 1) * ZEILE_TAKT + 0.6 : 1.5 } : null;
}
// Stand nach j von n Schritten. Abzüge gelten sofort, gezählt wird nur nach oben.
function klangZwischen(z, id, j){
  const v = z.von[id] || 0, b = z.bis[id] || 0;
  return b <= v || j >= z.n ? b : v + Math.floor((b - v) * j / z.n / z.einheit) * z.einheit;
}

function klangFertig(v){   // wie viele haben schon abgegeben? (steht auch am Fernseher)
  const n = (l, f) => (l || []).filter(f).length;
  if (v.game === "sch" && v.phase === "guess") return n(v.guesses, p => p.submitted);
  if (v.game === "bluff" && v.phase === "write") return n(v.prog, p => p.wrote);
  if (v.game === "bluff" && v.phase === "vote") return n(v.prog, p => p.voted);
  if (v.game === "stn" && v.phase === "write") return n(v.prog, p => p.wrote);
  if (v.game === "leo" && v.phase === "all" && v.cur.stage === "steal") return n(v.cur.ans, x => x.done && x.team !== v.cur.turn0);
  return 0;
}
// ---------- Erkennungston: jede Figur hat ihr Motiv aus drei Tönen (sig1–30, klang/effekte.py) ----------
// Vorlagen 0–29 direkt, eigene Figuren (ab 1000) nach Nummer; ist das Motiv im Raum schon vergeben, das nächste freie.
// Nie bei Spion und Mafia (verrät sonst, wer vorn liegt oder gewinnt), nie für Teams.
const SIG_N = 30, KLANG_SIG = Array.from({ length:SIG_N }, (_, i) => "sig" + (i + 1));
function klangSigs(v){
  const frei = new Set(KLANG_SIG.keys()), m = {};
  for (const p of (v && v.teams || []).flatMap(t => t.members)){
    if (p.av == null || !frei.size) continue;
    let k = (p.av < SIG_N ? p.av : p.av - 1000) % SIG_N; if (k < 0) k += SIG_N;
    while (!frei.has(k)) k = (k + 1) % SIG_N;
    frei.delete(k); m[p.id] = KLANG_SIG[k];
  }
  return m;
}
const klangSig = (v, id) => !v || v.game === "spy" || v.game === "mafia" || id == null ? null : klangSigs(v)[id] || null;
// Unterschied zweier Stände -> Geräusche [[Name, Verzögerung in s, Lautstärke]]. „gag“ = nur selten spielen.
function klangDiff(a, b){
  if (!a || !b || a.code !== b.code) return [];
  if (!b.game && a.game) return [];
  if (!b.game){   // Lobby: wer dazukommt, klingt; jeder Weitere einen Ton höher
    const da = v => v.teams.flatMap(t => t.members).map(p => p.id), alt = new Set(da(a)), n = da(b);
    const neu = n.filter(id => !alt.has(id)), dazu = "dazu" + ((n.length - 1) % 5 + 1);   // einer allein: sein Motiv (4. Feld = Ersatz, falls noch nicht geladen)
    return !neu.length ? [] : neu.length === 1 && klangSig(b, neu[0]) ? [[klangSig(b, neu[0]), 0, 1, dazu]] : [[dazu, 0]];
  }
  if (b.phase !== "end" && (a.game !== b.game || a.phase === "end")) return [["start", 0]];
  if (a.game !== b.game || ["einstieg","probeEnde"].includes(a.phase) || b.phase === "probeEnde") return [];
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
    if (g === "slf") return [["zeit", 0], ...b.cats.map((_, i) => ["zeile" + (i === b.cats.length - 1 ? 5 : i % 4 + 1), ZEILE_AB + i * ZEILE_TAKT])];   // Gong, dann Kategorie für Kategorie
    if (g === "bluff"){
      const n = f => b.opts.filter(f).reduce((s, o) => s + o.voters.length, 0), alle = n(() => true), gut = n(o => o.truth);
      return [[alle && !gut ? "reingefallen" : gut >= 2 && gut * 2 >= alle ? "durchschaut" : "aufloesung", 0]];
    }
    if (g === "spy" && b.phase === "reveal") return [[b.outcome === "caught" || b.outcome === "guessBad" ? "erwischt" : "entkommen", 0]];   // „Entlarvt, letzte Chance“ bleibt offen: aufloesung
    return [["aufloesung", 0]];
  }
  if (neu && g !== "mafia" && letzteRunde(b) && !letzteRunde(a)) return [["finale", 0]];   // einmal einläuten; bei Mafia redet der Erzähler
  if (neu){
    if (g === "leo" && b.phase === "all") return [["feld" + (b.cur.value <= 300 ? 1 : b.cur.value <= 600 ? 2 : 3), 0]];
    if ((g === "act" && a.phase === "run") || (g === "slf" && a.phase === "write") || (g === "spy" && b.phase === "vote")) return [["zeit", 0]];
    if ((g === "bluff" && b.phase === "vote") || (g === "stn" && a.phase === "write")) return [["fertig", 0]];
    if (KLANG_RUNDE[g] === b.phase) return [["runde", 0]];
    return [];
  }
  if (a.round !== b.round) return [];
  if (g === "act" && b.phase === "run" && b.guessed > a.guessed) return [["treffer" + Math.min(5, b.guessed), 0]];
  if (g === "who" && b.phase === "hints"){
    const n = (v, k) => v.prog.filter(p => p[k]).length;
    return n(b, "solved") > n(a, "solved") ? [["richtig", 0]] : b.hint > a.hint ? [["hinweis" + Math.min(4, b.hint), 0]] : a.hint === b.hint && n(b, "locked") > n(a, "locked") ? [["falsch", 0, 0.6]] : [];
  }
  if (g === "wb" && b.phase === "run" && b.passN > a.passN) return [["wbgeb" + ((b.passN - 1) % 4 + 1), 0]];
  if (g === "slf" && b.phase === "review"){   // nur wenn der Host ein Urteil umdreht, nicht bei der KI
    const vor = (ci, id) => ((a.table[ci] || []).find(x => x.id === id) || {}).st, neuSt = st => b.table.some((z, ci) => z.some(x => x.by === "host" && x.st === st && vor(ci, x.id) && vor(ci, x.id) !== st));
    return neuSt("bad") ? [["strich", 0]] : neuSt("ok") ? [["gilt", 0]] : [];
  }
  if (g === "stn" && b.phase === "play" && b.turnN !== a.turnN) return b.lastGuess && b.lastGuess.fresh ? [[b.lastGuess.ok ? "richtig" : "falsch", 0]] : [];
  if (g === "leo" && b.phase === "all" && a.cur && a.cur.stage === "own" && b.cur.stage === "steal") return [["falsch", 0]];
  const n = klangFertig(b); return n <= klangFertig(a) ? [] : g === "sch" && n === b.guesses.length ? [["fertig", 0]] : [["ab" + Math.min(8, n), 0]];
}
// Reaktionen vom Handy: jede neue (Nummer n) einmal, Ton „r-…“. Ob sie erlaubt ist, entscheidet der Server (reactOk).
const KLANG_REAKT = ["klatsch", "lach", "schreck", "tusch"];
const REAKT_EMOJI = { klatsch:"👏", lach:"😂", schreck:"😱", tusch:"🥁" };
function klangReakt(a, b){
  if (!a || !b || a.code !== b.code) return [];
  const alt = Math.max(0, ...(a.reacts || []).map(x => x.n));
  return (b.reacts || []).filter(x => x.n > alt && KLANG_REAKT.includes(x.e)).map(x => ["r-" + x.e, 0, 0.8, x.n]);
}
// Siegerehrung: wann wird welcher Platz sichtbar (Sekunden)? null = keine (alle gleich oder nur einer)
function klangEhrung(ranking, v){
  const r = ranking || []; if (r.length < 2 || r[r.length - 1].rank === 1) return null;
  let t = 0.5; const s = [];
  for (const k of [3, 2]) if (r.some(x => x.rank === k)){ s.push({ rank:k, name:"platz" + k, at:t }); t += 1.3; }
  s.push({ rank:0, name:"wirbel", at:t }, { rank:1, name:"sieg", at:t + 2.25 });   // Wirbel 1,9 s, dann kurz Stille
  const erste = r.filter(x => x.rank === 1), sig = erste.length === 1 ? klangSig(v, erste[0].id) : null;   // ein Sieger allein: sein Motiv über dem Applaus
  if (sig) s.push({ rank:0, name:sig, at:t + 5.25 });
  return s;
}
// „Richtig“ und „Falsch“ gibt es in vier Fassungen: zufällig, aber keine der letzten beiden noch einmal
const KLANG_FASSUNGEN = { richtig:4, falsch:4 }, fassungVor = {};
function klangFassung(name){
  const n = KLANG_FASSUNGEN[name]; if (!n) return name;
  const vor = fassungVor[name] || [], frei = Array.from({ length:n }, (_, i) => i + 1).filter(i => !vor.includes(i)), i = frei[Math.floor(Math.random() * frei.length)];
  fassungVor[name] = [i, ...vor].slice(0, 2); return i > 1 ? name + i : name;
}
if (typeof module !== "undefined") module.exports = { KLANG_REAKT, REAKT_EMOJI, klangReakt, KLANG_EXTRA, letzteRunde, klangFassung, KLANG_FASSUNGEN, klangDiff, klangTick, klangAufl, klangEhrung, klangSigs, klangSig, KLANG_SIG, klangEigene, klangStand, klangFuehrer, klangPunkte, klangZwischen };

/* ---------- Abspielen (nutzt audioCtx, actx, tonZiel, V, render, host aus host.html, musG und musikWeg aus musik.js) ---------- */
const KLANG_NAMEN = ["tick", "tack", "start", "runde", "finale", ...[1, 2, 3, 4, 5].map(i => "dazu" + i), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => "ab" + i), ...[1, 2, 3, 4, 5].map(i => "treffer" + i), "puls1", "puls2", "puls3",
  "fertig", ...["richtig", "falsch"].flatMap(n => [n, n + 2, n + 3, n + 4]), "aufloesung", "volltreffer", "posaune", "zeit", "wirbel", "platz3", "platz2", "sieg", ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => "zaehl" + i), "fuehrung"];
const KLANG_AUSGANG = { spy:["erwischt", "entkommen"], bluff:["reingefallen", "durchschaut"] };   // Auflösung je nach Ausgang
const KLANG_WB = [...[1, 2, 3, 4].flatMap(i => ["wbtick" + i, "wbheiss" + i]), "wbknall"];   // echter Wecker und Explosion, nur bei der Wortbombe geladen
const KLANG_MAF = ["ende-stadt", "ende-mafia", "ende-allein"];   // Schluss je Sieger, spielt mafSchluss in host.html nach dem Erzähler
let klangAn = true, klangBufs = {}, klangVor = null, klangFx = null, gagAt = 0, falschAt = 0, uhrLast = "";
let zeilen = [];     // laufende Töne der Kategorien (Stadt-Land-Fluss); leer = Tabelle steht sofort da
let ehrung = null;   // { ab: Plätze ab hier sichtbar, srcs, timer }
const klangHoerbar = () => klangAn && !!actx && actx.state === "running" && !!klangBufs.aufloesung && !!klangBufs.sieg;
function klangLaden(spiel){   // die eigenen Klänge erst, wenn das Spiel dran ist
  if (!klangAn || !audioCtx()) return;
  [...klangEigene(spiel), ...KLANG_SIG, ...(KLANG_AUSGANG[spiel] || []), ...(KLANG_EXTRA[spiel] || []), ...KLANG_REAKT.map(e => "r-" + e), ...(spiel === "wb" ? KLANG_WB : spiel === "mafia" ? KLANG_MAF : []), ...KLANG_NAMEN].forEach(n => { if (klangBufs[n] !== undefined) return; klangBufs[n] = null;
    fetch("/sfx/" + n + ".mp3").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => actx.decodeAudioData(a))
      .then(b => { klangBufs[n] = b; klangMelden(); }).catch(() => { delete klangBufs[n]; }); });
}
function klang(name, in_ = 0, vol = 1){
  const buf = (V && V.game && klangBufs[name + "-" + V.game]) || klangBufs[klangFassung(name)] || klangBufs[name];
  if (!klangAn || !actx || actx.state !== "running" || !buf) return null;
  const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = buf; g.gain.value = 0.9 * vol;
  s.connect(g).connect(tonZiel("effekte")); s.start(actx.currentTime + 0.01 + in_); return s;
}
function musikLeise(auf, sek, dann, bis){   // schnell runter, nach sek sanft zurück (oder erst auf dann, nach bis ganz zurück)
  if (!musG) return; const p = musG.gain, t = actx.currentTime;
  p.cancelScheduledValues(t); p.setTargetAtTime(auf, t, 0.05);
  if (dann != null && bis > sek){ p.setTargetAtTime(dann, t + sek, 0.3); p.setTargetAtTime(1, t + bis, 0.5); } else p.setTargetAtTime(1, t + sek, 0.5);
}
// Handys zeigen den Endstand erst nach der Siegerehrung, dafür muss der Server wissen, ob der Fernseher Ton macht
function klangMelden(){ const on = klangHoerbar(); if (V && V.game && on !== klangFx){ klangFx = on; host("fx", { on }); } }
function ehrungAus(){ if (!ehrung) return; clearTimeout(ehrung.timer); ehrung.srcs.forEach(s => { try { s && s.stop(); } catch(e){} }); ehrung = null; musikLeise(1, 0); }
function ehrungAn(ranking){
  const plan = klangEhrung(ranking, V); if (!plan){ klang("aufloesung"); musikLeise(0.25, 1.5); return; }
  ehrungAus(); const e = ehrung = { ab:4, srcs:plan.map(p => klang(p.name, p.at)), timer:null }, t0 = performance.now();
  musikLeise(0.12, plan.find(p => p.name === "sieg").at + 5.5);
  const schritte = plan.filter(p => p.rank), weiter = () => {
    const p = schritte.shift(); if (!p || ehrung !== e) return;
    e.timer = setTimeout(() => { if (ehrung !== e) return; e.ab = p.rank; render(); weiter(); }, Math.max(0, p.at * 1000 - (performance.now() - t0)));
  }; weiter();
}
// Punkte hochzählen (auch ohne Ton). Neu gezeichnet werden nur die Zahlen, sortiert wird erst am Schluss.
let zaehlung = null, fuehrer = null;   // zaehlung = { von, bis, …, j: Schritt, glanz, srcs, timer }
function zaehlAus(){ if (!zaehlung) return; clearTimeout(zaehlung.timer); zaehlung.srcs.forEach(s => { try { s && s.stop(); } catch(e){} }); zaehlung = null; }
const punkteZeigt = (id, echt) => zaehlung && id in zaehlung.bis ? klangZwischen(zaehlung, id, zaehlung.j) : echt;
const punkteKlasse = id => !zaehlung ? "p" : zaehlung.glanz && zaehlung.vorn === String(id) ? "p vorn" :
  zaehlung.j && !zaehlung.glanz && zaehlung.bis[id] > (zaehlung.von[id] || 0) ? "p zaehlt" : "p";
function punkteMalen(){ document.querySelectorAll("#scores .p[data-p]").forEach(e => { const id = e.dataset.p; e.textContent = punkteZeigt(id, e.textContent); e.className = punkteKlasse(id); }); }
function zaehlAn(z){
  const e = zaehlung = { ...z, j:0, glanz:false, srcs:[], timer:null }, t0 = performance.now(), ende = z.ab + Math.max(0, z.n - 1) * KLANG_SCHRITT + (z.n ? 0.25 : 0);
  const um = (sek, f) => { e.timer = setTimeout(() => { if (zaehlung === e) f(); }, Math.max(0, sek * 1000 - (performance.now() - t0))); };
  if (klangHoerbar()){
    for (let j = 0; j < z.n; j++) e.srcs.push(klang("zaehl" + (KLANG_ZAEHL - z.n + j + 1), z.ab + j * KLANG_SCHRITT));   // die letzten n Töne: endet immer auf dem Grundton
    if (z.vorn != null) e.srcs.push(e.akzent = (z.sig && klang(z.sig, ende)) || klang("fuehrung", ende));
    musikLeise(0.25, ende + (z.vorn != null ? 1 : 0.2));
  }
  const fertig = () => { zaehlung = null; render(); };
  const schritt = () => {
    if (e.j < z.n) return um(z.ab + e.j * KLANG_SCHRITT, () => { e.j++; punkteMalen(); schritt(); });
    um(ende, () => { if (e.vorn == null) return fertig(); e.glanz = true; punkteMalen(); um(ende + 1.2, fertig); });
  };
  schritt();
}
function zaehlSync(a, b){   // liefert die neue Zählung; gestartet wird sie nach dem Auflösungsklang
  const alt = klangStand(a), neu = klangStand(b);
  if (!neu || !alt || a.game !== b.game || a.code !== b.code){ zaehlAus(); fuehrer = klangFuehrer(neu); return null; }
  const z = klangPunkte(a, b, fuehrer), gleich = Object.keys(neu).every(k => neu[k] === (alt[k] || 0));
  if (z && zaehlung) for (const id in z.von) z.von[id] = punkteZeigt(id, z.von[id]);   // mitten im Zählen kommt mehr dazu: von der gezeigten Zahl weiter
  if (z || a.phase !== b.phase) zaehlAus();
  else if (zaehlung && !gleich){   // ein Urteil wurde umgedreht (KI, Host): dasselbe Zählen endet auf dem neuen Stand
    zaehlung.bis = neu;
    if (zaehlung.vorn != null && klangFuehrer(neu) !== zaehlung.vorn){ zaehlung.vorn = null; const s = zaehlung.akzent; try { s && s.stop(); } catch(e){} }
  }
  if (!(b.game === "act" && b.phase === "run")) fuehrer = klangFuehrer(neu) ?? fuehrer;   // beim Erklären zählt der Stand am Ende des Zugs
  return z;
}
const ehrungZeigt = rank => !ehrung || rank >= ehrung.ab;
// Vor jedem Zeichnen: was hat sich geändert?
function klangSync(){
  const a = klangVor, b = V; if (a === b) return; klangVor = b;
  if (b.game || (actx && actx.state === "running")){ klangLaden(b.game); musikWeg(); klangMelden(); }
  if (ehrung && b.phase !== "end") ehrungAus();
  if (zeilen.length && (b.game !== "slf" || b.phase !== "review")){ zeilen.forEach(s => { try { s.stop(); } catch(e){} }); zeilen = []; }   // Host war schneller
  const z = zaehlSync(a, b);
  if (klangHoerbar()) klangSpielen(a, b, z);
  if (z) zaehlAn(z);
  reaktSpielen(a, b);
}
// Reaktion: kurzer Ton (Musik bleibt), Emoji steigt am Rand auf. Nie mehr als 3 zugleich (Server).
function reaktSpielen(a, b){
  for (const [n, at, vol] of klangReakt(a, b)){
    if (klangHoerbar()) klang(n, at, vol);
    if (typeof document === "undefined") continue;
    let box = document.getElementById("reaktTV"); if (!box){ box = document.createElement("div"); box.id = "reaktTV"; document.body.appendChild(box); }
    const e = document.createElement("span"); e.className = "reakt"; e.textContent = REAKT_EMOJI[n.slice(2)];
    e.style.left = (6 + Math.random() * 10) + "vw"; e.style.setProperty("--dx", (Math.random() * 6 - 3) + "vw");
    box.appendChild(e); setTimeout(() => e.remove(), 2600);
  }
}
function klangSpielen(a, b, z){
  const aufl = typeof istAufl === "function" && istAufl(a, b);   // der erste Ton einer Auflösung steht frei, die Musik kommt danach zurück
  let frei = null, dann = null, bis = 0;
  for (let [n, at, vol, ersatz] of klangDiff(a, b)){
    if (ersatz && !klangBufs[n]) n = ersatz;
    if (n === "start" && b.game === "mafia" && voiceOn && b.phase !== "einstieg") continue;   // spielt der Erzähler selbst vor seinem ersten Satz (narrFxOf)
    if (n === "ENDE"){ ehrungAn(b.ranking); continue; }
    if (n === "gag"){ if ((z && z.vorn != null) || Date.now() - gagAt < 240000 || Math.random() < 0.4) continue; gagAt = Date.now(); n = "posaune"; }   // selten, sonst ist er nicht mehr lustig
    if (n === "falsch"){ if (Date.now() - falschAt < 1200) continue; falschAt = Date.now(); }
    const src = klang(n, at, vol); if (src && /^zeile/.test(n)) zeilen.push(src);
    if (!src || /^ab/.test(n)) continue;
    const leicht = /^(treffer|dazu|sig|wbgeb|hinweis|strich|gilt)/.test(n), auf = leicht ? 0.55 : 0.25, ende = at + (leicht ? 0.5 : n === "start" ? 2.2 : n === "finale" ? 2.4 : 1.4);
    if (aufl && frei == null){ frei = at + 1.2; continue; }
    if (frei != null){ dann = Math.min(dann ?? 1, auf); bis = Math.max(bis, ende); continue; }   // spätere Töne derselben Auflösung (Zeilen, Posaune)
    musikLeise(auf, ende);
  }
  if (frei != null) musikLeise(0, frei, dann, bis);
}
// Neuer Stand vom Server: vor einer Auflösung kurz Stille, dann erst zeigen (auflEmpfang in common.js, das Handy wartet genauso lang)
function klangEmpfang(v, zeigen){ auflEmpfang(V, v, zeigen, () => { if (klangHoerbar()) musikLeise(0, AUFL_STILLE / 1000 + 0.15); }); }
if (typeof document !== "undefined") setInterval(() => {
  if (!V) return; const an = klangHoerbar() && klangUhr(V) && !auflWarte, left = an ? secsLeft(V.endAt) : 0, n = an ? klangTick(V, left) : null;
  if (!n) return; const k = V.endAt + "|" + left; if (k === uhrLast) return; uhrLast = k;
  klang(n, 0, n[0] === "t" ? 0.25 + 0.3 * (1 - left / 10) : 0.9);
}, 100);
