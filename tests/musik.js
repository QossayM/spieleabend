// Hintergrundmusik: Regeln (musik.js) und echte Host-Seite im stummen Chrome: Lobby -> Nachdenken -> Zeitdruck -> Lobby, Aus-Knopf
const { musikWahl, musikStelle, musikFenster, musikFassung, MUSIK_FASSUNGEN } = require("../public/musik.js");
const { spawn } = require("child_process"), fs = require("fs"), path = require("path"), os = require("os");
const S = path.join(os.tmpdir(), "spieleabend-tests"); fs.mkdirSync(S, { recursive:true });
const PORT = 9348, SP = 3028, B = "http://localhost:" + SP, sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };

const v = (game, phase, x) => ({ game, phase, endAt:1, ...x });
check(musikWahl(null, 0) === "lobby" && musikWahl({ game:null }, 0) === "lobby" && musikWahl(v("sch", "end"), 0) === "lobby" && musikWahl(v("sch", "reveal"), 0) === "lobby", "Lobby, Auflösung und Endstand: muntere Musik");
check(musikWahl(v("sch", "guess", { time:60 }), 40) === "denken" && musikWahl(v("sch", "guess", { time:60 }), 15) === "druck" && musikWahl(v("sch", "guess", { endAt:null }), 0) === "denken", "Schätzen: erst ruhig, zum Schluss Druck, ohne Uhr nur ruhig");
check(musikFenster({ time:20 }) === 7 && musikFenster({ cur:{ secs:30 } }) === 10 && musikFenster({}) === 16, "Kurze Uhren: kurzer Zeitdruck");
check(musikWahl(v("wb", "run", { teams:[] }), 3) === "denken", "Wortbombe: Musik verrät den Knall nicht");
check(["day", "roles", "morning", "verdict"].every(p => musikWahl(v("mafia", p), 3) === "denken") && musikWahl(v("mafia", "over"), 0) === "lobby", "Mafia: tagsüber ruhig, nie Zeitdruck");
check(musikWahl(v("mafia", "night"), 3) === "nacht" && musikWahl(v("mafia", "vote"), 50) === "urteil" && musikWahl(v("mafia", "vote", { endAt:null }), 0) === "denken" && musikStelle("urteil", 45) === 15, "Mafia: Nacht und Abstimmung haben eigene Stücke, die Abstimmung endet mit der Uhr");
const letzte = { round:4, total:5, time:60 };
check(musikWahl(v("sch", "guess", letzte), 40) === "finale" && musikWahl(v("sch", "guess", letzte), 10) === "druck" && musikWahl(v("sch", "reveal", letzte), 0) === "lobby" && musikWahl(v("sch", "guess", { ...letzte, round:3 }), 40) === "denken", "Letzte Runde: treibende Musik, dann Zeitdruck");
check(musikWahl(v("spy", "talk", letzte), 200) === "denken" && musikWahl(v("mafia", "day", letzte), 200) === "denken", "Spion und Mafia bleiben auch zum Schluss ruhig");
check(musikStelle("druck", 16) === 0 && musikStelle("druck", 7) === 9, "Zeitdruck endet genau mit der Uhr");
check(musikStelle("lobby", 0, 20) === 32 && musikStelle("lobby", 0, 63) === 0 && (musikStelle("denken", 59.5, 20) + 59.5) % 2 === 0, "Schleifen gehen beim nächsten Teil weiter, im Takt mit der Uhr");
for (const art of ["lobby", "denken"]){
  const f = MUSIK_FASSUNGEN[art], folge = [musikFassung(art, null, 0.5)]; while (folge.length < 9) folge.push(musikFassung(art, folge[folge.length - 1], 0.5));
  check(folge.every((x, i) => !i || x !== folge[i - 1]) && new Set(folge.slice(0, f.length)).size === f.length, "Fassungen " + art + ": reihum, nie zweimal dieselbe hintereinander");
  check([0, 0.4, 0.999].map(z => musikFassung(art, null, z)).join() === f.join() && f.every(x => fs.existsSync(path.join(__dirname, "../public/sfx/musik-" + x + ".mp3"))), "Fassungen " + art + ": Anfang zufällig, alle Dateien da");
}
check(musikFassung("druck", "druck", 0.9) === "druck" && musikFassung("finale", null, 0.9) === "finale", "Zeitdruck und Finale: nur eine Fassung");

const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-musik",
  "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--window-size=1280,720", "about:blank"], { stdio:"ignore" });
