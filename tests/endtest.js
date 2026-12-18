// Ganze Partie Mafia ohne Mac: Host-Seite richtet den Erzähler im Browser ein, 6 Bots spielen, jede Ansage wird mitgeschrieben
const ROOT = require("path").resolve(__dirname, __dirname.endsWith("layout") ? "../.." : ".."), S = require("path").join(require("os").tmpdir(), "spieleabend-tests"); require("fs").mkdirSync(S, { recursive:true });
const { spawn } = require("child_process"), fs = require("fs");
const PORT = 9339, SP = 3019, B = "http://localhost:" + SP;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [ROOT + "/server.js"], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-end",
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
  await cmd("Page.addScriptToEvaluateOnNewDocument", { source:`window.__log = { pack:0, pocket:0, fail:0, slow:[], browser:0, says:0, starts:[] }; const cbs = AudioContext.prototype.createBufferSource; AudioContext.prototype.createBufferSource = function(){ const s = cbs.call(this), st = s.start.bind(s); s.start = (...a) => { window.__log.starts.push(Date.now()); return st(...a); }; return s; };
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

  const code = await ev(`V.code`);
  bots = spawn(process.execPath, [__dirname + "/bots.js", code], { env:{ ...process.env, BOTS_SERVER:B, BOTS:"6" }, stdio:"ignore" });
  for (let i = 0; i < 20; i++){ if (await ev(`V.teams.flatMap(t => t.members).length`) >= 6) break; await sleep(500); }
  await sleep(3000);
  await ev(`opts.mafia.rounds = 1; opts.mafia.time = 120; opts.mafia.night = "eyes"; render(); openGame = "mafia"; render(); document.querySelector(".gd-go .start").click()`);
  let playing = false;
  for (let i = 0; i < 120; i++){
    if (await ev(`V.phase === "roles"`)){ await sleep(2000); await ev(`host("next")`); }   // Rollenerklärung des Erzählers dauert lang: überspringen
    if (await ev(`V.phase === "night" && narrSrcs.length > 0`)){ playing = true; break; } await sleep(500); }
  check(playing, "Nacht-Ansage läuft (" + await ev(`V.phase + "/" + V.step`) + ")");
  const before = await ev(`PocketTTS && 1`);
  await ev(`[...document.querySelectorAll("button")].find(b => b.textContent === "Spiel beenden").click()`); await sleep(300);
  await ev(`[...document.querySelectorAll("button")].find(b => /Ja, Ergebnis zeigen/.test(b.textContent)).click()`);
  const tEnd = Date.now(); await sleep(1500);
  check(await ev(`V.phase === "end"`), "Spiel beendet (Phase end)");
  check(await ev(`narrSrcs.length === 0`), "keine Ansage mehr eingeplant");
  await sleep(12000);
  const L = await ev(`window.__log`), after = L.starts.filter(t => t > tEnd + 500);
  check(after.length === 0, `danach 12 s lang nichts mehr abgespielt (${after.length})`);
  check(L.browser === 0, `keine Browserstimme (${L.browser})`);
  const realErrs = errs.filter(e => !/KI-Stimme|favicon/.test(e));
  check(realErrs.length === 0, "keine JS-Fehler" + (realErrs.length ? ": " + realErrs.slice(0, 5).join(" | ") : ""));
  done(bad ? 1 : 0);
})().catch(e => { console.log("ABBRUCH", e.message); done(2); });
