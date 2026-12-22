// Leises „Du bist dran“ am Handy, abschaltbar. Oben die Regel (reine Funktion, tests/dran.js), unten Ton und Knopf.
// Nur wenn es ohnehin alle wissen. Nie bei Spion oder Mafia, dort könnte ein Ton jemanden verraten.

// Bin ich (oder ist mein Team) gerade dran? Liefert einen Schlüssel, der sich ändert, sobald es ein neues „dran“ ist, sonst null.
function dranKey(v){
  if (!v || !v.you) return null;
  if (v.game === "leo") return v.phase === "board" && v.turn === v.you.team ? "leo" : null;               // Feld wählen
  if (v.game === "act") return v.phase === "who" && v.turn === v.you.team ? "act" : null;                 // wer erklärt?
  if (v.game === "stn") return v.phase === "play" && v.turn === v.you.id ? "stn" : null;
  if (v.game === "wb") return v.phase === "run" && v.isHolder ? "wb" + v.round + "|" + v.passN : null;    // Bombe in der Hand
  return null;
}
const dranNeu = (a, b) => !!a && !!b && !!dranKey(b) && dranKey(a) !== dranKey(b);                         // a fehlt: Seite neu geladen, still
// Stirnraten: das Handy des Ratenden vibriert (nur Android, iPhone kann es nicht). Der TV spielt die Töne, ein Ton am Handy gäbe ein Echo.
const STN_VIBE = { dran:[60], richtig:[50, 80, 50], falsch:[260] };
function stnVibe(a, b){
  if (!a || !b || a.game !== "stn" || b.game !== "stn" || !b.you) return null;
  const am = a.mine || {}, bm = b.mine || {}, lg = b.lastGuess;
  if (!am.solved && bm.solved) return "richtig";                                                          // selbst erraten oder „Doch richtig“
  if (b.phase === "play" && b.turnN !== a.turnN && lg && lg.fresh && !lg.ok && lg.id === b.you.id) return "falsch";
  if (dranNeu(a, b)) return "dran";
  return null;
}
if (typeof module !== "undefined") module.exports = { dranKey, dranNeu, stnVibe, STN_VIBE };

/* ---------- Ton und Knopf (nutzt store, el aus common.js und render aus player.html) ---------- */
let dranAn = typeof store !== "undefined" && store.get("spieleabend-dran") !== false, dranCtx = null, dranBuf = null, dranLaedt = false;
function dranWach(){   // Browser erlauben Ton erst nach einem Tippen; nach einer Sperre des Handys muss er erneut geweckt werden
  const A = window.AudioContext || window.webkitAudioContext; if (!dranAn || !A) return;
  try {
    if (!dranCtx) dranCtx = new A();
    if (dranCtx.state !== "running") dranCtx.resume().catch(() => {});
  } catch(e){ return; }
  if (dranBuf || dranLaedt) return; dranLaedt = true;
  fetch("/sfx/dran.mp3").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => new Promise((ja, nein) => dranCtx.decodeAudioData(a, ja, nein)))
    .then(b => { dranBuf = b; }).catch(() => {}).finally(() => { dranLaedt = false; });
}
function dranTon(){
  if (!dranAn || !dranBuf || !dranCtx || dranCtx.state !== "running" || document.hidden) return false;
  const s = dranCtx.createBufferSource(), g = dranCtx.createGain(); s.buffer = dranBuf; g.gain.value = 0.8; s.connect(g).connect(dranCtx.destination); s.start(); return true;
}
function dranVibe(muster){
  if (!dranAn || document.hidden || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
  try { return navigator.vibrate(muster); } catch(e){ return false; }
}
function dranSync(a, b){ if (dranNeu(a, b)) dranTon(); const s = stnVibe(a, b); if (s) dranVibe(STN_VIBE[s]); }
function dranKnopf(){
  const b = el("button", "dranknopf" + (dranAn ? "" : " aus")); b.type = "button"; b.setAttribute("aria-pressed", dranAn);
  b.setAttribute("aria-label", "Ton und Vibration, wenn du dran bist"); b.title = dranAn ? "Ton und Vibration: an" : "Ton und Vibration: aus";
  b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20.5h4"/>' + (dranAn ? "" : '<path d="M3 3l18 18"/>') + "</svg>";
  b.onclick = () => { dranAn = !dranAn; store.set("spieleabend-dran", dranAn); if (dranAn){ dranWach(); setTimeout(dranTon, 250); } render(); };
  return b;
}
if (typeof document !== "undefined") for (const e of ["pointerup", "touchend", "click", "keydown"]) document.addEventListener(e, dranWach, { passive:true });
