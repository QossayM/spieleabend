// Hintergrundmusik am Fernseher: Lobby, Nachdenken, mitwachsende Musik bei laufender Uhr. Oben die Regeln (reine Funktionen, tests/musik.js), unten das Abspielen.
// Die Stücke baut klang/musik.py: 120 Schläge pro Minute, 1 Takt = 2 s, Teile zu 16 s.
const MUSIK_VOR = 0.1, MUSIK = { lobby:{ len:64 }, denken:{ len:64 }, finale:{ len:64 }, wachsen:{ len:16, spuren:true }, nacht:{ len:64 }, urteil:{ len:60, einmal:true } };   // VOR = Vorlauf in der Datei
// Hier wird überlegt, geschrieben oder geredet. Alles andere (Lobby, Auflösung, Pausen, Endstand) bekommt die muntere Musik.
const MUSIK_DENKEN = { sch:["guess"], leo:["all"], act:["run"], slf:["write"], bluff:["write", "vote"], who:["hints"], spy:["talk", "vote", "last"], stn:["write", "play"], wb:["ready", "run"] };
// Läuft eine Uhr, wächst die Musik: vier Spuren im gleichen Takt (musik-w-*.mp3), die nach Restzeit dazukommen.
const MUSIK_SPUREN = ["w-grund", "w-trommel", "w-bass", "w-hektik"];
// Wie viele Spuren klingen? Schlagzeug ab zwei Dritteln Restzeit, Bass ab einem Drittel, Hektik im letzten Viertel (höchstens 16 s, mindestens 5 s).
// In der letzten Runde liegt von Anfang an eine Spur mehr.
function musikSpuren(v, left){
  const dauer = v.time || v.tempo || (v.cur && v.cur.secs) || 60, hektik = Math.max(5, Math.min(16, dauer / 4));
  const n = left <= hektik ? 4 : left <= dauer / 3 ? 3 : left <= dauer * 2 / 3 ? 2 : 1;
  return Math.min(4, n + (v.game !== "spy" && letzteRunde(v) ? 1 : 0));
}
// Welches Stück passt? left = Sekunden bis zum Ende der Uhr. Mafia hat eigene Stücke für Nacht und Abstimmung (erst wenn die Uhr läuft, also nach der Ansage), die Wortbombe nie Zeitdruck (verriete den Knall).
// stand = wie weit der Mafia-Erzähler ist (mafTonStand in host.html): 0 = noch vor „Augen auf“ bzw. dem Urteil, 1 = Morgengruß läuft, 3 = Sieger genannt.
// Die Musik wechselt erst mit seinen Worten: bis zum Gruß bleibt es Nacht, die muntere Schlussmusik wartet auf den Sieger.
function musikWahl(v, left, stand = 3){
  if (!v || !v.game || ["end","einstieg","probeEnde"].includes(v.phase)) return "lobby";
  if (v.game === "mafia" && !stand && (v.phase === "morning" || (v.phase === "over" && v.ann === "news"))) return "nacht";
  if (v.game === "mafia") return v.phase === "over" ? stand < 3 ? "denken" : "lobby" : v.phase === "night" ? "nacht" : v.phase === "vote" && left > 0 ? "urteil" : "denken";
  if (!(MUSIK_DENKEN[v.game] || []).includes(v.phase)) return "lobby";
  return v.endAt && v.game !== "wb" && left > 0 ? "wachsen" : v.game !== "spy" && letzteRunde(v) ? "finale" : "denken";   // Spion: minutenlanges Reden, da bleibt es ruhig
}
// Lobby und Nachdenken gibt es in mehreren Fassungen (gleich lang, gleiche Teile). Sie wechseln reihum, also nie zweimal dieselbe
// hintereinander, und nur wenn eine neue Phase andere Musik verlangt. zufall (0 bis 1) bestimmt, womit der Abend beginnt.
const MUSIK_FASSUNGEN = { lobby:["lobby", "lobby2", "lobby3"], denken:["denken", "denken2", "denken3"] };
function musikFassung(name, zuletzt, zufall){
  const f = MUSIK_FASSUNGEN[name]; if (!f) return name;
  return f[zuletzt == null ? Math.floor(zufall * f.length) : (f.indexOf(zuletzt) + 1) % f.length];
}
// Wo im Stück einsteigen? Die Abstimmung endet genau mit der Uhr, die wachsenden Spuren mit dem Ende ihrer Schleife (der Gong löst das G auf). Die Schleifen gehen beim nächsten Teil weiter (nicht immer von vorn)
// und liegen, wenn eine Uhr läuft, so im Takt, dass deren Ende auf eine Eins fällt.
function musikStelle(name, left, zuletzt){
  const s = MUSIK[name]; if (s.einmal) return Math.max(0, s.len - left);
  if (s.spuren) return ((s.len - left % s.len) % s.len + s.len) % s.len;
  const teil = zuletzt == null ? 0 : Math.ceil(zuletzt / 16) * 16, takt = left > 0 ? (2 - left % 2) % 2 : 0;
  return (teil + takt) % s.len;
}
if (typeof module !== "undefined") globalThis.letzteRunde = require("./klang.js").letzteRunde;   // im Browser ist klang.js schon geladen
if (typeof module !== "undefined") module.exports = { musikWahl, musikStelle, musikSpuren, musikFassung, MUSIK_FASSUNGEN, MUSIK_SPUREN };

