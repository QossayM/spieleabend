// Mafia: Passt der Ton zum Erzähler? Echte Partien am echten Fernseher-Bildschirm, jeder Satz, Ton, Musik- und Bildwechsel mit Uhrzeit.
// Die Stimme ist stumm (Stille passender Länge), alles andere läuft wie im Spiel. MAFTON_LOG=1 zeigt den ganzen Ablauf.
const { spawn } = require("child_process"), path = require("path"), os = require("os");
const S = path.join(process.env.TMPDIR || os.tmpdir(), "spieleabend-tests"), NR = process.env.MAFTON_NR, SP = 3041 + (+NR || 0), PORT = 9341 + (+NR || 0), B = "http://localhost:" + SP, LOG = !!process.env.MAFTON_LOG;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let gut = 0, bad = 0; const check = (c, m) => { c ? gut++ : bad++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
// Ohne MAFTON_NR: alle Partien gleichzeitig, jede in eigenem Prozess mit eigenem Server und Browser
if (NR === undefined){
  Promise.all([0, 1, 2, 3, 4, 5].map(i => new Promise(ok => { let o = ""; const k = spawn(process.execPath, [__filename], { env:{ ...process.env, MAFTON_NR:i } });
    k.stdout.on("data", d => o += d); k.stderr.on("data", d => o += d); k.on("close", c => ok({ o, c })); }))).then(l => {
    l.forEach(x => console.log(x.o.replace(/\n\d+\/\d+ bestanden\s*$/, ""))); const z = l.map(x => (x.o.match(/(\d+)\/(\d+) bestanden/) || [0, 0, 1]).slice(1).map(Number));
    console.log("\n" + z.reduce((s, x) => s + x[0], 0) + "/" + z.reduce((s, x) => s + x[1], 0) + " bestanden"); process.exit(l.some(x => x.c) ? 1 : 0); });
  return;
}
const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + path.join(S, "chrome-mafton-" + process.pid),
  "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--mute-audio", "--window-size=1280,720", "about:blank"], { stdio:"ignore" });
