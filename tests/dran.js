// „Du bist dran“ am Handy: Regel (dran.js) und echte Handy-Seite im stummen Chrome. Nie bei Spion oder Mafia, abschaltbar.
const { dranKey, dranNeu, stnVibe } = require("../public/dran.js");
const { spawn } = require("child_process"), fs = require("fs"), path = require("path"), os = require("os");
const S = path.join(os.tmpdir(), "spieleabend-tests"); fs.mkdirSync(S, { recursive:true });
const PORT = 9349, SP = 3029, B = "http://localhost:" + SP, sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };
const v = (game, phase, x) => ({ game, phase, round:0, you:{ id:"a", team:0 }, ...x });
check(dranNeu(v("leo", "result", { turn:0 }), v("leo", "board", { turn:0 })) && !dranNeu(v("leo", "result", { turn:1 }), v("leo", "board", { turn:1 })), "Leopardy: nur das Team, das wählt");
check(dranNeu(v("act", "result", { turn:0 }), v("act", "who", { turn:0 })) && !dranNeu(v("act", "who", { turn:0 }), v("act", "choose", { turn:0, isExplainer:true })), "Erklären: das Team, das jemanden stellt");
check(dranNeu(v("stn", "play", { turn:"b" }), v("stn", "play", { turn:"a" })) && !dranNeu(v("stn", "play", { turn:"a", turnN:1 }), v("stn", "play", { turn:"a", turnN:2 })), "Stirnraten: einmal, wenn der Zug kommt");
check(dranNeu(v("wb", "run", { passN:1 }), v("wb", "run", { passN:2, isHolder:true })) && !dranNeu(v("wb", "run", { passN:2, isHolder:true }), v("wb", "run", { passN:2, isHolder:true })) && !dranNeu(v("wb", "run", { passN:1, isHolder:true }), v("wb", "run", { passN:2 })), "Wortbombe: wer sie bekommt");
const alles = { turn:0, isHolder:true, isExplainer:true, starter:"a", mine:{ spy:true }, step:"mafia" };
check(["spy", "mafia"].every(g => ["roles", "talk", "vote", "last", "night", "day", "play", "run", "board", "who"].every(p => dranKey(v(g, p, alles)) === null && dranKey(v(g, p, { ...alles, turn:"a" })) === null)), "Spion und Mafia: nie");
const sv = (x, y) => stnVibe(v("stn", "play", x), v("stn", "play", y)), lg = (id, ok) => ({ id, ok, fresh:true, text:"X" });
check(sv({ turn:"a", turnN:3, mine:{} }, { turn:"b", turnN:4, mine:{ solved:{ rank:1 } }, lastGuess:lg("a", true) }) === "richtig", "Stirnraten-Vibration: selbst erraten");
check(sv({ turn:"b", turnN:4, mine:{}, lastGuess:lg("a", false) }, { turn:"b", turnN:4, mine:{ solved:{ rank:1 } }, lastGuess:lg("a", true) }) === "richtig"
  && stnVibe(v("stn", "play", { turn:"b", turnN:4, mine:{} }), v("stn", "reveal", { turnN:4, mine:{ solved:{ rank:2 } } })) === "richtig", "Stirnraten-Vibration: „Doch richtig“ der anderen, auch wenn danach aufgelöst wird");
check(sv({ turn:"a", turnN:3, mine:{} }, { turn:"b", turnN:4, mine:{}, lastGuess:lg("a", false) }) === "falsch" && sv({ turn:"b", turnN:3, mine:{} }, { turn:"c", turnN:4, mine:{}, lastGuess:lg("b", false) }) === null
  && sv({ turn:"b", turnN:3, mine:{} }, { turn:"c", turnN:4, mine:{}, lastGuess:lg("b", true) }) === null, "Stirnraten-Vibration: falsch nur beim eigenen Tipp, fremde Tipps still");
check(sv({ turn:"b", turnN:3, mine:{} }, { turn:"a", turnN:4, mine:{} }) === "dran" && sv({ turn:"b", turnN:3, mine:{} }, { turn:"c", turnN:4, mine:{} }) === null, "Stirnraten-Vibration: kurz, wenn der eigene Zug kommt");
check(stnVibe(null, v("stn", "play", { turn:"a", mine:{ solved:{} } })) === null && stnVibe(v("leo", "board", { turn:0 }), v("leo", "board", { turn:0, turnN:1 })) === null
  && stnVibe(v("wb", "run", {}), v("stn", "play", { turn:"a", mine:{ solved:{} } })) === null, "Stirnraten-Vibration: neu geladen, Spielwechsel und andere Spiele still");
check(!dranNeu(null, v("leo", "board", { turn:0 })) && dranKey({ game:"leo", phase:"board", turn:0 }) === null, "Neu geladen oder nicht dabei: still");

const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-dran",
  "--no-first-run", "--mute-audio", "--window-size=390,844", "about:blank"], { stdio:"ignore" });
