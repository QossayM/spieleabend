// Layoutprüfung für Lobby, Spielauswahl und Spielphasen auf Host und Handy.
const ROOT = require("path").resolve(__dirname, __dirname.endsWith("layout") ? "../.." : ".."), S = require("path").join(require("os").tmpdir(), "spieleabend-tests"); require("fs").mkdirSync(S, { recursive:true });
const { spawn } = require("child_process"), fs = require("fs");
// Ohne MEASURE_TEIL laufen alle drei Teile gleichzeitig, jeder mit eigenem Server und Browser: spiele, mafia12, mafia30.
const TEILE = ["spiele", "mafia12", "mafia30"], TEIL = process.env.MEASURE_TEIL, NR = TEILE.indexOf(TEIL);
if (NR < 0){
  const nur = TEILE.filter(t => !TEIL || t.startsWith(TEIL));   // MEASURE_TEIL=mafia = beide Mafia-Teile
  Promise.all(nur.map(t => new Promise(ok => { let o = ""; const k = spawn(process.execPath, [__filename], { env:{ ...process.env, MEASURE_TEIL:t } });
    k.stdout.on("data", d => o += d); k.stderr.on("data", d => o += d); k.on("close", c => { console.log("== " + t + "\n" + o); ok(c); }); }))).then(l => { console.log(nur.map((t, i) => t + (l[i] ? " ROT" : " ok")).join(", ")); process.exit(Math.max(...l)); });
  return;
}
const PORT = 9351 + NR, SP = 3031 + NR, B = "http://localhost:" + SP, OUT = S + "/audit/";
fs.mkdirSync(OUT, { recursive:true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [ROOT + "/server.js"], { env:{ ...process.env, PORT:SP, VOICE_KEY:"", AI_MOCK:"1" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + S + "/chrome-measure-" + TEIL,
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
  const SIZES = [[1920,1080,"tv"],[1366,768,"lap"],[1280,720,"720"],[1474,1001,"desk"]];
  const hs = [];
  hs.push([await tab(B + "/host", ...SIZES[0]), SIZES[0][2]]);
  hs.push(...await Promise.all(SIZES.slice(1).map(async ([w,h,n]) => [await tab(B + "/host", w, h), n])));
  // Alle Hostgrößen zeigen denselben Raum.
  const h = hs[0][0];
  const code = await h.ev("V.code"), H = await h.ev("JSON.stringify(H)");
  for (const [x] of hs.slice(1)) { await x.ev(`localStorage.setItem("spieleabend-host", ${JSON.stringify(H)}); location.reload(); 1`); }
  await sleep(2500);
  let failed = false;
  const M = `(() => { const de = document.documentElement, W = innerWidth, bad = [];
  document.querySelectorAll("body *:not(svg *)").forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return;
    if (r.right > W + 1 || r.left < -1) bad.push("x:" + (e.className || e.tagName).toString().slice(0, 30));
    const cs = getComputedStyle(e); if ((cs.overflow === "hidden" || cs.overflowX === "hidden") && cs.textOverflow !== "ellipsis" && e.scrollWidth > e.clientWidth + 2 && !e.querySelector("svg")) bad.push("clip:" + (e.className || e.tagName).toString().slice(0, 30)); });
  if (de.scrollWidth > W + 1) bad.push("Seitenbreite");
  const stage = document.querySelector("#stage");
  if (stage){
    if (de.scrollHeight > innerHeight) bad.push("Seitenhöhe");
    // Seitenbühne (Leopardy) stellt Figur und Tafel bewusst nebeneinander; beim Zeichnen ist der Rundenkopf aus.
    const seite = stage.classList.contains("seite");
    for (const e of document.querySelectorAll(".rundenkopf,.tafel,.bopt.truth:only-child,.bluff-frage")){
      if (getComputedStyle(e).display === "none" || (seite && e.matches(".rundenkopf,.tafel"))) continue;
      const r = e.getBoundingClientRect();
      if (Math.abs(r.left + r.width/2 - W/2) > 2) bad.push("Mitte:" + e.className);
      if (e.matches(".bopt") && r.width > 500) bad.push("Einzelantwort zu breit");
    }
    const lobby = stage.querySelector(".v1");
    if (lobby){
      const bild = lobby.querySelector(".fanus-lobby"), figur = bild.getBoundingClientRect();
      if (!bild.naturalWidth || !figur.width || Math.abs(figur.width - figur.height) > 1) bad.push("Fanus fehlt oder verzerrt");
      for (const side of lobby.querySelectorAll(".side,.guide")){
        const box=side.getBoundingClientRect();
        if (box.left < figur.right-8 && box.right > figur.left+8) bad.push("Fanus überlappt Lobbytext");
      }
      const karte = lobby.querySelector(".q").getBoundingClientRect();
      if (karte.left < figur.left + figur.width * .30 || karte.right > figur.left + figur.width * .69 ||
          karte.top < figur.top + figur.height * .14 || karte.bottom > figur.top + figur.height * .52)
        bad.push("QR außerhalb der Stirnkarte");
      const code = lobby.querySelector(".codebig text"), feld = code.getBoundingClientRect();
      // Der SVG-Zeilenkasten enthält auch den Leerraum über und unter den Buchstaben.
      // Für die Höhe zählt die tatsächliche Schrift auf dem Sockel.
      const font = getComputedStyle(code), matrix = code.getScreenCTM();
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = font.fontWeight + " 100px " + font.fontFamily;
      const text = ctx.measureText(code.textContent), faktor = parseFloat(font.fontSize) * matrix.d / 100;
      const basis = code.getStartPositionOfChar(0).matrixTransform(matrix).y;
      const oben = basis - text.actualBoundingBoxAscent * faktor, unten = basis + text.actualBoundingBoxDescent * faktor;
      if (code.textContent !== V.code || code.textContent.length !== 4 || !feld.width ||
          feld.left < figur.left + figur.width * .25 || feld.right > figur.left + figur.width * .73 ||
          oben < figur.top + figur.height * .81 || unten > figur.top + figur.height * .96)
        bad.push("Raumcode außerhalb des Sockels");
      const qr = lobby.querySelector(".q img"), r = qr.getBoundingClientRect();
      if (!qr.naturalWidth || !r.width || r.width !== r.height ||
          [r.left+1,r.right-1].some(x => [r.top+1,r.bottom-1].some(y => document.elementFromPoint(x,y) !== qr)))
        bad.push("QR-Code verdeckt oder verzerrt");
    }
    const maf = stage.classList.contains("maf-tv") && stage.querySelector(".maf-thema");
    if (maf){   // Mafia baut ihre Bühne selbst: Szene mittig zwischen Kopf und Fußleiste
      const r = maf.getBoundingClientRect(), leiste = document.querySelector("#scores").getBoundingClientRect(), kopf = stage.querySelector(".spielname").getBoundingClientRect(), zeit = stage.querySelector(".spielzeit")?.getBoundingClientRect();
      if (Math.abs(r.left + r.width/2 - W/2) > 2) bad.push("Mitte:maf-thema");
      if (r.top < 0 || r.bottom > leiste.top + 1) bad.push("Szene:" + Math.round(r.top) + "–" + Math.round(r.bottom) + "/" + Math.round(leiste.top));
      const teile = [...maf.querySelectorAll("*")].map(e => e.getBoundingClientRect()).filter(q => q.width), trifft = k => k && teile.some(q => q.left < k.right && q.right > k.left && q.top < k.bottom && q.bottom > k.top);
      if (trifft(kopf)) bad.push("Szene über dem Spielnamen"); if (trifft(zeit)) bad.push("Szene über der Uhr");
      if (teile.some(q => q.bottom > leiste.top + 1 || q.left < 0 || q.right > W)) bad.push("Szenenteil außerhalb");
      if (Math.min(...[...maf.querySelectorAll("*")].filter(e => !e.children.length && e.textContent.trim() && !e.closest("svg")).map(e => e.getBoundingClientRect().height)) < innerHeight * .015) bad.push("Schrift zu klein");
    }
    if (stage.classList.contains("fest")){
      const rect = sel => document.querySelector(sel)?.getBoundingClientRect();
      const titel = rect(".festtitel"), name = rect(".spielname"), status = rect(".festkopf > :last-child"), tafel = rect(".tafel"), inhalt = rect(".inhalt");
      if (!titel || !name || !status || !tafel || !inhalt) bad.push("Festbühne fehlt");
      else {
        if (name.right > titel.left + 1 || titel.right > status.left + 1 || status.right > rect("#menue").left) bad.push("Kopfzeile");
        if (Math.max(titel.bottom,name.bottom,status.bottom) > tafel.top + 1 || inhalt.top < tafel.top - 1 ||
            inhalt.bottom > rect("#scores").top + 1 || inhalt.left < tafel.left - 1 || inhalt.right > tafel.right + 1) bad.push("Festbühne");
        for (const e of stage.querySelectorAll(".gd-side button,.siegKrone,.sockel,.weitere,.podium>div,.gleichstand>div")){
          const r=e.getBoundingClientRect();
          if (r.width && (r.top < tafel.top - 1 || r.bottom > tafel.bottom + 1)) bad.push("Außerhalb:" + e.className);
        }
      }
    } else if (!lobby && !maf && (V.game || openGame)){
      const rect = sel => document.querySelector(sel)?.getBoundingClientRect();
      const figur = rect(".rundenkopf .fanus-figur,.rundenkopf .kopf-figur"), tafel = rect(".tafel"), name = rect(".spielname");
      if (!figur || !tafel || !name) bad.push("Bühne fehlt");
      else {
        if (seite){ if (figur.top < name.bottom - 1 || figur.right > tafel.left + 1) bad.push("Fanūs"); }
        else if (figur.width && (figur.top < -1 || figur.bottom < tafel.top || figur.left < name.right - 1)) bad.push("Fanūs");
        if (name.bottom > tafel.top || tafel.bottom > rect("#scores").top + 1) bad.push("Tafel");
        const zeit = rect(".spielzeit"), stern = rect(".punktestern");
        if (zeit && (zeit.right > rect("#menue").left || zeit.bottom > (stern || tafel).top)) bad.push("Uhr");
        for (const e of stage.querySelectorAll(".inhalt > *")){
          const r=e.getBoundingClientRect();
          if (r.width && (r.left < tafel.left || r.right > tafel.right || r.bottom > tafel.bottom || r.top < tafel.top)) bad.push("Außerhalb:" + e.className);
        }
      }
    }
  }
  return de.scrollHeight + "/" + innerHeight + " scrollY=" + scrollY + (bad.length ? " " + [...new Set(bad)].slice(0, 6).join(",") : ""); })()`;
  async function measure(x){
    const value = await x.ev(M);
    if (!/scrollY=\d+$/.test(value)) failed = true;
    return value;
  }
  const all = async name => { for (const [x, n] of hs){ console.log(name.padEnd(18), n.padEnd(4), await measure(x)); } };
  await all("01-lobby-leer");
  const names = ["Maximilian-Alexander","Bot Ali","Bot Bea","Bot Cem","Bot Lena","Bot Murat","Bot Jonas","Bot Elif","Bot Tim"];
  const tokens = new Map();
  const post = async (path, data) => {
    const r = await fetch(B + "/api/" + path, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ room:code, ...data }) });
    if (!r.ok) throw Error(path + " fehlgeschlagen: " + r.status);
    return r.json();
  };
  for (const name of names) tokens.set(name, (await post("join", {name})).token);
  // Zweiter Hostname für Handys wegen Chromes Limit von sechs SSE-Verbindungen pro Origin.
  const mobileBase = "http://127.0.0.1:" + SP;
  const phones = [[390,844,"390"],[360,640,"360"],[320,640,"320"]];
  const ps = [];
  ps.push(...await Promise.all(phones.map(async ([w,hh,n]) => [await tab(mobileBase + "/?r=" + code, w, hh, true), n])));
  for (const [p, n] of ps) console.log("02 beitritt ph" + n, await measure(p));
  for (const [p, n] of ps){
    // Jedes Handy braucht eine eigene freie Figur, sonst misst der Test weiter den Beitritt.
    await p.ev(`document.querySelector(".builder .actions button").click();
      document.getElementById("name").value = "Test-${n}";
      document.querySelector("form button.big").click(); 1`);
    for (let i=0; i<30 && !await p.ev("!!V?.you"); i++) await sleep(100);
    if (!await p.ev(`V?.you?.name === "Test-${n}"`)) throw Error("Beitritt fehlgeschlagen: " + n);
  }
  await sleep(800);
  for (const [p, n] of ps) console.log("03 lobby ph" + n, await measure(p));
  await all("04-lobby-voll"); await h.shot("lobby-tv.png");
  const shotAll = async name => { await sleep(1800); await all(name); for (const [p, n] of ps) console.log(name.padEnd(18), "ph" + n, await measure(p)); };
  const start = async (g, opts) => { await h.ev(`host("start", { game:"${g}", opts:${JSON.stringify(opts || {})} }); 1`); };
  const next = async () => { await h.ev(`host("next"); 1`); };
  const lobby = async () => { await h.ev(`host("lobby"); 1`); await sleep(800); };
  const mafiaPruefen = (tag, extra) => require("./mafia.js")({ hs, ps, h, start, next, lobby, sleep, measure, post, tokens, extra, tag, bilder:+process.env.MAF_BILDER || 0 }).then(ok => { if (!ok) failed = true; });
  if (TEIL === "spiele"){
  // Gleicher Raum, aber vorübergehend feste Punktestände für die seltenen Podestformen.
  for (const [x,n] of [...hs,...ps]){
    await x.ev("window.__lobby = V; 1");
    for (const [fall,punkte] of Object.entries({
      sieg:[14,12,10,9,7,6,5,3], geteilt:[14,14,10,9,7,6,5,3], alle:Array(8).fill(6),
      liste:[9,7,7,7,6,4,3,2], teams:[45,21], warten:[14,12,10,9,7,6,5,3]
    })){
      const ok = await x.ev(`(() => {
        const v = __lobby, fall = "${fall}", team = fall === "teams", punkte = [${punkte}];
        const alle = v.teams.flatMap((t,team) => t.members.map(m => ({ ...m, team })));
        const leute = v.you ? [v.you, ...alle.filter(m => m.id !== v.you.id)] : alle;
        const teams = v.teams.slice(0,2).map((t,i) => ({...t, members:leute.slice(i*4,i*4+4)}));
        const ranking = punkte.map((score,i) => ({name:team ? teams[i].name : leute[i].name, id:team ? null : leute[i].id,
          team:team ? i : Math.floor(i/4), score, rank:punkte.indexOf(score)+1}));
        V = { ...v, teams, game:"sch", phase:"end", mode:team ? "team" : "solo", ranking, feierAt:fall === "warten" ? Date.now()+10000 : null };
        render();
        const anzahl = sel => document.querySelectorAll(sel).length;
        if (v.you) return fall === "warten" ? anzahl(".end-warten") && !anzahl(".rank,.mein-platz,.siegKrone") :
          anzahl(".rank>div") === punkte.length && anzahl(".rank .eigene") === 1 && (fall !== "alle" || !anzahl(".nummer,.erster,.siegKrone"));
        if (fall === "liste") return anzahl(".podium>div") === punkte.length;
        if (fall === "alle") return anzahl(".gleichstand>div") === punkte.length && !anzahl(".rangzahl,.siegKrone");
        const erste = [...document.querySelectorAll(".stufe.platz1")];
        return anzahl(".siegKrone") === (fall === "geteilt" ? 2 : 1) &&
          new Set(erste.map(e => e.offsetHeight)).size === 1 &&
          anzahl(".stufe,.weitere>div") === punkte.length && (!team || anzahl(".stufe .avatar") === 8);
      })()`);
      if (!ok) throw Error("Sternenpodest: " + fall + " auf " + n);
      console.log("Ende " + fall, n, await measure(x));
    }
    await x.ev("V = __lobby; delete window.__lobby; render(); 1");
  }
  const games = ["sch","leo","act","slf","bluff","who","spy","mafia","stn","wb"];
  for (const g of games){
    await h.ev(`openGame = "${g}"; render(); 1`);
    for (const [x] of hs.slice(1)) await x.ev(`openGame = "${g}"; render(); 1`);
    await sleep(400); await all("05-seite-" + g);
  }
  for (const [x] of hs) await x.ev(`openGame = null; render(); 1`);
  for (const g of ["sch","leo","act","slf","bluff","who","spy","mafia","stn","wb"]){
    await start(g, g === "wb" ? { fuse:"kurz" } : undefined); await shotAll("10-" + g + "-a");
    for (const [page,n] of [...hs,...ps]) if (await page.ev("V?.game") !== g) throw Error("Spiel fehlt auf " + n + " – " + g);
    if (g === "stn"){   // Ausdenken → Fragerunde → Auflösung, mit Bildern
      await h.shot("stn-a-tv.png"); await ps[0][0].shot("stn-a-ph.png");
      await h.ev(`host("reveal"); 1`); await shotAll("10-stn-b"); await h.shot("stn-b-tv.png"); await ps[0][0].shot("stn-b-ph.png", true);
      await h.ev(`host("reveal"); 1`); await shotAll("10-stn-c"); await h.shot("stn-c-tv.png"); await ps[0][0].shot("stn-c-ph.png", true);
    }
    else if (g === "bluff"){
      await h.ev('host("reveal"); 1'); await shotAll("10-bluff-vote");
      await h.ev('host("reveal"); 1'); await shotAll("10-bluff-reveal");
      if (!await h.ev('!!document.querySelector(".bopt.truth:only-child")')) throw Error("Einzelantwort fehlt");
      await hs[3][0].shot("bluff-einzel.png");
      await h.ev('host("finish"); 1'); await shotAll("10-bluff-ende");
    }
    else if (g === "wb"){   // Bereit → Bombe läuft mit vielen Übergaben → Knall
      await next(); for (let i = 0; i < 9; i++){ await h.ev('host("wbPass"); 1'); await sleep(120); }
      await shotAll("10-wb-b"); await h.shot("wb-b-tv.png"); await ps[0][0].shot("wb-b-ph.png");
      for (let i = 0; i < 450 && await h.ev("V.phase") !== "boom"; i++) await sleep(100);
      if (await h.ev("V.phase") !== "boom") throw Error("Wortbombe knallt nicht");
      await shotAll("10-wb-c");
    }
    else if (g === "leo"){ await h.ev(`(document.querySelector(".board button:not(:disabled)")||{click(){}}).click(); 1`); await shotAll("10-leo-b"); }
    else if (["sch","spy","who","slf"].includes(g)){
      if (g === "spy"){   // Visuell 17: Ort vormerken, Karte halten (zeigt Ort, Rolle und Auswahl), loslassen, Bestätigen erscheint
        for (const [p] of ps) await p.ev(`document.querySelector(".kartenwechsel")?.click(); setTimeout(() => { document.querySelectorAll(".spy-ort")[5].click();
          const t = document.querySelector("[data-halten]"); t.focus(); t.dispatchEvent(new KeyboardEvent("keydown", { key:" ", bubbles:true })); }, 300); 1`);
        await shotAll("10-spy-halten");
        for (const [p, n] of ps){
          await p.ev(`document.dispatchEvent(new KeyboardEvent("keyup", { key:" " })); 1`); await sleep(200);
          if (!await p.ev(`[...document.querySelectorAll(".handy-fuss button")].some(b => b.textContent === "Auswahl bestätigen")`)) throw Error("Spion: Bestätigen fehlt nach dem Halten, " + n);
        }
      }
      await h.ev(g === "slf" ? 'host("slfStop"); 1' : 'host("reveal"); 1');
      await shotAll("10-" + g + "-b");
      if (g === "spy") await h.ev('host("reveal"); 1');
      else await next();
      await shotAll("10-" + g + "-c");
    }
    else if (g !== "mafia"){ await next(); await shotAll("10-" + g + "-b"); await next(); await shotAll("10-" + g + "-c"); }
    await lobby();
  }
  // Die Zeichenfläche entsteht erst nach der Wahl am Handy.
  await start("act", {modes:["draw"], all:"aus"});
  await sleep(600);
  const team = await h.ev("V.teams[V.turn].members.map(p => p.name)");
  const token = tokens.get(team.find(name => tokens.has(name)));
  if (!token) throw Error("Keine Testperson im aktiven Team");
  for (const action of ["claim","diff","go"]) await post("act", {token, do:action, level:2});
  await shotAll("10-act-zeichnen");
  for (const [x,n] of hs){
    if (!await x.ev('!!document.querySelector(".spielzeit .clock") && document.querySelector(".board-canvas")?.getBoundingClientRect().width > innerWidth * .25'))
      throw Error("Zeichenfläche oder Uhr fehlt: " + n);
  }
  await lobby();
  // Pantomime: Die Person steht über der Tafel, das Handy zeigt die große verdeckte Karte.
  await start("act", {modes:["mime"], all:"aus"});
  await sleep(600);
  const team2 = await h.ev("V.teams[V.turn].members.map(p => p.name)");
  const token2 = tokens.get(team2.find(name => tokens.has(name)));
  for (const action of ["claim","diff","go"]) await post("act", {token:token2, do:action, level:2});
  await shotAll("10-act-vorspielen");
  await lobby();
  }
  const extra = await h.ev("Object.keys(MAF_EXTRA)");
  if (TEIL === "mafia12") await mafiaPruefen("12", extra);
  else {
  // Volle Mafia-Runde mit sämtlichen Sonderrollen, wie am TV mit eingerichtetem Erzähler.
  for (let i=names.length + ps.length; i<30; i++) await post("join", {name:"Bot " + (i+1)});
  await sleep(500);
  for (const [x] of hs) await x.ev('openGame = "mafia"; V.voice = true; opts.mafia.extra = Object.keys(MAF_EXTRA); render(); 1');
  await all("11-mafia-optionen");
  for (const [x,n] of hs){
    if (!await x.ev(`document.querySelectorAll(".maf-gruppe button[aria-pressed=true]").length === MAF_GROUPS.reduce((n,[,r]) => n + Object.keys(r).length,0)
      && document.querySelector(".maf-gruppe button").getBoundingClientRect().height >= innerHeight * .034`))
      throw Error("Mafia-Rollen fehlen oder zu klein: " + n);
  }
  await start("mafia", {extra});
  await sleep(600);
  await ps[0][0].ev('act("mafReady").then(() => 1)');
  await shotAll("11-mafia-rollen");
  for (const [x,n] of hs){
    if (!await x.ev(`document.querySelector(".maf-fusstext").textContent.startsWith("1 von 30 bereit") && !document.querySelector("#stage").innerText.includes("Test-390")
      && [...document.querySelectorAll(".maf-rollen .maf-gruppe strong b")].reduce((n,b) => n + Number(b.textContent),0) === 30`))
      throw Error("Mafia-Aufstellung fehlerhaft: " + n + " " + await x.ev(`document.querySelector(".maf-fusstext").textContent + " · " + [...document.querySelectorAll(".maf-rollen .maf-gruppe strong")].map(b => b.textContent)`));
  }
  // Abbruch vor der ersten Nacht: alle 30 haben null Punkte, niemand gewinnt allein.
  await h.ev('host("finish"); 1');
  await shotAll("11-mafia-ende");
  for (const [x,n] of [...hs,...ps]){
    if (!await x.ev(`V.phase === "end" && V.ranking.every(p => p.rank === 1)
      && document.querySelectorAll(".podium > div, .rank > div").length === 30
      && !document.querySelector(".podium .erster, .rank .erster")`))
      throw Error("Endstand bei Gleichstand fehlerhaft: " + n);
  }
  for (const [x,n] of hs){
    if (!await x.ev(`(() => {
      const liste = document.querySelector(".podium");
      return liste.getBoundingClientRect().width > innerWidth * .78
        && new Set([...liste.children].map(e => e.offsetTop)).size <= 6
        && liste.querySelector(".pod-av").getBoundingClientRect().width >= innerWidth * .019;
    })()`)) throw Error("Endstand zu klein: " + n);
  }
  await lobby();
  for (const [x,n] of hs){
    if (!await x.ev(`document.querySelector(".last b")?.textContent === "Unentschieden" && !document.querySelector(".pav.winner")`))
      throw Error("Lobby zeigt bei Gleichstand einen Einzelsieg: " + n);
  }
  if (TEIL === "mafia30") await mafiaPruefen("30", extra);
  }
  for (const [x, n] of hs) console.log("Fehler Host " + n + ":", x.errs.length ? x.errs : "keine");
  for (const [p, n] of ps) console.log("Fehler Handy " + n + ":", p.errs.length ? p.errs : "keine");
  done(failed || [...hs,...ps].some(([x]) => x.errs.length) ? 1 : 0);
})().catch(e => { console.log("ABBRUCH", e.message); done(2); });
