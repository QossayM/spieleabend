// Spielgeräusche: Regeln (klang.js) und echte Host-Seite im stummen Chrome: Abgabe, Pause, Auflösung, Siegerehrung, Handy verrät nichts
const { KLANG_REAKT, klangReakt, KLANG_EXTRA, letzteRunde, klangFassung, KLANG_FASSUNGEN, klangDiff, klangTick, klangAufl, klangEhrung, klangSigs, klangSig, KLANG_SIG, klangEigene, klangFuehrer, klangPunkte, klangZwischen } = require("../public/klang.js");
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
const aus = o => namen({ ...spy("vote"), outcome:null }, { ...spy("reveal"), outcome:o });
check(aus("caught") === "erwischt" && aus("guessBad") === "erwischt" && ["escaped", "guessOk", "lastOk"].every(o => aus(o) === "entkommen") && namen(spy("vote"), spy("last")) === "aufloesung", "Spion: Auflösung klingt je nach Ausgang, letzte Chance bleibt offen");
const blf = (phase, gut, schlecht) => ({ game:"bluff", code:"A", phase, round:0, prog:[], opts:[{ truth:true, voters:Array(gut).fill("x") }, { truth:false, voters:Array(schlecht).fill("x") }] });
const bl = (g, s) => namen(blf("vote", 0, 0), blf("reveal", g, s));
check(bl(0, 3) === "reingefallen" && bl(2, 2) === "durchschaut" && bl(1, 0) === "aufloesung" && bl(2, 3) === "aufloesung" && bl(0, 0) === "aufloesung", "Bluff: alle reingefallen, viele richtig, dazwischen neutral");
// Punkte zählen
const st = (game, phase, round, scores, x) => ({ game, code:"A", phase, round, scores, ...x }), P2 = (a, b, f) => klangPunkte(a, b, f);
let z = P2(st("bluff", "vote", 1, { a:3, b:1 }), st("bluff", "reveal", 1, { a:3, b:5 }), "a");
check(z.n === 4 && z.vorn === "b" && [0, 1, 4].map(j => klangZwischen(z, "b", j)).join() === "1,2,5" && klangZwischen(z, "a", 0) === 3, "Punkte zählen hoch, Führungswechsel erkannt");
check(P2(st("bluff", "vote", 0, { a:3, b:1 }), st("bluff", "reveal", 0, { a:3, b:5 }), "a").vorn === null && P2(st("bluff", "vote", 1, { a:3, b:1 }), st("bluff", "reveal", 1, { a:3, b:3 }), "a").vorn === null
  && P2(st("bluff", "vote", 1, { a:3 }), st("bluff", "reveal", 1, { a:5 }), "a").vorn === null, "Kein Akzent in Runde 1, bei Gleichstand oder wenn die Führung bleibt");