const done = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${gut}/${gut + bad} bestanden`); process.exit(bad ? 1 : 0); };
let stand = async () => ""; setTimeout(async () => { check(false, "ABBRUCH: zu lange " + await Promise.race([stand(), sleep(1000)])); done(); }, 100000);
const post = async (p, d) => (await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) })).json();
function sse(q, cb){ const st = { v:null }, ac = new AbortController(); st.zu = () => ac.abort(); fetch(B + "/events?" + new URLSearchParams(q), { signal:ac.signal }).then(async r => { const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
  for (;;){ const { value, done } = await rd.read(); if (done) break; b += d.decode(value, { stream:true }); let i;
    while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), m = blk.match(/^data: (.*)$/m); b = b.slice(i + 2); if (m && !/^event:/m.test(blk)){ st.v = JSON.parse(m[1]); cb && cb(st.v); } } } }).catch(() => {}); return st; }
const NAMEN = ["Alibert", "Beatrix", "Cemal", "Danuta", "Emrecan", "Fatmagul", "Gregor", "Hilde"];
// Mitschreiben am Fernseher. Zeiten in Millisekunden (Date.now), auch für vorausgeplante Töne.
const SPION = `window.__log = []; { const uhr = a => Date.now() + (a - actx.currentTime) * 1000, L = (art, text, von, bis) => __log.push({ art, text, von, bis:bis || von });
  const s0 = sfx; sfx = (k, a) => { const w = s0(k, a); if (k !== "tick" && k !== "tock") L("ton", k, a ? uhr(a) : Date.now()); return w; };
  const st0 = stopNarr; stopNarr = () => { const j = Date.now(); __log = __log.filter(l => !(["satz", "marke"].includes(l.art) || l.art === "ton" && !/^ende/.test(l.text)) || l.von <= j); return st0(); };   // Geplantes, das abgebrochen wurde
  const r0 = revealAt; revealAt = (p, a, d, my, n) => { L("satz", p.t, uhr(a), uhr(a + d)); (p.rv || []).forEach(x => __log.push({ art:"marke", text:String(x.s), von:uhr(a + d * x.f), bis:0 })); return r0(p, a, d, my, n); };
  const k0 = klang; klang = (n, a, v) => { L("ton", n, Date.now() + (a || 0) * 1000); return k0(n, a, v); };
  let mu = "", bild = ""; setInterval(() => { const m = musJetzt ? musJetzt.name : ""; if (m !== mu){ mu = m; L("musik", m, Date.now()); }
    const b = document.getElementById("stage").innerText.replace(/\\d+/g, "").replace(/\\s+/g, " ").slice(0, 160); if (b !== bild){ bild = b; L("bild", b, Date.now()); } }, 25); }
  { const n0 = narrate; narrate = () => { if ([V.code, V.round, V.phase, V.night, V.step].join("|") !== narrKey && V.game === "mafia") __log.push({ art:"phase", text:V.phase + (V.step ? "/" + V.step : ""), von:Date.now(), bis:0 }); return n0(); }; } 0`;
const STIMME = { paket:`pocket.state = "ready"; localFetch = t => Promise.resolve(actx.createBuffer(1, Math.round(24000 * Math.max(0.5, t.length * 0.02)), 24000)); 0`,
  browser:`window.SpeechSynthesisUtterance = function(t){ this.text = t; }; Object.defineProperty(window, "speechSynthesis", { value:{ getVoices:() => [{ lang:"de-DE", name:"x" }], cancel(){ clearTimeout(this.z); }, speak(u){ const d = Math.max(300, u.text.length * 20); if (u.text.trim()) __log.push({ art:"satz", text:u.text, von:Date.now(), bis:Date.now() + d }); this.z = setTimeout(() => u.onend && u.onend(), d); } } }); 0` };
(async () => {
  let pages; for (let i = 0; i < 40 && !pages; i++){ await sleep(250); try { pages = await (await fetch(`http://localhost:${PORT}/json/list`)).json(); } catch(e){} }
  const ws = new WebSocket(pages.find(p => p.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description || "?"); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const bis = async (e, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms){ if (await ev(e)) return true; await sleep(40); } return false; };
  stand = () => ev(`JSON.stringify({ phase:V && V.phase, step:V && V.step, narrating:V && V.narrating, log:(window.__log || []).slice(-6) })`);
  await cmd("Runtime.enable"); await cmd("Page.enable");

  async function partie(titel, { stimme = "paket", leute = 6, extra = [], night = "eyes", spiel }){
    console.log(titel);
    await cmd("Page.navigate", { url:"about:blank" }); await sleep(200);
    await cmd("Page.navigate", { url:B + "/host" }); await bis(`document.readyState === "complete" && typeof V !== "undefined" && !!V && typeof musikSync !== "undefined"`);
    await ev(`localStorage.clear(); voiceOn = true; musicOn = true; audioCtx(); sfxLoad(); klangLaden("mafia"); 0`);
    await bis(`sfxBufs.voegel && sfxBufs.voegel2 && sfxBufs.schuss && sfxBufs.trommel && klangBufs["ende-stadt"]`);
    await ev(`["nacht", "urteil", "denken", "denken2", "denken3", "lobby", "lobby2", "lobby3"].forEach(musikLaden); 0`); await bis(`["nacht", "urteil", "denken", "denken2", "denken3", "lobby", "lobby2", "lobby3"].every(x => musBufs[x])`, 20000);
    await ev(SPION); await ev(STIMME[stimme]);
    const room = await ev(`H.room`), handy = [], P = [];
    for (const name of NAMEN.slice(0, leute)){ const j = await post("join", { room, name }); const p = { name, token:j.token };
      p.s = sse({ room, token:j.token }, v => { const t = v.game === "mafia" ? JSON.stringify({ ph:v.phase, n:v.news, v:v.verdict, h:v.hunt && v.hunt.target, w:v.winner, hold:v.hold }) : ""; if (t !== p.alt){ p.alt = t; handy.push({ von:Date.now(), text:t }); } }); P.push(p); }
    await bis(`V.teams.flatMap(t => t.members).filter(m => m.online).length === ${leute}`);
    const act = (p, d, x) => post("act", { room, token:p.token, do:d, ...x }), id = p => p.s.v.you.id, rolle = r => P.filter(p => p.s.v.mine && p.s.v.mine.role === r);
    await ev(`host("start", { game:"mafia", opts:{ rounds:1, time:120, extra:${JSON.stringify(extra)}, night:"${night}" } })`);
    await bis(`V.game === "mafia" && V.phase === "roles"`, 25000); await sleep(300);
    const R = {}; P.forEach(p => { p.rolle = p.s.v.mine.role; (R[p.rolle] = R[p.rolle] || []).push(p); }); R.stadt = P.filter(p => !["mafia", "boss"].includes(p.rolle)); R.boese = P.filter(p => !R.stadt.includes(p));
    const weiter = () => ev(`host("next")`), fertig = (ms = 60000) => bis(`!V.narrating && (V.phase === "night" || mafiaFreigabe() === 9)`, ms), phase = (p, ms = 60000) => bis(`V.phase === "${p}"`, ms);
    const nacht = async tun => {        // jede Rolle: Ansage ausreden lassen, tippen, weiter
      for (let i = 0; i < 14; i++){ const st = await ev(`V.phase === "night" ? V.step || "alle" : ""`); if (!st) return; await fertig(); await sleep(60); if (tun[st]) for (const [p, d, x] of tun[st]()) await act(p, d, x); await sleep(60); await weiter(); await bis(`V.phase !== "night" || (V.step || "alle") !== "${st}"`, 5000); } };
    const wahl = async ziel => { await phase("day"); await fertig(); await weiter(); await phase("vote"); await fertig(); await sleep(400); for (const p of P) await act(p, "mafVote", { id:!ziel || p === ziel ? "skip" : id(ziel) }); await sleep(100); if (await ev(`V.phase === "vote"`)) await weiter(); await bis(`V.phase !== "vote"`); };
    await weiter(); await phase("night");
    await spiel({ R, P, act, id, weiter, fertig, phase, nacht, wahl }); await fertig();
    if (await ev(`V.phase === "over"`)) await bis(`__log.some(l => /^ende-/.test(l.text))`, 45000); await sleep(300);
    const log = JSON.parse(await ev(`JSON.stringify(__log)`)).concat(handy.map(h => ({ art:"handy", text:h.text, von:h.von, bis:h.von }))).sort((a, b) => a.von - b.von), t0 = log[0].von;
    P.forEach(p => p.s.zu());
    if (LOG) log.forEach(l => console.log("   ", ((l.von - t0) / 1000).toFixed(2).padStart(7), l.art.padEnd(6), l.text.slice(0, 150)));
    regeln(log, titel, stimme, night);
  }
  // Was gelten muss, in jeder Phase
  function regeln(log, titel, stimme, night){
    const ph = log.filter(l => l.art === "phase"), teil = i => log.filter(l => l.von >= ph[i].von - 5 && (i + 1 >= ph.length || l.von < ph[i + 1].von - 5)), f = [];
    const T = 260;                                                    // so viel früher darf etwas kommen (Marken lösen 150 ms vorher aus)
    let morgen = 0;
    ph.forEach((p, i) => {
      const L = teil(i), s = L.filter(l => l.art === "satz"), ton = L.filter(l => l.art === "ton"), mk = x => (L.find(l => l.art === "marke" && l.text === String(x)) || {}).von, wo = p.text + " (#" + i + ")";
      const mu = L.filter(l => l.art === "musik"), gruss = s.find(x => /Augen auf/i.test(x.text) && !/^(Mafia|Detektiv|Do[ck]|Vigilante)/.test(x.text)), voegel = ton.find(x => x.text === "birds");
      if (!s.length && i) f.push(wo + ": kein Satz");
      if (p.text === "morning" || voegel){ morgen++;
        if (!voegel || !gruss) f.push(wo + ": Vögel oder Gruß fehlen");
        else { const danach = s.find(x => x.von > gruss.von);
          if (voegel.von < gruss.bis - 50) f.push(wo + ": Vögel " + Math.round(gruss.bis - voegel.von) + " ms vor Ende von „Augen auf“");
          if (danach && danach.von - gruss.bis < 1500) f.push(wo + ": Neuigkeiten ohne Pause nach „Augen auf“");
          if (night === "eyes" && stimme === "paket" && s[0] !== gruss && !(gruss.von - s[s.indexOf(gruss) - 1].bis > 1500)) f.push(wo + ": keine Pause vor „Augen auf“");
          for (const m of mu) if (m.text !== "nacht" && m.von < gruss.von - T) f.push(wo + ": Musik „" + m.text + "“ " + Math.round(gruss.von - m.von) + " ms vor dem Morgengruß"); } }
      if (/^over/.test(p.text)){ const sieg = stimme === "paket" ? mk(3) : p.von; const ende = ton.find(x => /^ende-/.test(x.text)), letzter = Math.max(...s.map(x => x.bis));
        if (!sieg) f.push(wo + ": Sieger-Marke fehlt");
        for (const m of mu) if (m.text === "lobby" && m.von < sieg - T) f.push(wo + ": Schlussmusik " + Math.round(sieg - m.von) + " ms, bevor der Sieger genannt wird");
        if (!ende) f.push(wo + ": Schlussklang fehlt"); else if (ende.von < letzter - 50) f.push(wo + ": Schlussklang redet dazwischen");
        for (const b of L.filter(l => l.art === "bild")) if (/gewinnt/.test(b.text) && b.von < sieg - T) f.push(wo + ": Bild zeigt den Sieger zu früh");
        for (const h of L.filter(l => l.art === "handy")) if (JSON.parse(h.text || "{}").w && h.von < sieg - T) f.push(wo + ": Handy zeigt den Sieger zu früh");
        if (voegel) for (const b of L.filter(l => l.art === "bild")) if (/Stadt hat entschieden/.test(b.text)) f.push(wo + ": Bild sagt „Die Stadt hat entschieden“, obwohl es Morgen ist"); }
      const schon = p.text === "over" && i > 0 && ph[i - 1].text === "hunt/shot";   // Schuss ist schon angesagt: jetzt nur noch der Sieger
      if (schon && (mk(1) || ton.some(x => x.text === "shot"))) f.push(wo + ": Schuss wird zweimal angesagt");
      if (!schon && /^(morning|verdict|over|hunt\/shot)/.test(p.text) && stimme === "paket"){ const a = mk(1);
        if (!a) f.push(wo + ": Marke fehlt");
        for (const h of L.filter(l => l.art === "handy" && l.text)){ const o = JSON.parse(h.text), da = p.text === "morning" ? o.ph === "morning" && o.n : p.text === "verdict" ? o.v : /^hunt/.test(p.text) ? o.h : null; if (da && h.von < a - T) f.push(wo + ": Handy " + Math.round(a - h.von) + " ms vor dem Erzähler"); }
        for (const b of L.filter(l => l.art === "bild")) if (/ war |Niemand|niemand/.test(b.text) && b.von < a - T && b.von > p.von + 100) f.push(wo + ": Bild " + Math.round(a - b.von) + " ms vor dem Erzähler"); }
      for (const x of ton.filter(x => x.text === "shot")){ const naechster = s.find(y => y.von > x.von), laeuft = s.find(y => y.von < x.von - 20 && y.bis > x.von + 100);
        if (laeuft) f.push(wo + ": Schuss mitten im Satz „" + laeuft.text.slice(0, 40) + "“"); if (!naechster) f.push(wo + ": Schuss ohne folgenden Satz"); }
      const tr = ton.find(x => x.text === "drum"); if (tr && s[0] && !(s[0].von - tr.von > 1500)) f.push(wo + ": Trommelwirbel nicht vor dem Urteil");
      if (/^verdict/.test(p.text) && !tr) f.push(wo + ": Trommelwirbel fehlt");
    });
    check(!f.length, titel + ": " + ph.map(p => p.text).join(" → ") + (f.length ? "\n      " + [...new Set(f)].join("\n      ") : "")); return morgen;
  }

  const PARTIEN = [
  () => partie("Opfer + Schuss, Wahl, tote Rolle zuletzt, Ende in der Nacht", { leute:7, extra:["vig"], spiel:async ({ R, id, fertig, weiter, phase, nacht, wahl }) => {
    const c = R.cit.slice(), b = R.boese, v = R.vig[0];
    await nacht({ mafia:() => b.map(m => [m, "mafAct", { id:id(v) }]), vig:() => [[v, "mafAct", { id:id(R.det[0]) }]] });
    await phase("morning"); await fertig(); await weiter(); await wahl(null); await fertig(); await weiter(); await phase("night");
    await nacht({ mafia:() => b.map(m => [m, "mafAct", { id:id(R.doc[0]) }]) }); } }),
  () => partie("Arzt rettet, Stadt wählt die Mafia raus", { leute:4, spiel:async ({ R, id, fertig, weiter, phase, nacht, wahl }) => {
    await nacht({ mafia:() => R.boese.map(m => [m, "mafAct", { id:id(R.cit[0]) }]), doc:() => [[R.doc[0], "mafAct", { id:id(R.cit[0]) }]] });
    await phase("morning"); await fertig(); await weiter(); await wahl(R.boese[0]); } }),
  () => partie("Mujahid stirbt nachts und nimmt jemanden mit", { leute:6, extra:["hunter"], spiel:async ({ R, id, act, fertig, weiter, phase, nacht }) => {
    await nacht({ mafia:() => R.boese.map(m => [m, "mafAct", { id:id(R.hunter[0]) }]) });
    await phase("morning"); await fertig(); await weiter(); await phase("hunt"); await fertig(); await act(R.hunter[0], "mafShoot", { id:id(R.boese[0]) }); await sleep(300); await fertig(); await weiter(); await phase("day"); } }),
  () => partie("Mujahid wird rausgewählt, sein Schuss beendet das Spiel", { leute:6, extra:["hunter"], spiel:async ({ R, id, act, fertig, weiter, phase, nacht, wahl }) => {
    await nacht({ mafia:() => R.boese.map(m => [m, "mafAct", { id:id(R.cit[0]) }]) });
    await phase("morning"); await fertig(); await weiter(); await wahl(R.hunter[0]); await fertig(); await weiter(); await phase("hunt"); await fertig(); await act(R.hunter[0], "mafShoot", { id:id(R.doc[0]) }); await sleep(300); await fertig(); await weiter(); await phase("over"); } }),
  () => partie("Nacht am Handy statt Augen zu", { leute:4, night:"phone", spiel:async ({ R, id, fertig, weiter, phase, nacht }) => {
    await nacht({ alle:() => R.boese.map(m => [m, "mafAct", { id:id(R.cit[0]) }]) }); await phase("morning"); } }),
  () => partie("Browserstimme, Ende in der Nacht", { leute:4, stimme:"browser", spiel:async ({ R, id, fertig, weiter, phase, nacht, wahl }) => {
    await nacht({ mafia:() => R.boese.map(m => [m, "mafAct", { id:id(R.cit[0]) }]) });
    await phase("morning"); await fertig(); await weiter(); await wahl(R.doc[0]); } }),
  ];
  await PARTIEN[+NR]();
  check(!errs.length, "Keine Fehler auf der Seite " + errs.join(" | ").slice(0, 300)); done();
})().catch(e => { check(false, "ABBRUCH " + e.message); done(); });