/* ---------- Abspielen (nutzt audioCtx, actx, tonZiel, laut, musicOn, V, clockOffset aus host.html) ---------- */
let musG = null, musV = null, musJetzt = null, musikGrund = 0.35;   // musG = leiser für Effekte, musV = Grundlautstärke, musJetzt = { name, datei, key, src, g, t0, ab }; name = Art (lobby, denken …), datei = gespielte Fassung
const musBufs = {}, musZuletzt = {}, musDran = {};                   // nach Datei: Töne, letzte Stelle; musDran: Art -> Fassung, die dran ist
let musArt = null;
let musRede = false;                                                // spricht der Erzähler, geht die Musik auf weniger als die Hälfte (-8 dB)
const musikPegel = () => musikGrund * laut.musik * 1.3 * (musRede ? 0.4 : 1);   // 1,3: so laut wie die frühere Musik
function musikRede(an){ if (musRede === an) return; musRede = an; if (musV) musV.gain.setTargetAtTime(musikPegel(), actx.currentTime, an ? 0.12 : 0.6); }
function musikVol(v){ musikGrund = v; if (musV) musV.gain.setTargetAtTime(musikPegel(), actx.currentTime, 0.12); }
function musikWeg(){
  if (musG || !actx || actx.state !== "running") return;
  musG = actx.createGain(); musV = actx.createGain(); musV.gain.value = musikPegel(); musG.connect(musV).connect(tonZiel("musik"));
  actx.addEventListener("statechange", () => { if (actx.state !== "running") actx.resume().catch(() => {}); });   // sonst bliebe die Musik stehen
}
function musikLaden(name){
  if (musBufs[name] !== undefined) return; musBufs[name] = null;
  fetch("/sfx/musik-" + name + ".mp3").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => actx.decodeAudioData(a))
    .then(b => { musBufs[name] = b; musikSync(); }).catch(() => setTimeout(() => { delete musBufs[name]; }, 5000));   // später noch mal versuchen
}
function musikWegblenden(sek){
  const m = musJetzt; if (!m) return; musJetzt = null; const t = actx.currentTime;
  if (!MUSIK[m.name].einmal && !MUSIK[m.name].spuren) musZuletzt[m.datei] = (m.ab + t - m.t0) % MUSIK[m.name].len;
  m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, sek / 3); for (const s of m.alle) s.stop(t + sek * 2);
}
function musikSync(){
  if (!musicOn) return;
  if (!actx) audioCtx();                                            // ohne Klick bleibt der Ton gesperrt, dann startet der erste Klick (unten)
  if (!actx || actx.state !== "running") return;
  musikWeg();
  const left = V && V.endAt ? (V.endAt - Date.now() - clockOffset) / 1000 : 0, name = musikWahl(V, left, typeof mafTonStand === "function" ? mafTonStand() : 3), key = MUSIK[name].einmal || MUSIK[name].spuren ? name + V.endAt : name;
  if (name !== musArt){ musArt = name; musDran[name] = musikFassung(name, musDran[name], Math.random()); }   // Musik aus und wieder an: dieselbe Fassung
  const datei = musDran[name], spuren = MUSIK[name].spuren, dateien = spuren ? MUSIK_SPUREN : [datei];
  dateien.forEach(musikLaden);                                      // nur, was dran ist (je 1 MB); danach das, was gleich pünktlich einsetzen muss
  if (dateien.every(d => musBufs[d])) for (const n of V && V.game === "mafia" ? ["nacht", "urteil"] : name === "denken" || name === "finale" ? MUSIK_SPUREN : []) musikLaden(n);
  if (musJetzt && musJetzt.key === key){ if (spuren) musikSpurenSetzen(musJetzt, musikSpuren(V, left)); return; }
  if (!dateien.every(d => musBufs[d])) return;                      // noch nicht geladen: das alte Stück läuft weiter
  const sek = spuren ? 1.5 : musJetzt && musJetzt.name === "wachsen" ? 0.5 : 1.2;
  musikWegblenden(sek);
  const g = actx.createGain(), t = actx.currentTime, ab = musikStelle(name, left, musZuletzt[datei]), alle = [], sg = [];   // gleiches t: alle Spuren starten im selben Augenblick
  for (const d of dateien){
    const s = actx.createBufferSource(), h = actx.createGain(); s.buffer = musBufs[d]; alle.push(s); sg.push(h);
    if (!MUSIK[name].einmal){ s.loop = true; s.loopStart = MUSIK_VOR; s.loopEnd = MUSIK_VOR + MUSIK[name].len; }
    h.gain.value = spuren ? 0 : 1; s.connect(h).connect(g); s.start(t, MUSIK_VOR + ab);
  }
  g.gain.value = 0; g.gain.setTargetAtTime(1, t, sek / 3); g.connect(musG);
  musJetzt = { name, datei:spuren ? name : datei, key, src:alle[0], alle, sg, n:0, g, t0:t, ab };
  if (spuren){ musJetzt.n = -1; musikSpurenSetzen(musJetzt, musikSpuren(V, left), true); }
}
// Spuren ein- und ausblenden (je etwa 1 s), nur wenn sich die Zahl ändert
function musikSpurenSetzen(m, n, sofort){
  if (m.n === n) return; m.n = n; const t = actx.currentTime;
  m.sg.forEach((h, i) => { h.gain.cancelScheduledValues(t); if (sofort) h.gain.value = i < n ? 1 : 0; else h.gain.setTargetAtTime(i < n ? 1 : 0, t, 0.33); });
}
if (typeof document !== "undefined"){
  setInterval(musikSync, 100);
  for (const e of ["pointerdown", "keydown"]) document.addEventListener(e, () => { if (musicOn && (!actx || actx.state !== "running")) audioCtx(); });
}
