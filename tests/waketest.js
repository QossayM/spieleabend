const ROOT = require("path").resolve(__dirname, __dirname.endsWith("layout") ? "../.." : ".."), S = require("path").join(require("os").tmpdir(), "spieleabend-tests"); require("fs").mkdirSync(S, { recursive:true });
const { spawn } = require("child_process");
const PORT = 9335, B = "http://localhost:3016";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [ROOT + "/server.js"], { env:{ ...process.env, PORT:3016, VOICE_KEY:"testkey" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new","--mute-audio", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-wake", "--no-first-run", "about:blank"], { stdio:"ignore" });
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };
(async () => {
  await sleep(1500);
  const pages = await (await fetch(`http://localhost:${PORT}/json/list`)).json();
  const ws = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => (await cmd("Runtime.evaluate", { expression:e, returnByValue:true })).result.result?.value;
  await cmd("Runtime.enable"); await cmd("Page.enable");
  // Anker-Klicks auf spieleabend-stimme:// mitzählen (statt sie auszuführen)
  await cmd("Page.addScriptToEvaluateOnNewDocument", { source:`window.__wakes = 0; const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ if (this.href.startsWith("spieleabend-stimme:")) window.__wakes++; else c.call(this); };` });
  const click = async () => { for (const type of ["mousePressed", "mouseReleased"]) await cmd("Input.dispatchMouseEvent", { type, x:5, y:5, button:"left", clickCount:1 }); await sleep(200); };
  // 1. ohne App (kein ?stimme=1): Klick weckt nichts
  await cmd("Page.navigate", { url:B + "/host" }); await sleep(2500);
  await click();
  check(await ev("window.__wakes") === 0, "ohne App: Klick weckt nichts");
  // 2. von der App geöffnet: merkt sich das, Adresse wird aufgeräumt
  await cmd("Page.navigate", { url:B + "/host?stimme=1" }); await sleep(2500);
  check(await ev("localStorage.getItem('spieleabend-weck')") === "true", "App-Start wird gemerkt");
  check(await ev("location.search") === "", "?stimme=1 verschwindet aus der Adresse");
  check(await ev("V && V.voice") === false, "Stimme ist nicht verbunden");
  await click();
  check(await ev("window.__wakes") === 1, "erster Klick weckt die Stimme");
  await click(); await click();
  check(await ev("window.__wakes") === 1, "weitere Klicks wecken nicht nochmal (90 s Pause)");
  // 3. Lesezeichen später (ohne ?stimme=1): weckt trotzdem, weil der Browser die App kennt
  await cmd("Page.navigate", { url:B + "/host" }); await sleep(2500);
  await click();
  check(await ev("window.__wakes") === 1, "Lesezeichen ohne ?stimme=1: Klick weckt trotzdem");
  // 4. Stimme verbunden: kein Wecken
  let stop = false;
  (async () => { while (!stop){ const r = await fetch(`${B}/voice/next?key=testkey&v=t&w=w&n=4`).catch(() => null); if (r) await r.text(); } })();
  await sleep(6500);
  check(await ev("!!V.voice") === true, "Host sieht die Stimme");
  await cmd("Page.reload"); await sleep(2500);
  await click();
  check(await ev("window.__wakes") === 0, "Stimme da: Klick weckt nicht");
  check(errors.length === 0, "keine JS-Fehler" + (errors.length ? ": " + errors.join(" | ") : ""));
  stop = true; chrome.kill(); srv.kill(); console.log(`\n${ok}/${ok + bad} bestanden`); process.exit(bad ? 1 : 0);
})();
