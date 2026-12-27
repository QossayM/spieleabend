// Passt alles zusammen? Alle Spiele außer Mafia (dafür mafton) mit echtem Fernseher und zwei echten Handys, dazu gesteuerte Mitspieler.
// Runde für Runde andere Lagen: alle richtig, keiner antwortet, alle falsch, gemischt. Geprüft: kaputte Texte, Einzahl/Mehrzahl,
// Lösung zu früh (Bild, Handy oder Ton), TV scrollt, Seitenfehler. Argumente wählen Spiele (sch leo act slf bluff who spy stn wb), PASST_LOG=1 zeigt alle Bildschirme.
const { spawn } = require("child_process"), path = require("path"), os = require("os");
const ALLE = ["wb", "sch", "leo", "act", "slf", "bluff", "who", "spy", "stn"], EIN = process.env.PASST_SPIEL, LOG = !!process.env.PASST_LOG;
const sleep = ms => new Promise(r => setTimeout(r, ms));
if (!EIN){
  const w = process.argv.slice(2).filter(x => ALLE.includes(x));
  const L = w.length ? w : ALLE; let next = 0, gut = 0, ges = 0, rot = false;      // höchstens fünf Browser zugleich
  const lauf = async () => { while (next < L.length){ const s = L[next++]; await new Promise(ok => { let o = ""; const k = spawn(process.execPath, [__filename], { env:{ ...process.env, PASST_SPIEL:s } });
    k.stdout.on("data", d => o += d); k.stderr.on("data", d => o += d); k.on("close", c => { const m = o.match(/(\d+)\/(\d+) bestanden/) || [0, 0, 1]; gut += +m[1]; ges += +m[2]; rot = rot || !!c; console.log(o.replace(/\n\d+\/\d+ bestanden\s*$/, "")); ok(); }); }); } };
  Promise.all(Array.from({ length:5 }, lauf)).then(() => { console.log("\n" + gut + "/" + ges + " bestanden"); process.exit(rot ? 1 : 0); });
  return;
}
const NR = ALLE.indexOf(EIN), SP = 3051 + NR, PORT = 9361 + NR, B = "http://localhost:" + SP, S = path.join(process.env.TMPDIR || os.tmpdir(), "spieleabend-tests");
const daten = f => require("../data/" + f + ".json");
let gut = 0, bad = 0; const check = (c, m) => { c ? gut++ : bad++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"", GEMINI_API_KEY:"", GROQ_API_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + path.join(S, "chrome-passt-" + EIN),
  "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--hide-scrollbars", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio:"ignore" });
const done = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${gut}/${gut + bad} bestanden`); process.exit(bad ? 1 : 0); };
let wo = ""; setTimeout(() => { check(false, "ABBRUCH: zu lange (" + wo + ")"); done(); }, 110000);
const post = async (p, d) => (await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) })).json().catch(() => ({}));
function sse(q){ const st = { v:null }; fetch(B + "/events?" + new URLSearchParams(q)).then(async r => { const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
  for (;;){ const { value, done } = await rd.read(); if (done) break; b += d.decode(value, { stream:true }); let i;
    while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), m = blk.match(/^data: (.*)$/m); b = b.slice(i + 2); if (m && !/^event:/m.test(blk)) st.v = JSON.parse(m[1]); } } }).catch(() => {}); return st; }
async function tab(url, w, h, mobile){
  const t = await (await fetch(`http://localhost:${PORT}/json/new?about:blank`, { method:"PUT" })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } if (d.method === "Runtime.exceptionThrown") errs.push((d.params.exceptionDetails.exception?.description || "?").slice(0, 300)); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd("Runtime.enable"); await cmd("Page.enable"); await cmd("Emulation.setDeviceMetricsOverride", { width:w, height:h, deviceScaleFactor:1, mobile:!!mobile });
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const bis = async (e, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms){ try { if (await ev(e)) return true; } catch(x){} await sleep(50); } return false; };
  await cmd("Page.navigate", { url }); await bis(`document.readyState === "complete" && typeof V !== "undefined"`);
  const bild = async name => { if (!process.env.PASST_BILD) return; const r = await cmd("Page.captureScreenshot", { format:"png" }); require("fs").writeFileSync(path.join(process.env.PASST_BILD, name + ".png"), Buffer.from(r.result.data, "base64")); };
  return { ev, bis, errs, bild };
}
// Sichtbarer Text samt Zeit; Uhren zählen nicht als neuer Bildschirm
const SPION = `window.__log = []; { let alt = ""; setInterval(() => { if (!V) return; const t = document.body.innerText.replace(/\\s*\\n\\s*/g, " / ").replace(/[ \\t]+/g, " "), k = t.replace(/\\d+/g, "#");
  const de = document.documentElement; if (de.scrollHeight > innerHeight + 1 && document.getElementById("stage") && !window.__scroll) window.__scroll = V.game + "/" + V.phase + " " + de.scrollHeight + ">" + innerHeight + " " + [...document.querySelectorAll("body *")].filter(e => e.getBoundingClientRect().bottom > innerHeight + 1).slice(0, 4).map(e => e.className || e.tagName).join(",");
  if (k !== alt){ alt = k; __log.push({ art:"bild", von:Date.now(), ph:V.phase || "lobby", r:V.round, t }); } }, 40); } 0`;