check(P2(st("bluff", "vote", 2, { a:3, b:3 }), st("bluff", "reveal", 2, { a:3, b:4 }), "a").vorn === "b" && klangFuehrer({ a:0, b:0 }) === null && klangFuehrer({ a:2, b:2 }) === null, "Wechsel über einen Gleichstand hinweg zählt");
const leoP = (phase, teamScores) => ({ game:"leo", code:"A", phase, teamScores, teams:[{ members:[1] }, { members:[1] }], board:{ used:{ a:0, b:1, c:0 } } });
z = P2(leoP("all", [100, 300]), leoP("result", [900, 300]), "1");
check(z.n === 8 && z.vorn === "0" && klangZwischen(z, "0", 3) === 400 && P2(leoP("result", [100, 300]), leoP("result", [200, 300]), "1") === null, "Leopardy zählt in Hundertern, Korrektur von Hand bleibt still");
check(P2(st("mafia", "vote", 1, { a:0 }), st("mafia", "over", 1, { a:3 }), null) === null && P2(st("bluff", "reveal", 1, { a:1 }), st("bluff", "end", 1, { a:2 }), null) === null, "Mafia und Endstand zählen nie");
z = P2(st("slf", "write", 1, { a:20 }), st("slf", "review", 1, { a:20 }, { roundPts:{ a:35 } }), "a");
check(z.n === 8 && klangZwischen(z, "a", 8) === 55 && P2(st("slf", "review", 1, { a:20 }, { roundPts:{ a:35 } }), st("slf", "write", 2, { a:55 }), "a") === null, "Stadt-Land-Fluss zählt einmal, nicht noch einmal beim Weitergehen");
check(P2(st("slf", "write", 1, {}), st("slf", "review", 1, {}, { cats:["a", "b", "c", "d", "e"], roundPts:{ a:5 } }), null).ab > 1.6 + 4 * 0.5, "Stadt-Land-Fluss zählt erst, wenn alle Kategorien offen sind");
const lobby = (...ids) => ({ game:null, code:"A", teams:[{ members:ids.map(id => ({ id })) }, { members:[] }] });
check(namen(lobby("a"), lobby("a", "b")) === "dazu2" && namen(lobby("a", "b"), lobby("a")) === "" && namen(lobby("a"), lobby("a")) === "" && namen(null, lobby("a")) === "", "Lobby: nur Beitritte klingen");
check(namen(lobby("a"), sch("guess", [null])) === "start" && namen(lobby("a"), { game:"mafia", code:"A", phase:"roles" }) === "start" && namen(sch("end", []), lobby("a")) === "", "Spielstart klingt");
const spiele = ["sch", "leo", "act", "slf", "bluff", "who", "spy", "stn", "wb", "mafia"];
check(spiele.every(game => {
  const tafel = { game, code:"A", phase:"einstieg" }, ende = { ...tafel, phase:"probeEnde" };
  const spiel = { ...tafel, phase:game === "mafia" ? "roles" : "guess" };
  return namen(lobby("a"), tafel) === "start" && !namen(tafel, tafel) && !namen(tafel, spiel) && !namen(spiel, ende) && !namen(ende, spiel);
}), "Startmotiv nur zur Tafel, auch bei einer Probe");
check(spiele.every(g => klangEigene(g)[0] === "start-" + g && klangEigene(g).every(n => fs.existsSync(path.join(__dirname, "../public/sfx", n + ".mp3")))), "Jedes Spiel hat sein Startmotiv, alle Dateien da");
check(!klangEigene("spy").concat(klangEigene("mafia")).some(n => /^ab/.test(n)) && !klangEigene(null).length, "Spion und Mafia: keine eigenen Abgabetöne");
check(namen(sch("reveal", [1]), sch("guess", [null])) === "runde" && namen(spy("reveal"), spy("talk")) === "runde", "Neue Runde klingt");
// Pegel (Paket 7): jeder Effekt und jedes Musikstück höchstens ±2 LU vom Ziel in effekte.py/musik.py, Erzähler-Geräusche im Spiel (mit SFX_VOL)
{ const { spawnSync } = require("child_process"), r = spawnSync("python3", [path.join(__dirname, "../klang/pegel.py"), "--json"], { encoding:"utf8" });
  if (spawnSync("ffmpeg", ["-version"]).status !== 0 || r.status !== 0) console.log("SKIP Pegel (ffmpeg oder python3 fehlt) " + (r.stderr || "").slice(-200));
  else { const p = JSON.parse(r.stdout), aus = p.filter(x => x.ab === null || Math.abs(x.ab) > 2);
    check(p.length >= 140 && !aus.length, "Pegel: alle " + p.length + " Klänge im Ziel ±2 LU " + aus.map(x => x.name + " " + x.ab).join(", ")); } }
