// Spielgeräusche: Regeln (klang.js) und echte Host-Seite im stummen Chrome: Abgabe, Pause, Auflösung, Siegerehrung, Handy verrät nichts
const { klangFassung, KLANG_FASSUNGEN, klangDiff, klangTick, klangAufl, klangEhrung, klangEigene } = require("../public/klang.js");
const { spawn } = require("child_process"), fs = require("fs"), path = require("path"), os = require("os");
const S = path.join(os.tmpdir(), "spieleabend-tests"); fs.mkdirSync(S, { recursive:true });
const PORT = 9347, SP = 3027, B = "http://localhost:" + SP, sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };
const namen = (a, b) => klangDiff(a, b).map(x => x[0]).join();

const sch = (phase, subs, x) => ({ game:"sch", code:"A", phase, round:0, q:{ year:false }, answer:{ value:100 }, guesses:subs.map(v => ({ submitted:v != null, value:v, hit:false })), ...x });
check(namen(null, sch("guess", [1])) === "" && namen(sch("guess", [1]), sch("guess", [1])) === "", "Neuladen und gleicher Stand: still");
check(namen(sch("guess", [null, null]), sch("guess", [5, null])) === "ab1" && namen(sch("guess", [5, null]), sch("guess", [5, 6])) === "fertig", "Abgaben steigen");
check(namen(sch("guess", [90]), sch("reveal", [90])) === "aufloesung" && namen(sch("guess", [90]), sch("reveal", [2000])) === "aufloesung,gag", "Auflösung, Posaune nur bei wilden Schätzungen");
check(namen(sch("guess", []), sch("reveal", [])) === "falsch", "Keiner hat geschätzt");
const spy = (phase, r, v) => ({ game:"spy", code:"A", phase, round:0, prog:[{ ready:r, voted:v }] });
check(namen(spy("talk", false), spy("talk", true)) === "" && namen(spy("vote", 0, false), spy("vote", 0, true)) === "", "Spion: kein Ton für einzelne Handlungen");
check(namen({ game:"mafia", code:"A", phase:"night" }, { game:"mafia", code:"A", phase:"morning" }) === "", "Mafia: nur der Erzähler");
const lobby = (...ids) => ({ game:null, code:"A", teams:[{ members:ids.map(id => ({ id })) }, { members:[] }] });
check(namen(lobby("a"), lobby("a", "b")) === "dazu2" && namen(lobby("a", "b"), lobby("a")) === "" && namen(lobby("a"), lobby("a")) === "" && namen(null, lobby("a")) === "", "Lobby: nur Beitritte klingen");
check(namen(lobby("a"), sch("guess", [null])) === "start" && namen(lobby("a"), { game:"mafia", code:"A", phase:"roles" }) === "start" && namen(sch("end", []), lobby("a")) === "", "Spielstart klingt");
const spiele = ["sch", "leo", "act", "slf", "bluff", "who", "spy", "stn", "wb", "mafia"];
check(spiele.every(g => klangEigene(g)[0] === "start-" + g && klangEigene(g).every(n => fs.existsSync(path.join(__dirname, "../public/sfx", n + ".mp3")))), "Jedes Spiel hat sein Startmotiv, alle Dateien da");
check(!klangEigene("spy").concat(klangEigene("mafia")).some(n => /^ab/.test(n)) && !klangEigene(null).length, "Spion und Mafia: keine eigenen Abgabetöne");
check(namen(sch("reveal", [1]), sch("guess", [null])) === "runde" && namen(spy("reveal"), spy("talk")) === "runde", "Neue Runde klingt");
const act = n => ({ game:"act", code:"A", phase:"run", guessed:n });
check(namen(act(0), act(1)) === "treffer1" && namen(act(7), act(8)) === "treffer5", "Erklären: Serie steigt");
const uhr = { game:"sch", phase:"guess", endAt:1, time:60 };
check(klangTick(uhr, 11) === null && klangTick(uhr, 9) === "tick" && klangTick(uhr, 3) === "puls1" && klangTick(uhr, 1) === "puls3" && klangTick(uhr, 0) === null, "Countdown tickt ab 10, Puls ab 3");
check(klangTick({ ...uhr, game:"wb", phase:"run" }, 3) === null && klangTick({ game:"leo", phase:"result", endAt:1 }, 2) === null, "Wortbombe verrät nichts, Leopardy-Pause tickt nicht");
check(klangEhrung([{ rank:1 }, { rank:1 }]) === null && klangEhrung([{ rank:1 }, { rank:2 }]).map(x => x.name).join() === "platz2,wirbel,sieg", "Siegerehrung nur mit Unterschied");
check(klangEhrung([{ rank:1 }, { rank:2 }, { rank:3 }]).at(-1).at < 5.4, "Handys warten lange genug");

