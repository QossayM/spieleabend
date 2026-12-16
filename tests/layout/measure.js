// Screenshots der neuen Lobby: Host mit Bots, Mafia-Seite, Handy-Beitritt und Handy-Lobby
const ROOT = require("path").resolve(__dirname, __dirname.endsWith("layout") ? "../.." : ".."), S = require("path").join(require("os").tmpdir(), "spieleabend-tests"); require("fs").mkdirSync(S, { recursive:true });
const { spawn } = require("child_process"), fs = require("fs");
const PORT = 9347, SP = 3027, B = "http://localhost:" + SP, OUT = S + "/audit/";
fs.mkdirSync(OUT, { recursive:true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [ROOT + "/server.js"], { env:{ ...process.env, PORT:SP, VOICE_KEY:"", AI_MOCK:"1" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-measure",
  "--no-first-run", "--mute-audio", "--hide-scrollbars", "about:blank"], { stdio:"ignore" });
let bots = null;
const done = c => { try { chrome.kill(); srv.kill(); bots && bots.kill(); } catch(e){} process.exit(c); };
async function tab(url, w, h, mobile){
  const t = await (await fetch(`http://localhost:${PORT}/json/new?about:blank`, { method:"PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description?.slice(0, 300) || d.params.exceptionDetails.text); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd("Runtime.enable"); await cmd("Page.enable");
  await cmd("Emulation.setDeviceMetricsOverride", { width:w, height:h, deviceScaleFactor:mobile ? 2 : 1, mobile:!!mobile });
  await cmd("Page.navigate", { url }); await sleep(2500);
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const shot = async (name, full) => { const r = await cmd("Page.captureScreenshot", { format:"png", captureBeyondViewport:!!full }); fs.writeFileSync(OUT + name, Buffer.from(r.result.data, "base64")); console.log("Bild:", OUT + name); };
  return { ev, shot, errs };
}
(async () => {
  await sleep(1500);
  const SIZES = [[1920,1080,"tv"],[1366,768,"lap"],[1280,720,"720"]];
  const hs = [];
  for (const [w,h,n] of SIZES) hs.push([await tab(B + "/host", w, h), n]);
  // alle drei Hosts sind eigene Räume: nur der erste bekommt Spieler, die anderen spiegeln den Zustand per Raumcode? -> stattdessen gleiche Seite neu laden mit Host-Token
  const h = hs[0][0];
  const code = await h.ev("V.code"), H = await h.ev("JSON.stringify(H)");
  for (const [x] of hs.slice(1)) { await x.ev(`localStorage.setItem("spieleabend-host", ${JSON.stringify(H)}); location.reload(); 1`); }
  await sleep(2500);
  const M = `(() => { const de = document.documentElement, W = innerWidth, bad = [];
  document.querySelectorAll("body *").forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return;
    if (r.right > W + 1 || r.left < -1) bad.push("x:" + (e.className || e.tagName).toString().slice(0, 30));
    const cs = getComputedStyle(e); if ((cs.overflow === "hidden" || cs.overflowX === "hidden") && cs.textOverflow !== "ellipsis" && e.scrollWidth > e.clientWidth + 2 && !e.querySelector("svg")) bad.push("clip:" + (e.className || e.tagName).toString().slice(0, 30)); });
  return de.scrollHeight + "/" + innerHeight + " scrollY=" + scrollY + (bad.length ? " " + [...new Set(bad)].slice(0, 6).join(",") : ""); })()`;
  const all = async name => { for (const [x, n] of hs){ console.log(name.padEnd(18), n.padEnd(4), await x.ev(M)); } };
  await all("01-lobby-leer");
  const names = ["Maximilian-Alexander","Bot Ali","Bot Bea","Bot Cem","Bot Lena","Bot Murat","Bot Jonas","Bot Elif","Bot Tim"];
  for (let i = 0; i < names.length; i++) await fetch(B + "/api/join", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ room:code, name:names[i] }) });
  const phones = [[390,844,"390"],[360,640,"360"]];
  const ps = [];
  for (const [w,hh,n] of phones){ const p = await tab(B + "/?r=" + code, w, hh, true); ps.push([p, n]); }
  for (const [p, n] of ps) console.log("02 beitritt ph" + n, await p.ev(M));
  let k = 0;
  for (const [p, n] of ps){ await p.ev(`document.getElementById("name").value = "Qossay${k++ ? "-Zwei" : ""}"; document.querySelector("form button.big").click(); 1`); }
  await sleep(1500);
  for (const [p, n] of ps) console.log("03 lobby ph" + n, await p.ev(M));
  await all("04-lobby-voll");
  const games = ["sch","leo","act","slf","bluff","who","spy","mafia","stn"];
  for (const g of games){
    await h.ev(`openGame = "${g}"; render(); 1`);
    for (const [x] of hs.slice(1)) await x.ev(`openGame = "${g}"; render(); 1`);
    await sleep(400); await all("05-seite-" + g);
  }
  for (const [x] of hs) await x.ev(`openGame = null; render(); 1`);
  const shotAll = async name => { await sleep(1800); await all(name); for (const [p, n] of ps) console.log(name.padEnd(18), "ph" + n, await p.ev(M)); };
  const start = async (g, opts) => { await h.ev(`host("start", { game:"${g}", opts:${JSON.stringify(opts || {})} }); 1`); };
  const next = async () => { await h.ev(`host("next"); 1`); };
  const lobby = async () => { await h.ev(`host("lobby"); 1`); await sleep(800); };
  for (const g of ["sch","leo","act","slf","bluff","who","spy","mafia","stn"]){
    await start(g); await shotAll("10-" + g + "-a");
    if (g === "stn"){   // Ausdenken → Fragerunde → Auflösung, mit Bildern
      await h.shot("stn-a-tv.png"); await ps[0][0].shot("stn-a-ph.png");
      await h.ev(`host("reveal"); 1`); await shotAll("10-stn-b"); await h.shot("stn-b-tv.png"); await ps[0][0].shot("stn-b-ph.png", true);
      await h.ev(`host("reveal"); 1`); await shotAll("10-stn-c"); await h.shot("stn-c-tv.png"); await ps[0][0].shot("stn-c-ph.png", true);
    }
    else if (g === "leo"){ await h.ev(`(document.querySelector(".board button:not(:disabled)")||{click(){}}).click(); 1`); await shotAll("10-leo-b"); }
    else if (g !== "mafia"){ await next(); await shotAll("10-" + g + "-b"); await next(); await shotAll("10-" + g + "-c"); }
    await lobby();
  }
  for (const [x, n] of hs) console.log("Fehler Host " + n + ":", x.errs.length ? x.errs : "keine");
  for (const [p, n] of ps) console.log("Fehler Handy " + n + ":", p.errs.length ? p.errs : "keine");
  done(0);
})().catch(e => { console.log("ABBRUCH", e.message); done(2); });