// Letzte Runde: einmal einläuten, danach die normalen Töne
const leoB = (phase, offen) => ({ game:"leo", code:"A", phase, cur:null, board:{ cats:["a", "b"], rows:[1, 2], used:Object.fromEntries(Array.from({ length:4 - offen }, (_, i) => [i, 0])) } });
const bombe = (phase, ...s) => ({ game:"wb", code:"A", phase, goal:3, teamScores:s, teams:s.map(() => ({ members:[1] })) });
check(namen(sch("reveal", [1], { round:1, total:3 }), sch("guess", [null], { round:2, total:3 })) === "finale" && namen(sch("reveal", [1], { round:0, total:3 }), sch("guess", [null], { round:1, total:3 })) === "runde", "Finale-Motiv nur vor der letzten Runde");
check(!letzteRunde(null) && !letzteRunde(sch("end", [], { round:2, total:3 })) && !letzteRunde(sch("guess", [], { total:1 })) && letzteRunde({ game:"slf", phase:"write", round:2, rounds:3 }) && !letzteRunde({ game:"stn", phase:"play" }), "Letzte Runde: nicht am Ende, nicht bei nur einer, nie beim Stirnraten");
check(namen(leoB("result", 1), leoB("board", 1)) === "finale" && !letzteRunde(leoB("result", 1)) && letzteRunde(leoB("result", 0)) && !letzteRunde(leoB("board", 2)), "Leopardy: letztes Feld");
check(namen(bombe("boom", 2, 2), bombe("ready", 2, 2)) === "finale" && !letzteRunde(bombe("ready", 2, 1)) && namen(bombe("boom", 2, 1), bombe("ready", 2, 1)) === "", "Wortbombe: nur wenn sicher Schluss ist");
const zug = (phase, finale) => ({ game:"act", code:"A", phase, finale, guessed:0 });
check(namen(zug("result", false), zug("who", true)) === "finale" && namen(zug("ready", true), zug("run", true)) === "runde" && namen(zug("result", true), zug("who", true)) === "", "Erklären: beim ersten Nachziehen, nur einmal");
const maf = (phase, round) => ({ game:"mafia", code:"A", phase, round, total:3 });
check(namen(maf("over", 1), maf("roles", 2)) === "" && letzteRunde(maf("roles", 2)), "Mafia: Hinweis, aber kein Motiv");
const act = n => ({ game:"act", code:"A", phase:"run", guessed:n });
check(namen(act(0), act(1)) === "treffer1" && namen(act(7), act(8)) === "treffer5", "Erklären: Serie steigt");
// Stumme Momente: Weitergeben, Hinweis, Feldwahl, Antworten durchgehen
check(Object.values(KLANG_EXTRA).flat().every(n => fs.existsSync(path.join(__dirname, "../public/sfx", n + ".mp3"))), "Stumme Momente: alle Dateien da");
const wb = (phase, passN) => ({ game:"wb", code:"A", phase, round:0, passN, goal:9, teams:[], teamScores:[] });
check(namen(wb("run", 1), wb("run", 2)) === "wbgeb2" && namen(wb("run", 4), wb("run", 5)) === "wbgeb1" && !/wbgeb/.test(namen(wb("ready", 0), wb("run", 1)) + namen(wb("run", 3), wb("run", 3)) + namen(wb("run", 3), wb("boom", 3))), "Wortbombe: nur Weitergeben klingt, vier Fassungen reihum");
const who = (hint, s, l) => ({ game:"who", code:"A", phase:"hints", round:0, total:9, hint, prog:[{ solved:s, locked:l }, {}] });
check(namen(who(0), who(1)) === "hinweis1" && namen(who(3, false, true), who(4)) === "hinweis4" && namen(who(0), who(0, false, true)) === "falsch" && namen(who(1), who(2, true)) === "richtig", "Wer bin ich: jeder Hinweis klingt, Richtig geht vor");
const leo = (phase, value) => ({ game:"leo", code:"A", phase, board:{ cats:[1, 2], rows:[0, 1], used:{} }, cur:value && { value, stage:"own", ans:[] } });
check([100, 300, 400, 600, 700, 800].map(x => namen(leo("board"), leo("all", x))).join() === "feld1,feld1,feld2,feld2,feld3,feld3", "Leopardy: Feldwahl nach Punktwert, kein Rundenton");
const slf = (phase, st, by) => ({ game:"slf", code:"A", phase, round:0, rounds:3, cats:["a", "b", "c", "d", "e"], table:phase === "review" ? [[{ id:1, st, by }, { id:2, st:"ok", by:"ki" }]] : null });
check(namen(slf("write"), slf("review", "ok")) === "zeit,zeile1,zeile2,zeile3,zeile4,zeile5", "Stadt-Land-Fluss: Gong, dann Kategorie für Kategorie");
check(namen(slf("review", "ok", "ki"), slf("review", "bad", "host")) === "strich" && namen(slf("review", "bad", "host"), slf("review", "ok", "host")) === "gilt" && namen(slf("review", "pend"), slf("review", "ok", "ki")) === "" && namen(slf("review", "bad", "host"), slf("review", "bad", "host")) === "", "Umgedrehte Urteile klingen, die KI nicht");
const uhr = { game:"sch", phase:"guess", endAt:1, time:60 };
check(klangTick(uhr, 11) === null && klangTick(uhr, 9) === "tick" && klangTick(uhr, 3) === "puls1" && klangTick(uhr, 1) === "puls3" && klangTick(uhr, 0) === null, "Countdown tickt ab 10, Puls ab 3");
check(klangTick({ ...uhr, game:"wb", phase:"run" }, 3) === null && klangTick({ game:"leo", phase:"result", endAt:1 }, 2) === null, "Wortbombe verrät nichts, Leopardy-Pause tickt nicht");
check(klangEhrung([{ rank:1 }, { rank:1 }]) === null && klangEhrung([{ rank:1 }, { rank:2 }]).map(x => x.name).join() === "platz2,wirbel,sieg", "Siegerehrung nur mit Unterschied");
check(klangEhrung([{ rank:1 }, { rank:2 }, { rank:3 }]).at(-1).at < 5.4, "Handys warten lange genug");
// Erkennungston pro Figur
const fig = (game, ...avs) => ({ game, code:"A", teams:[{ members:avs.map((av, i) => ({ id:"p" + i, av })) }, { members:[] }] });
{ const m = klangSigs(fig(null, 0, 5, 29, 1005, 1000, 1030)), alle = Object.values(klangSigs(fig(null, ...Array.from({ length:30 }, (_, i) => i)))); 
  check(m.p0 === "sig1" && m.p1 === "sig6" && m.p2 === "sig30" && m.p3 === "sig7" && m.p4 === "sig2" && m.p5 === "sig3" && new Set(alle).size === 30, "Jede Figur hat ihr Motiv, keine zwei gleich: " + JSON.stringify(m)); }