const TON = `{ const k0 = klang; klang = (n, a, v) => { __log.push({ art:"ton", von:Date.now() + (a || 0) * 1000, ph:V.phase, r:V.round, t:n }); return k0(n, a, v); }; } 0`;
(async () => {
  for (let i = 0; i < 60; i++){ try { await fetch(`http://localhost:${PORT}/json/version`); await fetch(B + "/host"); break; } catch(e){ await sleep(200); } }
  const tv = await tab(B + "/host", 1280, 720); await tv.bis(`!!V && !!H`);
  await tv.ev(`audioCtx(); klangLaden(); 0`); await tv.bis(`klangHoerbar() && klangBufs.start`);
  const { room, hostToken } = JSON.parse(await tv.ev(`JSON.stringify(H)`)), P = [];
  for (const name of ["Maximilian-Alexander", "Zoë", "Ali", "Bea"]){ const j = await post("join", { room, name }); P.push({ name, token:j.token, s:sse({ room, token:j.token }) }); }
  const hs = sse({ room, host:hostToken }), V = () => hs.v, me = p => p.s.v, id = p => me(p).you.id, act = (p, d, x) => post("act", { room, token:p.token, do:d, ...x }), host = (d, x) => post("host", { room, hostToken, do:d, ...x });
  const handy = [];
  for (const p of P.slice(0, 2)){ const h = await tab(B + "/", 390, 844, true); await h.ev(`localStorage.setItem("spieleabend-room", JSON.stringify("${room}")); localStorage.setItem("spieleabend-token-${room}", JSON.stringify("${p.token}")); location.href = "/?r=${room}"; 0`); await sleep(300); await h.bis(`V && V.you`); handy.push(h); }
  await tv.ev(SPION); await tv.ev(TON); for (const h of handy) await h.ev(SPION);
  const bis = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms){ try { if (fn()) return true; } catch(e){} await sleep(40); } return false; };
  const ph = (p, ms) => { wo = "warte auf " + p; return bis(() => V().phase === p, ms); };
  const loes = [];                                                  // { r, texte, frei } = was vor der Auflösung nirgends stehen darf
  const team = t => P.filter(p => me(p).you.team === t);
  const start = async opts => { await tv.ev(`host("start", { game:"${EIN}", opts:${JSON.stringify(opts)} })`); await bis(() => V().game === EIN && P.every(p => me(p).game === EIN)); };
  const LESEN = 2600;
  const SPIEL = {
    async sch(){ await start({ mode:"solo", time:60, rounds:5, cats:[] });
      for (let r = 0; r < 5; r++){ await ph("guess"); const Q = daten("schaetz").find(x => x[0] === V().q.text); loes.push({ r, t:[Q[4]], frei:"reveal" }); await sleep(700);
        const w = [[Q[1], Q[1], Q[1], Q[1]], [], [Q[1] * 50 + 9, Q[1] * 60 + 9, Q[1] * 50 + 9, Q[1] * 70 + 9], [Q[1], Q[1] * 3 + 5], [1, 2, 3, 0.5]][r];
        for (let i = 0; i < w.length; i++){ await act(P[i], "guess", { value:w[i] }); await sleep(200); } if (w.length < 4) await host("reveal"); await ph("reveal"); await sleep(LESEN); if (r === 0 || r === 3){ await tv.bild("sch-tv" + r); await handy[0].bild("sch-handy" + r); } await host("next"); } },
    async leo(){ await start({ board:"kurz", cats:[] });
      const alles = daten("leopardy").pool.flatMap(c => c.lv.flat());
      for (let r = 0; r < 5; r++){ await ph("board"); await sleep(900); const t = V().turn; await act(team(t)[0], "pick", { ci:r, lv:[1, 3, 5, 7][r % 4] }); await ph("all"); const Q = alles.find(x => x[0] === V().cur.q); loes.push({ r, von:Date.now(), t:[Q[2]], frei:"result" }); await sleep(700);
        const o = team(1 - t)[0];
        if (r === 0) await act(team(t)[0], "answer", { text:Q[1] });
        else if (r === 1) { await host("reveal"); }
        else { await act(team(t)[1] || team(t)[0], "answer", { text:"Quatsch" }); await bis(() => V().phase !== "all" || V().cur.stage === "steal"); await sleep(800); await act(o, "answer", { text:r === 2 ? Q[1] : "Auch Quatsch" }); }
        if (!await ph("result", 3000)) await host("reveal"); await ph("result"); await sleep(LESEN); await host("next"); }
      await sleep(600); await host("finish"); },
    async act(){ await start({ modes:["say", "mime", "draw"], time:60, goal:20, all:"an" });
      for (let r = 0; r < 4; r++){ await ph("who"); await sleep(600); const e = team(V().turn)[0]; await act(e, "claim"); await ph("choose"); await sleep(500); await act(e, "diff", { level:r % 3 + 1 }); await ph("ready"); await sleep(600); await act(e, "go"); await ph("run"); loes.push({ r, von:Date.now(), t:[me(e).word], frei:"result", nurTV:true }); await sleep(600);
        for (let k = 0; k < [2, 0, 1, 1][r]; k++){ await act(e, "got", { wn:me(e).wn, team:V().turn }); await sleep(400); } if (r === 2) { await act(e, "skip", { wn:me(e).wn }); await sleep(300); }
        await host("actEnd"); await ph("result"); await sleep(LESEN); await host("next"); }
      await sleep(600); await host("finish"); },
    async slf(){ await start({ rounds:3 });
      for (let r = 0; r < 3; r++){ await ph("write"); await sleep(900); const L = V().letter;
        if (r !== 1) for (let c = 0; c < V().cats.length; c++) for (let i = 0; i < P.length; i++) if (r === 2 || (i + c) % 3) await act(P[i], "slfAns", { ci:c, text:r === 2 ? L + "abcx" : L + "wort" + i });
        await sleep(400); await host("slfStop"); await ph("review"); await sleep(6500); await host("next"); } },
    async bluff(){ await start({ rounds:5 });
      for (let r = 0; r < 5; r++){ await ph("write"); await bis(() => V().round === r); const Q = daten("bluff").find(x => x[0] === V().q); loes.push({ r, t:[Q[3]], frei:"reveal" }); await sleep(600);
        if (r !== 1) for (let i = 0; i < 4; i++) await act(P[i], "lie", { text:r === 2 ? "Dieselbe Lüge" : "Erfundene Antwort " + i });
        if (V().phase === "write") { await sleep(300); if (V().phase === "write") await host("reveal"); } await ph("vote"); await sleep(700);
        for (const p of P){ const o = me(p).opts, n = s => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, ""), w = o.find(x => n(x.text) === n(Q[1])), f = o.filter(x => x !== w && !x.mine);
          if (r === 1) continue; const z = r === 0 ? w : f[0] || w; if (z) await act(p, "vote", { id:z.id }); }
        await sleep(300); if (V().phase === "vote") await host("reveal"); await ph("reveal"); if (r === 3 && process.env.PASST_BILD) { await tv.bis(`document.querySelector("#scores .p.vorn")`, 4000); await sleep(150); await tv.bild("bluff-fuehrung"); } await sleep(LESEN + 400); await host("next"); } },
    async who(){ await start({ rounds:5, tempo:0 });
      for (let r = 0; r < 5; r++){ await ph("hints"); await bis(() => V().round === r); const W = daten("werbinich").find(x => x.h[0] === V().hints[0]); loes.push({ r, t:[W.a], frei:"reveal" }); await sleep(600);
        if (r === 0) for (const p of P){ await act(p, "whoGuess", { text:W.a }); await sleep(250); }
        else if (r === 1){ for (let k = 0; k < 4; k++){ await host("next"); await sleep(350); } await host("next"); await sleep(200); if (V().phase === "hints") await host("reveal"); }
        else if (r === 2){ for (let k = 0; k < 5; k++){ for (const p of P) await act(p, "whoGuess", { text:"Falsch " + k }); await sleep(350); if (V().phase !== "hints") break; await host("next"); await sleep(200); } if (V().phase === "hints") await host("reveal"); }
        else { await act(P[1], "whoGuess", { text:W.a }); await act(P[2], "whoGuess", { text:"Quatsch" }); await sleep(500); await host("next"); await sleep(400); await host("reveal"); }
        await ph("reveal"); await sleep(LESEN); await host("next"); } },
    async spy(){ await start({ rounds:5, time:180 });
      for (let r = 0; r < 5; r++){ await ph("talk"); await bis(() => V().round === r && P.every(p => me(p).round === r && me(p).mine)); const s = P.find(p => me(p).mine.spy), rest = P.filter(p => p !== s), ort = me(rest[0]).mine.place; loes.push({ r, t:[s.name + " war der Spion", s.name + " ist der Spion"], frei:"last" }); await sleep(900);
        if (r === 0) await act(s, "spyGuess", { place:ort });
        else if (r === 1) await act(s, "spyGuess", { place:V().places.find(x => x !== ort) });
        else { for (const p of P) if (V().phase === "talk"){ await act(p, "spyReady"); await sleep(150); } await ph("vote"); await sleep(600);
          for (const p of P) await act(p, "spyVote", { id:id(r === 2 ? (p === rest[0] ? rest[1] : rest[0]) : p === s ? rest[0] : s) });
          if (r > 2){ await ph("last"); await sleep(900); await act(s, "spyGuess", { place:r === 3 ? ort : V().places.find(x => x !== ort) }); } }
        await ph("reveal"); await sleep(LESEN); await host("next"); } },
    async stn(){ await start({ tempo:0 }); await ph("write"); await sleep(700); const F = {}, N = ["Albert Einstein", "Shakira", "Pumuckl", "Batman"];
      for (let i = 0; i < 4; i++){ const z = me(P[i]).mine.target; F[z] = N[i]; await act(P[i], "stnWrite", { text:N[i] }); await sleep(250); } await ph("play"); await sleep(700);
      for (let k = 0; k < 14 && V().phase === "play"; k++){ const p = P.find(x => x.name === V().turnName); if (k === 0) await act(p, "stnNo", { n:V().turnN }); else await act(p, "stnGuess", { text:k === 1 || k === 4 ? "Falscher Tipp" : F[p.name] }); await sleep(900); }
      await ph("reveal"); await sleep(LESEN); await host("next"); },
    async wb(){ await start({ goal:3, fuse:"kurz", art:"mix" }); let n = 0;
      while (V().phase !== "end" && n < 2){ await ph("ready"); await sleep(1100); await act(P.find(p => id(p) === V().holder.id), "wbPass"); if (!await ph("run", 4000)) throw new Error("Zündet nicht: " + JSON.stringify({ phase:V().phase, h:V().holder })); let i = 0;
        while (V().phase === "run"){ await sleep(n % 2 ? 900 : 1700); if (V().phase !== "run") break; if (i > 5) continue; const h = P.find(p => id(p) === V().holder.id); if (i++ === 2){ const g = P.find(p => me(p).canObject); if (g) await act(g, "wbObject"); } else await act(h, "wbPass"); }
        await ph("boom"); n++; await sleep(LESEN); await host("next"); await sleep(200); } if (V().phase !== "end") await host("finish"); }
  };
  await SPIEL[EIN](); const zuEnde = await ph("end", 4000); await sleep(EIN === "end" ? 0 : 8500);
  const lesen = async (h, wer) => JSON.parse(await h.ev(`JSON.stringify(__log)`)).map(x => ({ ...x, wer }));
  const log = [...await lesen(tv, "TV"), ...await lesen(handy[0], "H1"), ...await lesen(handy[1], "H2")].sort((a, b) => a.von - b.von), t0 = log[0].von;
  console.log(EIN); if (LOG) for (const l of log) console.log("   ", ((l.von - t0) / 1000).toFixed(2).padStart(6), l.wer, l.ph + (l.r != null ? "#" + l.r : ""), l.art === "ton" ? "♪ " + l.t : l.t);
  const bild = log.filter(l => l.art === "bild"), funde = new Set();
  for (const l of bild){
    const m = l.t.match(/undefined|NaN|\bnull\b|\[object|<\/?\w+>|Infinity|\?\?/); if (m) funde.add("kaputter Text „" + m[0] + "“ " + l.wer + " " + l.ph + ": " + l.t.slice(Math.max(0, m.index - 40), m.index + 40));
    const e = l.t.match(/(^|[^\d.,:\/+×-])\+?1 (Punkte|Stimmen|Tipps|Personen|Runden|Sekunden|Begriffe|Wörter|Teams|Antworten|Hinweise|Plätze|Leute|Felder)\b/); if (e) funde.add("Einzahl „" + e[0].trim() + "“ " + l.wer + " " + l.ph + ": " + l.t.slice(Math.max(0, e.index - 30), e.index + 40));
    const d = l.t.match(/ [.!?;](?= |$)|,,|\.\.(?!\.)(?<!\.\.\.)|\( ?\)|„“/); if (d) funde.add("Satzzeichen „" + d[0] + "“ " + l.wer + " " + l.ph + ": " + l.t.slice(Math.max(0, d.index - 40), d.index + 30)); }
  check(!funde.size, "Texte heil" + [...funde].map(x => "\n      " + x).join(""));
  const frueh = new Set(), norm = s => String(s).toLowerCase();
  loes.forEach((x, i) => { for (const t of x.t){ if (!t || t.length < 4) continue; const bisZeit = (loes[i + 1] || {}).von || Infinity;
    const auf = {}; for (const l of bild) if (x.von && l.von >= x.von && ["reveal", "result"].includes(l.ph)) auf[l.wer] = Math.min(auf[l.wer] || Infinity, l.von);
    for (const l of bild) if (!(l.von > auf[l.wer]) && (x.von ? l.von >= x.von && l.von < bisZeit : l.r === x.r) && !(x.nurTV && l.wer !== "TV") && !["reveal", "result", "end", x.frei].includes(l.ph) && norm(l.t).includes(norm(t))) frueh.add(l.wer + " " + l.ph + " Runde " + (x.r + 1) + ": " + t); } });
  check(!frueh.size, "Lösung nirgends zu früh" + [...frueh].map(x => "\n      " + x).join(""));
  check(!await tv.ev(`window.__scroll || ""`), "Fernseher scrollt nie " + await tv.ev(`window.__scroll || ""`));
  check(zuEnde, "Spiel kommt zum Ende (" + V().phase + ")");
  const errs = [tv, ...handy].flatMap(h => h.errs); check(!errs.length, "Keine Seitenfehler " + errs.join(" | ").slice(0, 400)); done();
})().catch(e => { check(false, "ABBRUCH " + e.stack.slice(0, 400)); done(); });
