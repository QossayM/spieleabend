// Bilder, Icons, Hintergründe: dauerhaft gespeichert, nach Änderungen neu, in der Lobby vorgeladen. Eine Zwischenstelle bremst jeden Abruf um 250 ms (wie Render) und zählt.
const { spawn } = require("child_process"), fs = require("fs"), path = require("path"), os = require("os"), http = require("http");
const ROOT = process.env.BILDER_ROOT || path.join(__dirname, ".."), S = path.join(os.tmpdir(), "spieleabend-tests"); fs.mkdirSync(S, { recursive:true });
const PORT = 9356, SP = 3038, ZP = 3039, B = "http://localhost:" + SP, Z = "http://localhost:" + ZP, sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };
const srv = spawn(process.execPath, [path.join(ROOT, "server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const abrufe = [];
const zw = http.createServer((q, a) => { if (/^\/img\//.test(q.url)) abrufe.push(q.url);
  setTimeout(() => { const w = http.request({ port:SP, host:"localhost", path:q.url, method:q.method, headers:q.headers }, r => { a.writeHead(r.statusCode, r.headers); r.pipe(a); }); w.on("error", () => a.destroy()); a.on("close", () => w.destroy()); q.pipe(w); }, /^\/img\//.test(q.url) ? 250 : 0); }).listen(ZP);
fs.rmSync(S + "/chrome-bilder", { recursive:true, force:true });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-bilder", "--no-first-run", "--mute-audio", "about:blank"], { stdio:"ignore" });
const done = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${ok}/${ok + bad} bestanden`); process.exit(bad ? 1 : 0); };
setTimeout(() => { check(false, "ABBRUCH: zu lange"); done(); }, 90000);
const hol = async u => { const r = await fetch(B + u); return { s:r.status, cc:r.headers.get("cache-control") || "", typ:r.headers.get("content-type"), t:await r.text() }; };
async function tab(url, w, h, mobile){
  const t = await (await fetch(`http://localhost:${PORT}/json/new?about:blank`, { method:"PUT" })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description || "?"); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd("Runtime.enable"); await cmd("Page.enable"); await cmd("Emulation.setDeviceMetricsOverride", { width:w, height:h, deviceScaleFactor:1, mobile });
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  await cmd("Network.enable"); await cmd("Network.clearBrowserCache");   // jeder Bildschirm ist ein eigenes Gerät
  await cmd("Page.navigate", { url }); return { ev, errs };
}
const ruhe = async () => { let n = -1; while (n !== abrufe.length){ n = abrufe.length; await sleep(1500); } };
(async () => {
  for (let i = 0; i < 60; i++){ try { await fetch(`http://localhost:${PORT}/json/version`); await fetch(B + "/ping"); break; } catch(e){ await sleep(200); } }
  const seiten = {}; for (const u of ["/host", "/"]) seiten[u] = (await hol(u)).t;
  const teile = [...new Set(Object.values(seiten).flatMap(t => [...t.matchAll(/(?:src|href)="(\/[\w-]+\.(?:css|js)[^"]*)"/g)].map(m => m[1])))];
  const texte = Object.values(seiten); let fest = true;
  for (const u of teile){ const r = await hol(u); texte.push(r.t); if (r.s !== 200 || !/immutable/.test(r.cc)) fest = false; }
  check(teile.length >= 9 && fest, "CSS und Skripte: mit Kennung, dauerhaft gespeichert");
  const bilder = [...new Set(texte.flatMap(t => [...t.matchAll(/\/img\/[\w-]+\.\w+(?:\?v=\w+)?/g)].map(m => m[0])))], schlecht = [];
  for (const u of bilder){ const r = await hol(u); if (r.s !== 200 || !/immutable/.test(r.cc) || !/^image\//.test(r.typ)) schlecht.push(u); }
  check(bilder.length >= 14 && !schlecht.length, "Alle " + bilder.length + " Bilder: vorhanden, mit Kennung, dauerhaft gespeichert " + schlecht.join(" "));
  check(new Set(bilder.map(u => u.split("?")[0])).size === bilder.length, "Jedes Bild hat genau eine Adresse (nichts wird doppelt geladen)");
  const alt = await hol("/img/handy.svg?v=alt"), altCss = await hol("/style.css?v=alt");
  check(alt.s === 200 && !/immutable/.test(alt.cc) && altCss.s === 200 && !/immutable/.test(altCss.cc), "Veraltete Kennung wird nicht dauerhaft gespeichert");
  check((await hol("/host")).cc === "no-store", "Die Seite selbst kommt immer frisch");

  for (const [name, url, w, h, mobil, symbole, bogen] of [
    ["TV", "/host", 1280, 720, false, ["handy.svg", "mafia.svg"], ["fanus", "fanus-raten", "fanus-ergebnis", "fanus-spannung", "sternenbuehne"]],
    ["Handy", "/", 390, 844, true, ["handy.svg", "mafia.svg", "sch-kategorien.svg"], ["fanus", "fanus-reaktionen", "sternenbuehne"]] ]){
    abrufe.length = 0; const t = await tab(Z + url, w, h, mobil); await ruhe();
    const da = abrufe.map(u => u.split("?")[0]);
    check([...symbole, ...bogen].every(b => da.some(u => u.includes("/" + b + (b.includes(".") ? "" : ".")))), name + ": alles schon vor dem Spiel geladen");
    check(new Set(da).size === da.length, name + ": jedes Bild nur einmal geholt " + da.filter((u, i) => da.indexOf(u) !== i).join(" "));
    const n = abrufe.length;
    const ms = await t.ev(`(async () => { const zeiten = []; for (let i = 0; i < 5; i++){ const s = handySymbol("sch"); s.style.cssText = "position:fixed;left:0;top:0;width:80px;height:80px"; document.body.append(s); const t0 = performance.now();
      while (!s.querySelector("use").getBBox().width && performance.now() - t0 < 3000) await new Promise(requestAnimationFrame); zeiten.push(performance.now() - t0); s.remove(); await new Promise(r => setTimeout(r, 300)); } return Math.round(Math.max(...zeiten)); })()`);
    check(ms < 60 && abrufe.length === n, name + ": neu gezeichnetes Symbol sofort da (" + ms + " ms, " + (abrufe.length - n) + " neue Abrufe)");
    check(!t.errs.length, name + ": keine Fehler " + t.errs.join().slice(0, 200));
  }
  done();
})().catch(e => { check(false, "ABBRUCH: " + e.message); done(); });