check(KLANG_SIG.length === 30 && KLANG_SIG.every(n => fs.existsSync(path.join(__dirname, "../public/sfx", n + ".mp3"))), "Alle 30 Motive als Datei da");
check(namen(fig(null, 3), fig(null, 3, 7)) === "sig8" && klangDiff(fig(null, 3), fig(null, 3, 7))[0][3] === "dazu2" && namen(fig(null), fig(null, 3, 7)) === "dazu2", "Beitritt: eigenes Motiv, mehrere zugleich der allgemeine Ton");
check(klangSig(fig("spy", 3), "p0") === null && klangSig(fig("mafia", 3), "p0") === null && klangSig(fig("bluff", 3), "p0") === "sig4", "Nie bei Spion und Mafia");
{ const b = (sc, x) => ({ ...st("bluff", "reveal", 2, sc), teams:fig(null, 4, 9).teams, ...x });
  check(P2({ ...b({ p0:3, p1:3 }), phase:"vote" }, b({ p0:3, p1:4 }), "p0").sig === "sig10" && P2({ ...b({ p0:3, p1:3 }), phase:"vote", game:"spy" }, b({ p0:3, p1:4 }, { game:"spy" }), "p0").sig === null, "Führungswechsel: Motiv des Neuen, nicht beim Spion");
  const e = klangEhrung([{ id:"p1", rank:1 }, { id:"p0", rank:2 }], b({}));
  check(e.map(x => x.name).join() === "platz2,wirbel,sieg,sig10" && e.find(x => x.name === "sieg").at < 5.4 && klangEhrung([{ id:"p1", rank:1 }, { id:"p0", rank:2 }], b({}, { game:"spy" })).at(-1).name === "sieg"
    && klangEhrung([{ team:0, rank:1 }, { team:1, rank:2 }], b({})).at(-1).name === "sieg", "Sieg: Motiv nach der Fanfare, nicht beim Spion und nicht für Teams"); }

for (const n of ["richtig", "falsch"]){
  const x = Array.from({ length:400 }, () => klangFassung(n));
  check(new Set(x).size === KLANG_FASSUNGEN[n] && x.every((y, i) => y !== x[i - 1] && y !== x[i - 2]), "„" + n + "“ wechselt ohne schnelle Wiederholung: " + [...new Set(x)].sort().join());
}
check(klangFassung("fertig") === "fertig", "Andere Klänge bleiben gleich");

// Reaktionen vom Handy: jede neue einmal, nichts beim Neuladen, alle Dateien da
{ const r = (...n) => ({ code:"A", reacts:n.map(([n, e]) => ({ n, e })) }), nm = (a, b) => klangReakt(a, b).map(x => x[0]).join();
  check(nm(r(), r([1, "klatsch"])) === "r-klatsch" && nm(r([1, "klatsch"]), r([1, "klatsch"], [2, "tusch"], [3, "lach"])) === "r-tusch,r-lach" && nm(r([2, "lach"]), r()) === "" && nm(null, r([1, "lach"])) === ""
    && nm(r(), r([1, "boese"])) === "", "Reaktionen: jede neue einmal, Neuladen still, Unbekanntes nie");
  check(KLANG_REAKT.every(e => fs.existsSync(path.join(__dirname, "../public/sfx/r-" + e + ".mp3"))), "Reaktionen: alle Dateien da"); }
const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-klang",
  "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--window-size=1280,720", "about:blank"], { stdio:"ignore" });
