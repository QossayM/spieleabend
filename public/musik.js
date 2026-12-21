// Hintergrundmusik am Fernseher: Lobby, Nachdenken, Zeitdruck. Oben die Regeln (reine Funktionen, tests/musik.js), unten das Abspielen.
// Die Stücke baut klang/musik.py: 120 Schläge pro Minute, 1 Takt = 2 s, Teile zu 16 s.
const MUSIK_VOR = 0.1, MUSIK = { lobby:{ len:64 }, denken:{ len:64 }, druck:{ len:16, einmal:true } };   // VOR = Vorlauf in der Datei
// Hier wird überlegt, geschrieben oder geredet. Alles andere (Lobby, Auflösung, Pausen, Endstand) bekommt die muntere Musik.
const MUSIK_DENKEN = { sch:["guess"], leo:["all"], act:["run"], slf:["write"], bluff:["write", "vote"], who:["hints"], spy:["talk", "vote", "last"], stn:["write", "play"], wb:["ready", "run"] };
// So lange vor Schluss setzt der Zeitdruck ein: letztes Drittel, höchstens 16 s
const musikFenster = v => Math.max(5, Math.min(MUSIK.druck.len, Math.round((v.time || v.tempo || (v.cur && v.cur.secs) || 60) / 3)));
// Welches Stück passt? left = Sekunden bis zum Ende der Uhr. Mafia und Wortbombe bekommen nie Zeitdruck (Erzähler; die Bombe verrät nichts).
function musikWahl(v, left){
  if (!v || !v.game || v.phase === "end") return "lobby";
  if (v.game === "mafia") return v.phase === "over" ? "lobby" : "denken";
  if (!(MUSIK_DENKEN[v.game] || []).includes(v.phase)) return "lobby";
  return v.endAt && v.game !== "wb" && left > 0 && left <= musikFenster(v) ? "druck" : "denken";
}
// Wo im Stück einsteigen? Zeitdruck endet genau mit der Uhr. Die Schleifen gehen beim nächsten Teil weiter (nicht immer von vorn)
// und liegen, wenn eine Uhr läuft, so im Takt, dass deren Ende auf eine Eins fällt.
function musikStelle(name, left, zuletzt){
  const s = MUSIK[name]; if (s.einmal) return Math.max(0, s.len - left);
  const teil = zuletzt == null ? 0 : Math.ceil(zuletzt / 16) * 16, takt = left > 0 ? (2 - left % 2) % 2 : 0;
  return (teil + takt) % s.len;
}
if (typeof module !== "undefined") module.exports = { musikWahl, musikStelle, musikFenster };

/* ---------- Abspielen (nutzt audioCtx, actx, tonZiel, laut, musicOn, V, clockOffset aus host.html) ---------- */
let musG = null, musV = null, musJetzt = null, musikGrund = 0.35;   // musG = leiser für Effekte, musV = Grundlautstärke, musJetzt = { name, key, src, g, t0, ab }
const musBufs = {}, musZuletzt = {};
const musikPegel = () => musikGrund * laut.musik * 1.3;             // 1,3: so laut wie die frühere Musik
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
  if (!MUSIK[m.name].einmal) musZuletzt[m.name] = (m.ab + t - m.t0) % MUSIK[m.name].len;
  m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, sek / 3); m.src.stop(t + sek * 2);
}
function musikSync(){
  if (!musicOn) return;
  if (!actx) audioCtx();                                            // ohne Klick bleibt der Ton gesperrt, dann startet der erste Klick (unten)
  if (!actx || actx.state !== "running") return;
  musikWeg();
  const left = V && V.endAt ? (V.endAt - Date.now() - clockOffset) / 1000 : 0, name = musikWahl(V, left), key = name === "druck" ? name + V.endAt : name;
  musikLaden(name); if (musBufs[name]) for (const n in MUSIK) musikLaden(n);   // erst das, was gebraucht wird, dann der Rest
  if ((musJetzt && musJetzt.key === key) || !musBufs[name]) return;            // noch nicht geladen: das alte Stück läuft weiter
  const sek = name === "druck" ? 1.5 : musJetzt && musJetzt.name === "druck" ? 0.5 : 1.2;
  musikWegblenden(sek);
  const s = actx.createBufferSource(), g = actx.createGain(), t = actx.currentTime, ab = musikStelle(name, left, musZuletzt[name]);
  s.buffer = musBufs[name]; if (!MUSIK[name].einmal){ s.loop = true; s.loopStart = MUSIK_VOR; s.loopEnd = MUSIK_VOR + MUSIK[name].len; }
  g.gain.value = 0; g.gain.setTargetAtTime(1, t, sek / 3); s.connect(g).connect(musG); s.start(t, MUSIK_VOR + ab);
  musJetzt = { name, key, src:s, g, t0:t, ab };
}
if (typeof document !== "undefined"){
  setInterval(musikSync, 100);
  for (const e of ["pointerdown", "keydown"]) document.addEventListener(e, () => { if (musicOn && (!actx || actx.state !== "running")) audioCtx(); });
}
