// Hintergrundmusik: Regeln (musik.js) und echte Host-Seite im stummen Chrome: Lobby -> Nachdenken -> Zeitdruck -> Lobby, Aus-Knopf
const { musikWahl, musikStelle, musikFenster } = require("../public/musik.js");
const { spawn } = require("child_process"), fs = require("fs"), path = require("path"), os = require("os");
const S = path.join(os.tmpdir(), "spieleabend-tests"); fs.mkdirSync(S, { recursive:true });
const PORT = 9348, SP = 3028, B = "http://localhost:" + SP, sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };

const v = (game, phase, x) => ({ game, phase, endAt:1, ...x });
check(musikWahl(null, 0) === "lobby" && musikWahl({ game:null }, 0) === "lobby" && musikWahl(v("sch", "end"), 0) === "lobby" && musikWahl(v("sch", "reveal"), 0) === "lobby", "Lobby, Auflösung und Endstand: muntere Musik");
check(musikWahl(v("sch", "guess", { time:60 }), 40) === "denken" && musikWahl(v("sch", "guess", { time:60 }), 15) === "druck" && musikWahl(v("sch", "guess", { endAt:null }), 0) === "denken", "Schätzen: erst ruhig, zum Schluss Druck, ohne Uhr nur ruhig");
check(musikFenster({ time:20 }) === 7 && musikFenster({ cur:{ secs:30 } }) === 10 && musikFenster({}) === 16, "Kurze Uhren: kurzer Zeitdruck");
check(musikWahl(v("wb", "run"), 3) === "denken", "Wortbombe: Musik verrät den Knall nicht");
check(["night", "vote", "day"].every(p => musikWahl(v("mafia", p), 3) === "denken") && musikWahl(v("mafia", "over"), 0) === "lobby", "Mafia: ruhig, nie Zeitdruck");
check(musikStelle("druck", 16) === 0 && musikStelle("druck", 7) === 9, "Zeitdruck endet genau mit der Uhr");
check(musikStelle("lobby", 0, 20) === 32 && musikStelle("lobby", 0, 63) === 0 && (musikStelle("denken", 59.5, 20) + 59.5) % 2 === 0, "Schleifen gehen beim nächsten Teil weiter, im Takt mit der Uhr");

const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-musik",
  "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--window-size=1280,720", "about:blank"], { stdio:"ignore" });
const done = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${ok}/${ok + bad} bestanden`); process.exit(bad ? 1 : 0); };
setTimeout(() => { check(false, "ABBRUCH: zu lange"); done(); }, 90000);
(async () => {
  let pages; for (let i = 0; i < 40 && !pages; i++){ await sleep(250); try { pages = await (await fetch(`http://localhost:${PORT}/json/list`)).json(); } catch(e){} }
  const ws = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description || "?"); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const bis = async (e, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms){ if (await ev(e)) return true; await sleep(50); } return false; };
  const post = async (p, d) => (await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) })).json();
  // Pegel hinter Musik-Regler und Ducking (dB, gemittelt über ~0,7 s)
  const pegel = () => ev(`(async () => { let e = 0, k = 0; const f = new Float32Array(2048); for (let i = 0; i < 15; i++){ await new Promise(r => setTimeout(r, 47)); __a.getFloatTimeDomainData(f); for (const x of f){ e += x * x; k++; } } return 10 * Math.log10(e / k + 1e-12); })()`);
  await cmd("Runtime.enable"); await cmd("Page.enable"); await cmd("Page.navigate", { url:B + "/host" });
  check(await bis(`typeof V !== "undefined" && !!V && !!musJetzt && musJetzt.name === "lobby"`, 12000), "Lobby-Musik startet von selbst");
  check(await bis(`["lobby", "denken", "druck"].every(n => musBufs[n] && musBufs[n].duration > MUSIK_VOR + MUSIK[n].len)`), "Alle drei Stücke geladen und lang genug");
  await ev(`window.__a = actx.createAnalyser(); musV.connect(__a); 0`); await sleep(1500);
  const lob = await pegel(); check(lob > -40 && lob < -12, "Lobby-Musik ist hörbar: " + lob.toFixed(1) + " dB");
  const room = await ev(`H.room`); for (const name of ["Ali", "Bea"]) await post("join", { room, name });
  await ev(`host("start", { game:"sch", opts:{ mode:"solo", rounds:2, time:30, cats:[] } })`);
  check(await bis(`V.phase === "guess" && musJetzt.name === "denken"`), "Frage läuft: Nachdenk-Musik"); await sleep(2500);
  const den = await pegel(); check(den < lob && den > -48, "Nachdenken ist leiser als die Lobby: " + den.toFixed(1) + " dB");
  // Uhr am Fernseher vorstellen statt 20 s warten
  await ev(`clockOffset += (V.endAt - Date.now() - clockOffset) - 8000; 0`);
  check(await bis(`musJetzt.name === "druck"`, 2000), "Letztes Drittel: Zeitdruck");
  const rest = await ev(`MUSIK.druck.len - (musJetzt.ab + actx.currentTime - musJetzt.t0) - (V.endAt - Date.now() - clockOffset) / 1000`);
  check(Math.abs(rest) < 0.1, "Zeitdruck endet mit der Uhr (" + rest.toFixed(3) + " s daneben)"); await sleep(1500);
  const dru = await pegel(); check(dru > den, "Zeitdruck ist kräftiger als Nachdenken: " + dru.toFixed(1) + " dB");
  await ev(`host("reveal")`); check(await bis(`V.phase === "reveal" && musJetzt.name === "lobby"`, 4000), "Auflösung: zurück zur munteren Musik");
  check(await ev(`musJetzt.ab >= 16`), "Lobby-Musik geht weiter statt von vorn anzufangen");
  await ev(`setMusic(false)`); await sleep(1500);
  check(await ev(`!musJetzt`) && await pegel() < -70, "Musik aus: still");
  await ev(`setMusic(true)`); check(await bis(`musJetzt && musJetzt.name === "lobby"`), "Musik wieder an");
  check(!errs.length, "Keine Fehler auf der Seite " + errs.join(" | ").slice(0, 300)); done();
})().catch(e => { check(false, "ABBRUCH " + e.message); done(); });