for (const n of ["richtig", "falsch"]){
  const x = Array.from({ length:400 }, () => klangFassung(n));
  check(new Set(x).size === KLANG_FASSUNGEN[n] && x.every((y, i) => y !== x[i - 1] && y !== x[i - 2]), "„" + n + "“ wechselt ohne schnelle Wiederholung: " + [...new Set(x)].sort().join());
}
check(klangFassung("fertig") === "fertig", "Andere Klänge bleiben gleich");

const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-klang",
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
  await cmd("Runtime.enable"); await cmd("Page.enable"); await cmd("Page.navigate", { url:B + "/host" }); await bis(`typeof V !== "undefined" && !!V`);
  await ev(`window.__k = []; window.__eigen = []; { const k = klang; klang = (n, a, v) => { const s = k(n, a, v); __k.push(n + (s ? "" : "!stumm")); if (s && V.game && s.buffer === klangBufs[n + "-" + V.game]) __eigen.push(n + "-" + V.game); return s; }; } 0`);
  await ev(`audioCtx(); klangLaden(); 0`); await bis(`klangHoerbar() && klangBufs.start && klangBufs.dazu3`);
  const room = await ev(`H.room`), P = []; for (const name of ["Ali", "Bea", "Cem"]) P.push((await post("join", { room, name })).token);
  await ev(`klangLaden("sch")`); await bis(`klangEigene("sch").every(x => klangBufs[x])`);   // macht sonst der Countdown
  await ev(`host("start", { game:"sch", opts:{ mode:"solo", rounds:2, time:60, cats:[] } })`);
  check(await bis(`klangHoerbar() && klangFx === true`), "Klänge geladen, Server weiß Bescheid");
  check(await ev(`KLANG_NAMEN.every(x => klangBufs[x])`) || (await sleep(1500), await ev(`KLANG_NAMEN.every(x => klangBufs[x])`)), "Alle Dateien da und lesbar");
  check(await ev(`/^dazu/.test(__k[0]) && __k.at(-1) === "start" && !/stumm/.test(__k.join())`), "Beitritt und Start klingt: " + await ev(`__k.join()`)); await ev(`__k.length = 0`);
  // Mischpult: laute Summe bleibt unter Vollaussteuerung, Regler wirken und werden gemerkt
  const spitze = await ev(`(async () => { const echt = actx, p0 = pult; let r; try { actx = new OfflineAudioContext(1, 44100, 44100); pult = null;
    for (const k of ["effekte", "erzaehler"]) { const o = actx.createOscillator(), g = actx.createGain(); g.gain.value = 0.9; o.connect(g).connect(tonZiel(k)); o.start(); }
    r = (await actx.startRendering()).getChannelData(0).slice(4410).reduce((m, x) => Math.max(m, Math.abs(x)), 0); } finally { actx = echt; pult = p0; } return r; })()`);
  check(spitze > 0.4 && spitze < 1, "Limiter: Summe 1,8 kommt mit " + spitze.toFixed(2) + " heraus");
  await ev(`lautDialog(); { const i = document.querySelectorAll(".laut input"); i[0].value = 0.5; i[0].oninput(); i[1].value = 0.2; i[1].oninput(); } 0`); await sleep(300);
  check(await ev(`Math.abs(musikPegel() - 0.35 * 0.5 * 1.3) < 0.001 && Math.abs(pult.effekte.gain.value - 0.2) < 0.01 && store.get("spieleabend-laut").effekte === 0.2`), "Lautstärke-Regler wirken und werden gemerkt");
  await ev(`document.querySelector(".laut").close(); setLaut("musik", 1); setLaut("effekte", 1); __k.length = 0`);
  const guess = (i, value) => post("act", { room, token:P[i], do:"guess", value });
  await guess(0, 1); await bis(`__k.length === 1`); await guess(1, 2); await bis(`__k.length === 2`);
  check(await ev(`__k.join()`) === "ab1,ab2", "Zwei Abgaben: " + await ev(`__k.join()`));
  check(await ev(`__eigen.join()`) === "start-sch,ab1-sch,ab2-sch", "In der Klangfarbe des Spiels: " + await ev(`__eigen.join()`));
  await guess(2, 3); check(await bis(`__k.at(-1) === "fertig"`), "Letzte Abgabe löst den Akkord auf");
  await ev(`host("reveal")`); await sleep(120);
  check(await ev(`V.phase`) === "guess", "Kurze Stille vor der Auflösung");
  await bis(`V.phase === "reveal"`); check(await ev(`__k.some(x => /^(aufloesung|volltreffer)$/.test(x))`), "Auflösung klingt: " + await ev(`__k.join()`));   // danach kommt manchmal noch die Posaune
  await ev(`__k.length = 0; host("finish")`); await bis(`V.phase === "end"`);
  const gleich = await ev(`V.ranking.at(-1).rank === 1`);
  if (!gleich){
    check(await ev(`document.querySelectorAll(".podium .zu").length`) > 0 && !/gewinnt/.test(await ev(`document.querySelector(".sieger").textContent`)), "Sieger zuerst verdeckt");
    check(await ev(`V.feierAt > Date.now()`), "Handys warten auf die Siegerehrung");
    check(await bis(`ehrung && ehrung.ab === 1`, 7000) && await ev(`!document.querySelector(".podium .zu") && /gewinnt|Unentschieden/.test(document.querySelector(".sieger").textContent)`), "Danach alles sichtbar");
    check(!/stumm/.test(await ev(`__k.join()`)), "Siegerehrung: " + await ev(`__k.join()`));
  } else check(false, "ABBRUCH: alle gleich");
  await ev(`host("lobby")`); await bis(`!V.game`); check(await ev(`ehrung === null`), "Zurück in der Lobby: Fanfare aus");
  await ev(`klangAn = false; klangMelden(); __k.length = 0; host("start", { game:"sch", opts:{ mode:"solo", rounds:2, time:60, cats:[] } })`); await bis(`V.phase === "guess"`);
  await guess(0, 1); await sleep(300); await ev(`host("finish")`); await bis(`V.phase === "end"`);
  check(await ev(`!V.feierAt && !document.querySelector(".podium .zu") && __k.every(x => /stumm/.test(x))`), "Effekte aus: still, Endstand sofort");
  // Wortbombe: echter Wecker, nach 30 s hektischer, dann der Knall
  await ev(`host("lobby")`); await bis(`!V.game`);
  await ev(`klangAn = true; host("start", { game:"wb", opts:{ goal:3, fuse:"lang", art:"teile" } })`); await bis(`V.game === "wb" && KLANG_WB.every(x => klangBufs[x])`);
  await sleep(1200);   // Zündsperre
  await ev(`__k.length = 0; host("next")`); await bis(`__k.length >= 4`);
  check(/^(wbtick[1-4],){3}wbtick[1-4]/.test(await ev(`__k.join()`)) && new Set((await ev(`__k.join()`)).split(",").slice(0, 4)).size === 4, "Wortbombe tickt mit vier Schlägen: " + await ev(`__k.join()`));
  await ev(`__k.length = 0; V.runAt -= 31000; 0`); await bis(`__k.length >= 2`); check(/wbheiss[1-4]$/.test(await ev(`__k.join()`)), "Nach 30 s hektischer: " + await ev(`__k.join()`));
  await ev(`__k.length = 0; V = { ...V, phase:"boom", boom:{} }; wbSync(); 0`); check(await ev(`__k.join()`) === "wbknall" && await ev(`!wbTickT`), "Knall klingt, Ticken aus");
  // Mafia: das Motiv spielt der Erzähler vor dem ersten Satz, nicht doppelt
  await ev(`host("lobby")`); await bis(`!V.game`); for (const name of ["Dea", "Eli"]) await post("join", { room, name });
  await ev(`klangAn = true; klangLaden("mafia"); sfxLoad(); window.__fx = []; { const f = sfx; sfx = (k, a) => { const w = f(k, a); __fx.push(k + ":" + w); return w; }; } 0`); await bis(`sfxBufs["start-mafia"]`);
  await ev(`__k.length = 0; voiceOn = true; host("start", { game:"mafia", opts:{ rounds:1, time:120, extra:[] } })`); await bis(`V.game === "mafia"`);
  check(await bis(`__fx.length > 0`, 27000) && await ev(`__fx.join()`) === "auftakt:2.9" && !await ev(`__k.includes("start")`), "Mafia: Auftakt vor dem Erzähler, nur einmal: " + await ev(`__fx.join() + " / " + __k.join()`));
  check(!errs.length, "Keine Fehler auf der Seite " + errs.join(" | ").slice(0, 300)); done();
})().catch(e => { check(false, "ABBRUCH " + e.message); done(); });