const done = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${ok}/${ok + bad} bestanden`); process.exit(bad ? 1 : 0); };
setTimeout(() => { check(false, "ABBRUCH: zu lange"); done(); }, 120000);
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
  check((await post("react", { room, token:P[0], e:"klatsch" })).ok === false, "Reaktion beim Schätzen gesperrt");
  check(await ev(`/^(dazu|sig)/.test(__k[0]) && __k.at(-1) === "start" && !/stumm/.test(__k.join())`), "Beitritt und Start klingt: " + await ev(`__k.join()`)); await ev(`__k.length = 0`);
  // Mischpult: laute Summe bleibt unter Vollaussteuerung, Regler wirken und werden gemerkt
  const spitze = await ev(`(async () => { const echt = actx, p0 = pult; let r; try { actx = new OfflineAudioContext(1, 44100, 44100); pult = null;
    for (const k of ["effekte", "erzaehler"]) { const o = actx.createOscillator(), g = actx.createGain(); g.gain.value = 0.9; o.connect(g).connect(tonZiel(k)); o.start(); }
    r = (await actx.startRendering()).getChannelData(0).slice(4410).reduce((m, x) => Math.max(m, Math.abs(x)), 0); } finally { actx = echt; pult = p0; } return r; })()`);
  check(spitze > 0.4 && spitze < 1, "Limiter: Summe 1,8 kommt mit " + spitze.toFixed(2) + " heraus");
  await ev(`lautDialog(); { const i = document.querySelectorAll(".laut input"); i[0].value = 0.5; i[0].oninput(); i[1].value = 0.2; i[1].oninput(); i[2].value = 0.7; i[2].oninput(); } 0`);
  for (let n = 0; n < 30 && !await ev(`Math.abs(pult.effekte.gain.value - 0.2) < 0.01 && Math.abs(pult.erzaehler.gain.value - 0.7) < 0.01`); n++) await sleep(100);   // Audio-Uhr im Headless-Chrome läuft mal verzögert an
  check(await ev(`Math.abs(musikPegel() - 0.35 * 0.5 * 1.3) < 0.001 && Math.abs(pult.effekte.gain.value - 0.2) < 0.01 && store.get("spieleabend-laut").effekte === 0.2 && Math.abs(pult.erzaehler.gain.value - 0.7) < 0.01 && pult.musik.gain.value === 1 && store.get("spieleabend-laut").erzaehler === 0.7`), "Drei Regler (Musik, Effekte, Erzähler) " + await ev(`[musikPegel(), pult.effekte.gain.value, pult.erzaehler.gain.value, pult.musik.gain.value, JSON.stringify(store.get("spieleabend-laut"))].join()`) + " wirken und werden gemerkt");
  await ev(`document.querySelector(".laut").close(); setLaut("musik", 1); setLaut("effekte", 1); setLaut("erzaehler", 1); __k.length = 0`);
  const guess = (i, value) => post("act", { room, token:P[i], do:"guess", value });
  await guess(0, 1); await bis(`__k.length === 1`); await guess(1, 2); await bis(`__k.length === 2`);
  check(await ev(`__k.join()`) === "ab1,ab2", "Zwei Abgaben: " + await ev(`__k.join()`));
  check(await ev(`__eigen.join()`) === "start-sch,ab1-sch,ab2-sch", "In der Klangfarbe des Spiels: " + await ev(`__eigen.join()`));
  await guess(2, 3); check(await bis(`__k.at(-1) === "fertig"`), "Letzte Abgabe löst den Akkord auf");
  await ev(`host("reveal")`); await sleep(120);
  check(await ev(`V.phase`) === "guess" && await ev(`document.documentElement.dataset.aufl`) === "spannung", "Kurze Stille vor der Auflösung (Spannung)");
  await bis(`V.phase === "reveal"`); check(await ev(`document.documentElement.dataset.aufl`) === "enthuellung", "Dann Enthüllung");
  check(await ev(`istAufl({ game:"slf", phase:"write" }, { game:"slf", phase:"review" }) && istAufl({ game:"spy", phase:"vote" }, { game:"spy", phase:"last" }) && !istAufl(null, { game:"sch", phase:"reveal" }) && !istAufl({ game:"sch", phase:"end" }, { game:"sch", phase:"reveal" }) && !istAufl({ game:"mafia", phase:"vote" }, { game:"mafia", phase:"over" })`), "Welche Wechsel Auflösungen sind (auch Stadt-Land-Fluss, nicht nach Neuladen)"); check(await ev(`__k.some(x => /^(aufloesung|volltreffer)$/.test(x))`), "Auflösung klingt: " + await ev(`__k.join()`));   // danach kommt manchmal noch die Posaune
  // Punkte zählen sichtbar hoch und landen auf dem echten Stand
  const pkt = `[...document.querySelectorAll("#scores .p[data-p]")].map(e => e.dataset.p + ":" + e.textContent).sort().join()`, echt = `V.guesses.map(p => p.id + ":" + (V.scores[p.id] || 0)).sort().join()`;
  check(await ev(`!!zaehlung && zaehlung.j === 0 && ${pkt} !== ${echt}`), "Vor dem Zählen steht der alte Stand");
  check(await bis(`!!document.querySelector("#scores .p.zaehlt")`, 3000), "Die Zahlen zählen sichtbar");
  check(await bis(`!zaehlung`, 4000) && await ev(`${pkt} === ${echt}`) && await ev(`/zaehl8/.test(__k.join()) && !/stumm|fuehrung|sig/.test(__k.join())`), "Fertig gezählt, in Runde 1 kein Führungsakzent: " + await ev(`__k.join()`));
  // Runde 2 mit Führungswechsel (Stand nachgestellt), mitten im Zählen neu zeichnen, dann abbrechen
  await ev(`__k.length = 0; window.__v = V; { const [x, y] = V.guesses.map(p => p.id), s = (a, b, phase) => ({ ...__v, round:1, phase, guesses:__v.guesses, scores:{ [x]:a, [y]:b } });
    V = s(5, 2, "guess"); render(); __k.length = 0; V = s(5, 9, "reveal"); render(); window.__y = y; } 0`);
  check(await bis(`zaehlung && zaehlung.j >= 2`, 3000) && await ev(`(render(), !!document.querySelector("#scores .p.zaehlt"))`), "Neuzeichnen stört das Zählen nicht");
  check(await bis(`document.querySelector("#scores .p.vorn")?.dataset.p === __y`, 3000) && await ev(`/zaehl2.*zaehl8,sig[0-9]+$/.test(__k.join())`), "Führungswechsel mit Akzent: " + await ev(`__k.join()`));
  // Urteil mitten im Zählen umgedreht: endet auf dem neuen Stand, ohne Akzent
  await ev(`__k.length = 0; { const [x, y] = V.guesses.map(p => p.id); V = { ...V, phase:"guess", round:2, scores:{ [x]:5, [y]:2 } }; render(); V = { ...V, phase:"reveal", scores:{ [x]:5, [y]:9 } }; render(); } 0`);
  await bis(`zaehlung && zaehlung.j >= 1`, 3000); await ev(`V = { ...V, scores:{ ...V.scores, [__y]:4 } }; render(); window.__vorn = false; 0`);
  check(await bis(`(__vorn ||= !!document.querySelector("#scores .p.vorn"), !zaehlung)`, 4000) && await ev(`!__vorn && document.querySelector('#scores .p[data-p="' + __y + '"]').textContent === "4"`), "Umgedrehtes Urteil: Zählen endet auf dem neuen Stand");
  await ev(`V = { ...V, scores:{ ...V.scores, [__y]:9 } }; render(); 0`);
  await ev(`V = { ...V, phase:"guess", round:2, guesses:V.guesses.map(p => ({ ...p, submitted:false })) }; render(); 0`);
  check(await ev(`!zaehlung && document.querySelector("#scores .p[data-p]").dataset.p === __y && document.querySelector("#scores .p[data-p]").textContent === "9"`), "Weiter vor dem Ende: sofort echter Stand, sortiert");
  await ev(`V = __v; render(); 0`);
  await ev(`__k.length = 0; host("finish")`); await bis(`V.phase === "end"`);
  const gleich = await ev(`V.ranking.at(-1).rank === 1`);
  if (!gleich){
    check(await ev(`document.querySelectorAll(":is(.podium,.podeste) .zu").length`) > 0 && await ev(`document.querySelector(".sieger").textContent === "Wer gewinnt?" && !document.querySelector(".siegKrone,.zu .avatar")`), "Sieger zuerst verdeckt");
    check(await ev(`V.feierAt > Date.now()`), "Handys warten auf die Siegerehrung");
    check(await bis(`ehrung && ehrung.ab === 1`, 7000) && await ev(`!document.querySelector(":is(.podium,.podeste) .zu") && /gewinnt|gewinnen|Geteilter Sieg/.test(document.querySelector(".sieger").textContent)`), "Danach alles sichtbar");
    check(!/stumm/.test(await ev(`__k.join()`)), "Siegerehrung: " + await ev(`__k.join()`));
  } else check(false, "ABBRUCH: alle gleich");
  await ev(`host("lobby")`); await bis(`!V.game`); check(await ev(`ehrung === null`), "Zurück in der Lobby: Fanfare aus");
  await ev(`klangAn = false; klangMelden(); __k.length = 0; host("start", { game:"sch", opts:{ mode:"solo", rounds:2, time:60, cats:[] } })`); await bis(`V.phase === "guess"`);
  await guess(0, 1); await sleep(300); await ev(`host("finish")`); await bis(`V.phase === "end"`);
  check(await ev(`!V.feierAt && !document.querySelector(":is(.podium,.podeste) .zu") && __k.every(x => /stumm/.test(x))`), "Effekte aus: still, Endstand sofort");
  // Wortbombe: echter Wecker, nach 30 s hektischer, dann der Knall
  await ev(`host("lobby")`); await bis(`!V.game`);
  await ev(`klangAn = true; host("start", { game:"wb", opts:{ goal:3, fuse:"lang", art:"teile" } })`); await bis(`V.game === "wb" && KLANG_WB.every(x => klangBufs[x])`);
  await sleep(1200);   // Zündsperre
  await ev(`__k.length = 0; host("next")`); await bis(`__k.length >= 4`);
  check(/^(wbtick[1-4],){3}wbtick[1-4]/.test(await ev(`__k.join()`)) && new Set((await ev(`__k.join()`)).split(",").slice(0, 4)).size === 4, "Wortbombe tickt mit vier Schlägen: " + await ev(`__k.join()`));
  await ev(`__k.length = 0; V.runAt -= 31000; 0`); await bis(`__k.length >= 2`); check(/wbheiss[1-4]$/.test(await ev(`__k.join()`)), "Nach 30 s hektischer: " + await ev(`__k.join()`));
  await ev(`__k.length = 0; V = { ...V, phase:"boom", boom:{} }; wbSync(); 0`); check(await ev(`__k.join()`) === "wbknall" && await ev(`!wbTickT`), "Knall klingt, Ticken aus");
  // Weitergeben klingt, während es tickt
  await ev(`host("lobby")`); await bis(`!V.game`); await ev(`host("start", { game:"wb", opts:{ goal:3, fuse:"lang", art:"teile" } })`); await bis(`V.game === "wb" && V.phase === "ready" && KLANG_EXTRA.wb.every(x => klangBufs[x])`);
  await sleep(1200); await ev(`host("next")`); await bis(`V.phase === "run"`); await sleep(1500); await ev(`__k.length = 0; host("wbPass")`);
  check(await bis(`__k.some(x => /^wbgeb[1-4]$/.test(x))`) && await bis(`__k.some(x => /^wbtick/.test(x))`), "Weitergeben klingt, das Ticken läuft weiter: " + await ev(`__k.join()`));
  // Stadt-Land-Fluss: Zeilen erscheinen mit ihrem Ton, der Host darf vorher weiter
  await ev(`host("lobby")`); await bis(`!V.game`); await ev(`host("start", { game:"slf", opts:{ rounds:3 } })`); await bis(`V.game === "slf" && KLANG_EXTRA.slf.every(x => klangBufs[x])`);
  await ev(`__k.length = 0; host("slfStop")`); await bis(`V.phase === "review"`); await sleep(300); const sicht = `[...document.querySelectorAll(".blaettern .punkt")].map(x => getComputedStyle(x).opacity > 0.9 ? 1 : 0).join("")`;
  check(await ev(`__k.join()`) === "zeit,zeile1,zeile2,zeile3,zeile4,zeile5" && await ev(sicht) === "00000", "Durchgehen: erst Gong, Zeilen noch verdeckt: " + await ev(`__k.join()`));
  await sleep(2150); check(/^1+0+$/.test(await ev(sicht)), "Mittendrin sind die ersten Zeilen da: " + await ev(sicht));
  await sleep(1900); check(await ev(sicht) === "11111", "Danach steht die ganze Tabelle");
  await ev(`host("next")`); await bis(`V.phase === "write"`); check(await ev(`zeilen.length === 0`), "Nächste Runde: keine Töne mehr offen");
  await ev(`klangAn = false; host("slfStop")`); await bis(`V.phase === "review"`); await sleep(200); check(await ev(sicht) === "11111", "Ohne Ton steht die Tabelle sofort da"); await ev(`klangAn = true; 0`);
  // Mafia: das Motiv spielt der Erzähler vor dem ersten Satz, nicht doppelt
  await ev(`host("lobby")`); await bis(`!V.game`); for (const name of ["Dea", "Eli"]) P.push((await post("join", { room, name })).token);
  // Reaktionen in der Lobby: Ton und Emoji am TV, Sperre pro Person, höchstens 3 zugleich, Dauerklick zählt einmal
  await ev(`__k.length = 0`);
  const rk = []; for (let i = 0; i < 5; i++) rk.push(await post("react", { room, token:P[0], e:"tusch" }));
  check(rk[0].ok && rk.slice(1).every(x => x.wait), "Dauerklick: nur die erste Reaktion zählt");
  check(await bis(`__k.includes("r-tusch") && document.querySelectorAll("#reaktTV .reakt").length === 1`) && await ev(`document.documentElement.scrollHeight <= innerHeight`), "TV: Ton und aufsteigendes Emoji, kein Scrollen");
  const r2 = [await post("react", { room, token:P[1], e:"lach" }), await post("react", { room, token:P[2], e:"schreck" }), await post("react", { room, token:P[3], e:"klatsch" })];
  check(r2[0].ok && r2[1].ok && r2[2].voll, "Höchstens 3 gleichzeitig am TV");
  check(await bis(`["r-lach", "r-schreck"].every(n => __k.includes(n)) && __k.filter(n => /^r-/.test(n)).length === 3`), "Jede Reaktion klingt genau einmal: " + await ev(`__k.join()`));
  check(await bis(`!V.reacts.length && !document.querySelector("#reaktTV .reakt")`, 4000), "Reaktionen verschwinden nach 2,5 s");
  await ev(`klangAn = true; klangLaden("mafia"); sfxLoad(); window.__fx = []; { const f = sfx; sfx = (k, a) => { const w = f(k, a); __fx.push(k + ":" + w); return w; }; } 0`); await bis(`sfxBufs["start-mafia"]`);
  await ev(`__k.length = 0; voiceOn = true; host("start", { game:"mafia", opts:{ rounds:1, time:120, extra:[] } })`); await bis(`V.game === "mafia"`);
  check((await post("react", { room, token:P[4], e:"klatsch" })).ok === false, "Reaktion bei Mafia gesperrt");
  check(await bis(`__fx.length > 0`, 27000) && await ev(`__fx.join()`) === "auftakt:2.9" && !await ev(`__k.includes("start")`), "Mafia: Auftakt vor dem Erzähler, nur einmal: " + await ev(`__fx.join() + " / " + __k.join()`));
  // Morgen: letzte Rolle „Augen zu“ → Pause → „Augen auf“ → Vögel → Neuigkeiten
  await bis(`sfxBufs.voegel && sfxBufs.voegel2`);
  const mo = await ev(`(async () => { const log = [], f0 = sfx, r0 = revealAt, t0 = ttsFetch;
    sfx = (k, a) => { log.push([k, a, a]); return 0; }; revealAt = (p, a, d) => log.push([p.t, a, a + d]);
    ttsFetch = () => Promise.resolve(actx.createBuffer(1, 2400, 24000));
    const S = { ...V, voice:"x", phase:"morning", nightMode:"eyes", night:1, step:null, steps:["sleep", "mafia", "det"], ghost:[], news:{ more:[] } }, v0 = V;
    V = S; const text = mafNarration(S); sagen(text, narrFxOf(S)); V = v0; await wait(300); stopNarr();
    sfx = f0; revealAt = r0; ttsFetch = t0; return JSON.stringify(log); })()`), ml = JSON.parse(mo || "[]");
  const vi = ml.findIndex(x => x[0] === "birds");
  check(vi === 2 && /Augen (zu|wieder zu)/.test(ml[0][0]) && /Augen auf/.test(ml[1][0]) && ml[1][1] - ml[0][2] > 1.5 && ml[2][1] >= ml[1][2] && ml[3] && ml[3][1] - ml[1][2] > 1.5,
    "Morgen: Augen zu, Pause, Augen auf, Vögel, Neuigkeiten: " + mo);
  check(!errs.length, "Keine Fehler auf der Seite " + errs.join(" | ").slice(0, 300)); done();
})().catch(e => { check(false, "ABBRUCH " + e.message); done(); });