const done = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${ok}/${ok + bad} bestanden`); process.exit(bad ? 1 : 0); };
setTimeout(() => { check(false, "ABBRUCH: zu lange"); done(); }, 60000);
(async () => {
  let pages; for (let i = 0; i < 40 && !pages; i++){ await sleep(250); try { pages = await (await fetch(`http://localhost:${PORT}/json/list`)).json(); } catch(e){} }
  const ws = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description || "?"); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const bis = async (e, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms){ if (await ev(e)) return true; await sleep(50); } return false; };
  const post = async (p, d) => (await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) })).json();
  const tipp = async sel => { const r = await ev(`(() => { const x = document.querySelector(${JSON.stringify(sel)}); x.scrollIntoView({ block:"center" }); const r = x.getBoundingClientRect(); return { x:r.x + r.width / 2, y:r.y + r.height / 2 }; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await cmd("Input.dispatchMouseEvent", { type, ...r, button:"left", clickCount:1 }); };
  await cmd("Runtime.enable"); await cmd("Page.enable");
  await cmd("Emulation.setDeviceMetricsOverride", { width:360, height:740, deviceScaleFactor:1, mobile:true });
  const H = await post("create", {}), room = H.room, host = (d, x) => post("host", { room, hostToken:H.hostToken, do:d, ...x });
  const bea = await post("join", { room, name:"Bea" });
  for (let i = 0; i < 4; i++){ await cmd("Page.navigate", { url:B + "/?r=" + room }); if (await bis(`!!document.querySelector("#name")`, 5000)) break; }   // frisch gestartetes Chrome verschluckt die erste Navigation manchmal
  await ev(`document.querySelector("#name").value = "Maximiliane Langname"; 0`); await tipp("form .big"); await bis(`V && V.you`);   // dieser Tipp gibt den Ton frei
  check(await bis(`!!dranBuf && dranCtx.state === "running"`), "Erster Tipp gibt den Ton frei, Datei geladen");
  await ev(`window.__d = []; { const d = dranTon; dranTon = () => { const x = d(); __d.push(x); return x; }; } 0`);
  check(await ev(`(() => { const k = document.querySelector(".dranknopf").getBoundingClientRect(); return k.right <= innerWidth && k.width >= 40 && document.documentElement.scrollWidth <= innerWidth; })()`), "Knopf passt auch bei langem Namen in die Kopfzeile");
  await host("start", { game:"wb", opts:{ goal:3, fuse:"lang", art:"teile" } }); await bis(`V.game === "wb"`); await sleep(1200); await host("next"); await bis(`V.phase === "run"`);
  const runde = async () => { await ev(`__d.length = 0; 0`); for (let i = 0; i < 2; i++){ await sleep(900); await host("wbPass"); } await sleep(300); return ev(`__d.join()`); };
  check(await runde() === "true", "Bombe geht einmal herum: genau ein Ton");
  await tipp(".dranknopf"); check(await bis(`document.querySelector(".dranknopf.aus")`) && await ev(`store.get("spieleabend-dran") === false`), "Abschalten wird gemerkt");
  check(await runde() === "false", "Abgeschaltet: still");
  await cmd("Page.reload"); await bis(`typeof V !== "undefined" && V && V.you && !!document.querySelector(".dranknopf")`); check(await ev(`!dranAn && !!document.querySelector(".dranknopf.aus")`), "Bleibt nach dem Neuladen aus");
  await tipp(".dranknopf"); check(await bis(`dranAn && !!dranBuf`), "Wieder an");
  const vib = `(() => { window.__v = []; navigator.vibrate = m => { __v.push(m.join("-")); return true; }; const y = { id:V.you.id, team:0 }, a = { game:"stn", phase:"play", you:y, turn:"x", turnN:1, mine:{} };
    dranSync(a, { ...a, turn:y.id, turnN:2 }); dranSync({ ...a, turn:y.id, turnN:2 }, { ...a, turnN:3, lastGuess:{ id:y.id, ok:false, fresh:true } });
    dranSync({ ...a, turn:y.id, turnN:4 }, { ...a, turnN:5, mine:{ solved:{ rank:1 } }, lastGuess:{ id:y.id, ok:true, fresh:true } }); return __v.join(); })()`;
  check(await ev(vib) === "60,260,50-80-50", "Stirnraten: Handy vibriert bei dran, falsch, richtig");
  await ev(`dranAn = false; 0`); check(await ev(vib) === "", "Glocke aus: keine Vibration"); await ev(`dranAn = true; 0`);
  if (process.env.BILD){ await sleep(500); fs.writeFileSync(process.env.BILD, Buffer.from((await cmd("Page.captureScreenshot")).result.data, "base64")); }
  check(!errs.length, "Keine Fehler auf der Seite " + errs.join(" | ").slice(0, 300)); done();
})().catch(e => { check(false, "ABBRUCH " + e.message); done(); });
