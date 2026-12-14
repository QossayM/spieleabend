// Ganze Partie Mafia ohne Mac: Host-Seite richtet den Erzähler im Browser ein, 6 Bots spielen, jede Ansage wird mitgeschrieben
const ROOT = require("path").resolve(__dirname, __dirname.endsWith("layout") ? "../.." : ".."), S = require("path").join(require("os").tmpdir(), "spieleabend-tests"); require("fs").mkdirSync(S, { recursive:true });
const { spawn } = require("child_process"), fs = require("fs");
const PORT = 9338, SP = 3018, B = "http://localhost:" + SP;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [ROOT + "/server.js"], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-e2e",
  "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio:"ignore" });
let bots = null, ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };
const done = code => { try { chrome.kill(); srv.kill(); bots && bots.kill(); } catch(e){} console.log(`\n${ok}/${ok + bad} bestanden`); process.exit(code); };
(async () => {
  await sleep(1500);
  const pages = await (await fetch(`http://localhost:${PORT}/json/list`)).json();
  const ws = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description?.slice(0, 300) || d.params.exceptionDetails.text);
    if (d.method === "Runtime.consoleAPICalled" && /error|warn/.test(d.params.type)) errs.push("console." + d.params.type + ": " + d.params.args.map(a => a.value || a.description).join(" ").slice(0, 200)); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (e, awaitPromise = false) => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  await cmd("Runtime.enable"); await cmd("Page.enable");
  // Mitschreiben: woher jedes Stück kommt, wie lange es dauert, ob die Notfall-Browserstimme spricht
  await cmd("Page.addScriptToEvaluateOnNewDocument", { source:`window.__log = { pack:0, pocket:0, fail:0, slow:[], browser:0, says:0 };
    if (window.speechSynthesis){ const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { if ((u.text || "").trim()) window.__log.browser++; return sp(u); }; }
    window.addEventListener("load", () => {
      const lf = window.localFetch; window.localFetch = (t, u) => { const src = packIds && packIds.has(packId(t)) ? "pack" : "pocket", t0 = performance.now();
        const key = "L:" + t, fresh = !ttsBlobs.has(key), p = lf(t, u);
        if (fresh) p.then(b => { if (!b) window.__log.fail++; else { window.__log[src]++; if (src === "pocket") window.__log.slow.push(Math.round(performance.now() - t0)); } });
        return p; };
      const sy = window.say; window.say = t => { window.__log.says++; return sy(t); };
    });` });
  await cmd("Page.navigate", { url:B + "/host" }); await sleep(3000);
  check(await ev(`!!V && !V.voice`), "Host-Seite offen, kein Mac verbunden");
  await ev(`document.querySelector('.gmini[data-g="mafia"]').click(); 1`); await sleep(300);
  check(await ev(`!!document.querySelector('.gmini.locked[data-g="mafia"]') || (openGame === "mafia" && document.querySelector(".gd-go .start").disabled)`), "Mafia ausgegraut, Starten gesperrt");
  check(await ev(`[...document.querySelectorAll(".narr-setup button")].some(b => /Erzähler einrichten/.test(b.textContent))`), "Knopf „Erzähler einrichten“ da");
  const t0 = Date.now();
  await ev(`[...document.querySelectorAll(".narr-setup button")].find(b => /Erzähler einrichten/.test(b.textContent)).click()`);
  await sleep(1500);
  check(await ev(`!!document.getElementById("pocket-bar")`), "Fortschrittsbalken erscheint");
  let st = "";
  for (let i = 0; i < 300; i++){ st = await ev(`pocket.state + "|" + Math.round(pocket.progress * 100)`); if (!st.startsWith("loading")) break; if (i % 10 === 0) console.log("   … " + st); await sleep(2000); }
  check(st.startsWith("ready"), `Erzähler eingerichtet (${st}, ${Math.round((Date.now() - t0) / 1000)} s)`);
  check(await ev(`!document.querySelector(".gd-go .start").disabled && !document.querySelector(".narr-setup")`), "Mafia freigeschaltet");
  // Bots rein, Partie starten
  const code = await ev(`V.code`);
  bots = spawn(process.execPath, [__dirname + "/bots.js", code], { env:{ ...process.env, BOTS_SERVER:B, BOTS:"6" }, stdio:["ignore", fs.openSync(S + "/e2e-bots.log", "w"), "ignore"] });
  for (let i = 0; i < 20; i++){ if (await ev(`V.teams.flatMap(t => t.members).length`) >= 6) break; await sleep(500); }
  await sleep(4000);   // Lobby-Vorbereitung (Ansagen mit den Bot-Namen) laufen lassen
  await ev(`opts.mafia.rounds = 1; opts.mafia.time = 120; opts.mafia.night = "eyes"; opts.mafia.extra = ["boss","mayor","jester","vig"]; render(); openGame = "mafia"; render(); document.querySelector(".gd-go .start").click()`);
  const phases = []; let last = "";
  for (let i = 0; i < 400; i++){
    const s = await ev(`JSON.stringify({ g:V.game, p:V.phase, n:V.night, step:V.step, w:V.winner })`), o = JSON.parse(s);
    const k = [o.p, o.n, o.step].join("/"); if (k !== last){ last = k; phases.push(k); console.log("   " + new Date().toLocaleTimeString("de-AT") + " " + k); }
    if (o.g !== "mafia" && phases.length > 3) break;
    if (o.p === "over"){ await sleep(25000); break; }
    if (o.p === "verdict"){ await sleep(4000); await ev(`V.phase === "verdict" && host("next"), 1`); }   // Patt: der Host klickt „Weiter“
    await sleep(3000);
  }
  const L = await ev(`window.__log`);
  console.log("   Stücke:", JSON.stringify({ aufnahmen:L.pack, browser:L.pocket, fehler:L.fail, notfall:L.browser, ansagen:L.says }));
  if (L.slow.length) console.log("   Browser-Erzeugung ms:", L.slow.join(", "));
  check(phases.some(p => p.startsWith("over")), "Partie bis zum Ende gespielt");
  check(L.pack > 20, `Sätze ohne Namen kamen als Aufnahme (${L.pack})`);
  check(L.pocket > 0, `Sätze mit Namen kamen aus dem Browser (${L.pocket})`);
  check(L.fail === 0, `keine Stücke fehlgeschlagen (${L.fail})`);
  check(L.browser === 0, `Notfall-Browserstimme nie gebraucht (${L.browser})`);
  const realErrs = errs.filter(e => !/KI-Stimme|favicon/.test(e));
  check(realErrs.length === 0, "keine JS-Fehler" + (realErrs.length ? ": " + realErrs.slice(0, 5).join(" | ") : ""));
  done(bad ? 1 : 0);
})().catch(e => { console.log("ABBRUCH", e.message); done(2); });