const done = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${ok}/${ok + bad} bestanden`); process.exit(bad ? 1 : 0); };
setTimeout(() => { check(false, "ABBRUCH: zu lange"); done(); }, 130000);
(async () => {
  let pages; for (let i = 0; i < 40 && !pages; i++){ await sleep(250); try { pages = await (await fetch(`http://localhost:${PORT}/json/list`)).json(); } catch(e){} }
  const ws = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description || "?"); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const bis = async (e, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms){ if (await ev(e)) return true; await sleep(50); } return false; };
  const post = async (p, d) => (await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) })).json();
  // Pegel hinter Musik-Regler und Ducking (dB, gemittelt über ~0,7 s; Vergleiche zwischen Stücken über zwei Takte = 4 s, sonst entscheidet die Stelle im Takt)
  const pegel = (mal = 15) => ev(`(async () => { let e = 0, k = 0; const f = new Float32Array(2048); for (let i = 0; i < ${mal}; i++){ await new Promise(r => setTimeout(r, 47)); __a.getFloatTimeDomainData(f); for (const x of f){ e += x * x; k++; } } return 10 * Math.log10(e / k + 1e-12); })()`);
  await cmd("Runtime.enable"); await cmd("Page.enable"); await cmd("Page.navigate", { url:B + "/host" });
  check(await bis(`typeof V !== "undefined" && !!V && !!musJetzt && musJetzt.name === "lobby"`, 12000), "Lobby-Musik startet von selbst");
  check(await ev(`Object.keys(musBufs).join() === musJetzt.datei`), "Lobby lädt nur ihr eigenes Stück");
  await ev(`window.__a = actx.createAnalyser(); musV.connect(__a); 0`); await sleep(1500);
  const lob = await pegel(85); check(lob > -40 && lob < -12, "Lobby-Musik ist hörbar: " + lob.toFixed(1) + " dB");
  const room = await ev(`H.room`); for (const name of ["Ali", "Bea"]) await post("join", { room, name });
  await ev(`host("start", { game:"sch", opts:{ mode:"solo", rounds:2, time:30, cats:[] } })`);
  check(await bis(`V.phase === "guess" && musJetzt.name === "denken"`), "Frage läuft: Nachdenk-Musik"); await sleep(2500);
  const lobby1 = await ev(`Object.keys(musBufs)[0]`), denken1 = await ev(`musJetzt.datei`);
  check(await bis(`!!musBufs.druck`) && await ev(`Object.keys(musBufs).length === 3 && musBufs.finale === undefined`), "Beim Nachdenken kommt nur der Zeitdruck dazu");
  const den = await pegel(85); check(den < lob && den > -48, "Nachdenken ist leiser als die Lobby: " + den.toFixed(1) + " dB");
  // Uhr am Fernseher vorstellen statt 20 s warten
  await ev(`clockOffset += (V.endAt - Date.now() - clockOffset) - 8000; 0`);
  check(await bis(`musJetzt.name === "druck"`, 2000), "Letztes Drittel: Zeitdruck");
  const rest = await ev(`MUSIK.druck.len - (musJetzt.ab + actx.currentTime - musJetzt.t0) - (V.endAt - Date.now() - clockOffset) / 1000`);
  check(Math.abs(rest) < 0.1, "Zeitdruck endet mit der Uhr (" + rest.toFixed(3) + " s daneben)"); await sleep(1500);
  const dru = await pegel(85); check(dru > den, "Zeitdruck ist kräftiger als Nachdenken: " + dru.toFixed(1) + " dB");
  await ev(`host("reveal")`); check(await bis(`V.phase === "reveal" && musJetzt.name === "lobby"`, 4000), "Auflösung: zurück zur munteren Musik");
  const lobby2 = await ev(`musJetzt.datei`); check(lobby2 !== lobby1, "Auflösung: andere Fassung als vorher (" + lobby1 + " -> " + lobby2 + ")");
  await ev(`musikSync(); musikSync(); 0`); check(await ev(`musJetzt.datei`) === lobby2, "Innerhalb der Phase bleibt das Stück");
  // Zweite und letzte Runde an der echten Seite
  await ev(`V.total === 2 || (window.__t = V.total); window.__e = klangEmpfang; klangEmpfang = (v, ...a) => { if (v.game === "sch" && v.phase !== "end") v.total = 2; __e(v, ...a); }; host("next")`);
  check(await bis(`V.phase === "guess" && V.round === 1 && musJetzt.name === "finale"`, 6000), "Letzte Runde: treibende Musik läuft");
  check(await ev(`document.querySelector(".spielname .letzte")?.textContent`) === "Letzte Runde", "Hinweis am Fernseher"); await sleep(4500);
  const fin = await pegel(85); check(fin > den - 3 && fin < dru + 3, "Finale liegt zwischen Nachdenken und Zeitdruck: " + fin.toFixed(1) + " dB");
  await ev(`klangEmpfang = __e; host("reveal")`); await bis(`V.phase === "reveal" && musJetzt.name === "lobby"`, 4000);
  const lobby3 = await ev(`musJetzt.datei`); check(lobby3 !== lobby2 && lobby3 !== lobby1, "Dritte Fassung ist dran: " + lobby3);
  await ev(`setMusic(false)`); await sleep(1500);
  check(await ev(`!musJetzt`) && await pegel() < -70, "Musik aus: still");
  await ev(`setMusic(true)`); check(await bis(`musJetzt && musJetzt.name === "lobby"`), "Musik wieder an");
  check(await ev(`musJetzt.datei`) === lobby3 && await ev(`musJetzt.ab >= 16`), "Aus und wieder an: dasselbe Stück geht beim nächsten Teil weiter");
  // Alle Fassungen durchspielen: jede lädt, ist lang genug, und keine kommt zweimal hintereinander
  const reihe = await ev(`(async () => { const e = klangEmpfang, v = V, r = []; klangEmpfang = () => {}; for (let i = 0; i < 8; i++){ V = { ...v, phase:i % 2 ? "reveal" : "guess", round:0, total:9, endAt:null }; musikSync(); const art = i % 2 ? "lobby" : "denken"; for (let k = 0; k < 160 && !(musJetzt && musJetzt.name === art); k++) await new Promise(f => setTimeout(f, 50)); r.push(musJetzt.datei); } V = v; klangEmpfang = e; return r; })()`);
  check(new Set(reihe).size === 6 && reihe.every((x, i) => i < 2 || x !== reihe[i - 2]) && reihe[0] !== denken1, "Alle sechs Fassungen kommen dran, keine zweimal nacheinander: " + reihe.join(" "));
  check(await ev(`${JSON.stringify(["lobby", "lobby2", "lobby3", "denken", "denken2", "denken3"])}.every(n => musBufs[n].duration > MUSIK_VOR + 64)`) && await ev(`musBufs.druck.duration > MUSIK_VOR + 16`), "Alle Fassungen sind lang genug für die Schleife");
  // Mafia: Nacht, Abstimmung, Erzähler im Vordergrund, Schluss je Sieger. Die Phasen spielt der Test der Seite vor (Server bleibt außen vor).
  check(await ev(`musBufs.nacht === undefined && musBufs.urteil === undefined`), "Mafia-Stücke werden erst bei Mafia geladen");
  await ev(`klangEmpfang = () => {}; voiceOn = false; window.__v = V; window.__maf = x => { V = { ...__v, game:"mafia", endAt:null, ...x }; klangLaden("mafia"); musikVol(0.22); musikSync(); }; __maf({ phase:"night" })`);
  check(await bis(`musJetzt && musJetzt.name === "nacht" && !!musBufs.urteil && !!klangBufs["ende-stadt"] && !!klangBufs["ende-mafia"] && !!klangBufs["ende-allein"]`, 12000), "Nacht: eigene Musik, Abstimmung und Schlussklänge geladen"); await sleep(2500);
  const nachtP = await pegel(); check(nachtP > -52 && nachtP < -28, "Nacht ist leise, aber da: " + nachtP.toFixed(1) + " dB");
  await ev(`voiceOn = true; window.__sagen = sagen; sagen = () => new Promise(r => window.__fertig = r); window.__p = say("Augen zu."); 0`); await sleep(1500);
  const redeP = await pegel(); check(redeP < nachtP - 4 && redeP < -20 - 14, "Erzähler spricht: Musik tritt zurück auf " + redeP.toFixed(1) + " dB");
  await ev(`__fertig(true); __p.then(() => { voiceOn = false; }); 0`); check(await bis(`!musRede`), "Danach kommt die Musik zurück");
  await ev(`__maf({ phase:"vote", endAt:Date.now() + clockOffset + 40000 })`);
  check(await bis(`musJetzt.name === "urteil"`) && Math.abs(await ev(`60 - (musJetzt.ab + actx.currentTime - musJetzt.t0) - (V.endAt - Date.now() - clockOffset) / 1000`)) < 0.1, "Abstimmung endet mit der Uhr");
  const ende = await ev(`(() => { const k = klang, l = []; klang = n => { l.push(n); return null; }; for (const w of ["town", "mafia", "jester", "exe", "killer", "lovers", null]){ V = { ...V, phase:"over", winner:w }; mafSchluss(); } V = { ...V, phase:"day", winner:"town" }; mafSchluss(); klang = k; return l.join(); })()`);
  check(ende === "ende-stadt,ende-mafia,ende-allein,ende-allein,ende-allein,ende-allein", "Schluss passt zum Sieger, ohne Sieger still");
  check(!errs.length, "Keine Fehler auf der Seite " + errs.join(" | ").slice(0, 300)); done();
})().catch(e => { check(false, "ABBRUCH " + e.message); done(); });
