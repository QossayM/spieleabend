// Mafia-Bildschirme: hunderte echte Spielstände aus mafzufall.js nacheinander an TV (zwei Größen) und Handy (zwei Größen) anzeigen,
// jede Aufdeckstufe, jedes gehaltene Feld. Geprüft: Seitenfehler, kaputte Texte, Überlauf, zu frühe Namen, Widersprüche in den Erzählersätzen.
// MAFB_BILD=<ordner> speichert je Phase ein Bild.
const { spawn, spawnSync } = require("child_process"), path = require("path"), os = require("os"), fs = require("fs");
const S = path.join(process.env.TMPDIR || os.tmpdir(), "spieleabend-tests"), SP = 3071, PORT = 9371, B = "http://localhost:" + SP, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(S, { recursive:true });
const datei = path.join(S, "mafstand.json"), z = spawnSync(process.execPath, [path.join(__dirname, "mafzufall.js"), "160", "9"], { env:{ ...process.env, MAFZ_SAMMEL:datei }, encoding:"utf8" });
const alle = JSON.parse(fs.readFileSync(datei, "utf8"));
let gut = 0, bad = 0; const check = (c, m) => { c ? gut++ : bad++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
check(z.status === 0, "Regeln in den 160 Partien dafür: " + z.stdout.split("\n").slice(-2)[0]);
const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"", GEMINI_API_KEY:"", GROQ_API_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + path.join(S, "chrome-mafbild"), "--no-first-run", "--mute-audio", "--hide-scrollbars",
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio:"ignore" });
const ende = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${gut}/${gut + bad} bestanden`); process.exit(bad ? 1 : 0); };
setTimeout(() => { check(false, "ABBRUCH: zu lange"); ende(); }, 170000);
async function tab(url, w, h, mobile){
  const t = await (await fetch(`http://localhost:${PORT}/json/new?about:blank`, { method:"PUT" })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd("Page.enable"); await cmd("Emulation.setDeviceMetricsOverride", { width:w, height:h, deviceScaleFactor:1, mobile:!!mobile });
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails).slice(0, 500)); return r.result.result.value; };
  await cmd("Page.navigate", { url }); for (let i = 0; i < 100; i++){ try { if (await ev(`document.readyState === "complete" && typeof V !== "undefined"`)) break; } catch(e){} await sleep(80); }
  const bild = async f => { const r = await cmd("Page.captureScreenshot", { format:"png" }); fs.writeFileSync(f, Buffer.from(r.result.data, "base64")); };
  return { ev, bild };
}
// Läuft in der Seite: Ergebnis = { Fehlerart: [Anzahl, Beispiel] }
const KOPF = `window.__f = {}; window.__n = 0; const melde = (k, t) => { const f = __f[k]; f ? f[0]++ : __f[k] = [1, String(t).slice(0, 400)]; };
  try { if (sse) sse.close(); } catch(e){} window.fetch = async () => ({ ok:true, status:200, json:async () => ({}), text:async () => "", arrayBuffer:async () => new ArrayBuffer(0) });
  const KAPUTT = /undefined|\\bnull\\b|NaN|\\[object|(^|[\\s„])\\?($|[\\s“.,:])/, kurz = v => [v.phase, v.step, v.ann, "hold" + (v.hold || 0), v.winner].join("/");
  const text = () => { const h = document.body.innerText.replace(/\\s*\\n\\s*/g, " / "); __n++; if (KAPUTT.test(h)) return h; };
  // Text ragt sichtbar aus seinem Kasten oder aus dem Bild
  const raus = wurzel => { for (const e of document.querySelectorAll(wurzel + " *")){ if (e.closest("svg") || !e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue; const r = e.getBoundingClientRect(); if (!r.width) continue;
    if (r.right > innerWidth + 1 || r.left < -1) return e.className + ": " + e.textContent.slice(0, 60); } };`;
const TV = `(async L => { ${KOPF} for (const f of ['klangSync', 'narrate', 'musikSync']) try { eval(f + ' = () => {}'); } catch(e){} voiceOn = true;
  for (const v0 of L){ const stufen = ["morning","verdict","over"].includes(v0.phase) || (v0.phase === "hunt" && v0.step === "shot") ? [0, 1, 2, 3] : [9];
    for (const s of stufen){ const v = structuredClone(v0); V = v; narrKey = v.narrKey || "x"; narrShown = [v.code, v.round, v.phase, v.night, v.step].join("|"); narrLevel = s; narrWach = "";
      try { render(); } catch(e){ melde("TV-Absturz", kurz(v) + " " + e.stack); continue; }
      const k = text(); if (k) melde("TV-Text kaputt", kurz(v) + " Stufe " + s + ": " + k);
      const d = document.documentElement; if (d.scrollHeight > innerHeight + 1 || d.scrollWidth > innerWidth + 1) melde("TV scrollt", kurz(v) + " " + d.scrollWidth + "x" + d.scrollHeight + " Personen " + v.prog.length);
      const st = document.getElementById("stage"), th = document.querySelector(".maf-thema"), fu = document.getElementById("scores"); if (th && fu && fu.childElementCount && th.getBoundingClientRect().bottom > fu.getBoundingClientRect().top + 2) melde("TV: Inhalt liegt über der Fußleiste", kurz(v) + " Personen " + v.prog.length + " " + Math.round(th.getBoundingClientRect().bottom - fu.getBoundingClientRect().top) + "px");
      const r = raus("#stage"); if (r) melde("TV: Text ragt aus dem Bild", kurz(v) + " " + r);
      const h = document.body.innerText, ann = v.phase === "over" ? (v.said ? null : v.ann) : { morning:"news", verdict:"verdict", hunt:"hunt" }[v.phase], n = v.news || { more:[] }, vd = v.verdict || { more:[] }, hu = v.hunt || { more:[] };
      if (s < 3 && v.phase === "over" && /gewinnt!/.test(h)) melde("TV: Sieger zu früh", kurz(v));
      if (s === 0 && stufen.length > 1){ const x = ann === "news" ? n.victim : ann === "verdict" ? vd.out : ann === "hunt" ? hu.target : null; if (x && h.includes(x)) melde("TV: Name vor dem Erzähler", kurz(v) + " " + h.replace(/\\n/g, " / ").slice(0, 300)); }
      if (s === 1 && ann === "news" && n.shot && h.includes(n.shot) && !h.includes("Verdacht der Bürger: " + n.shot)) melde("TV: Schuss vor dem Erzähler", h.replace(/\\n/g, " / ").slice(0, 300));
      if (s >= 2 && v.phase === "morning") for (const m of n.more) if (m.how !== "killSaved" && !h.includes(m.name + " ")) melde("TV: Toter fehlt in der Nachricht", m.how);
    }
    // Erzählertext in mehreren Fassungen
    for (let i = 0; i < 5; i++){ const v = { ...v0, code:"T" + i + Math.random() }; let t; try { t = mafNarration(v); } catch(e){ melde("Erzähler-Absturz", kurz(v) + " " + e.stack); break; }
      __n++; if (/undefined|\\bnull\\b|NaN|\\[object|\\?\\?/.test(t) || (/ {3,}|\\bwar <long pause> *[!.]/.test(t))) melde("Erzähler-Text kaputt", kurz(v) + ": " + t);
      if (!t.trim() && !(v.phase === "night" && v.nightMode !== "eyes")) melde("Erzähler schweigt", kurz(v));
      const ann = v.phase === "over" ? (v.said ? null : v.ann) : { morning:"news", verdict:"verdict" }[v.phase] || (v.phase === "hunt" && v.step === "shot" ? "hunt" : null), n = v.news, d = v.verdict, h = v.hunt;
      const liste = ann === "news" ? [n.victim, n.shot, ...n.more.filter(m => m.how !== "killSaved").map(m => m.name)] : ann === "verdict" ? [d.out, ...d.more.map(m => m.name)] : ann === "hunt" ? [h.target, ...h.more.map(m => m.name)] : [];
      const tot = liste.filter(Boolean); for (const x of tot) if (!t.includes(x)) melde("Erzähler nennt einen Toten nicht", kurz(v) + ": " + t);
      if (ann && !t.includes("<reveal>")) melde("Erzähler ohne Aufdeck-Marke", kurz(v) + ": " + t);
      if (ann === "news" && (tot.length > (n.victim ? 1 : 0)) && !t.includes("<reveal2>")) melde("Erzähler ohne zweite Marke", t);
      if (ann === "news" && tot.length && /Keiner ist raus|Keiner wurde erwischt|Niemand ist gestorben|Alle noch da|Keiner tot/.test(t)) melde("Erzähler: „keiner raus“, obwohl jemand tot ist", t);
      if (ann === "verdict" && !d.out && /war <long/.test(t)) melde("Erzähler: falsches Urteil", t);
      if (ann === "hunt" && /Vigilante[,.] |Der Vigilante hat/.test(t.replace(/<long pause> Vigilante[.!]/, ""))) melde("Erzähler: Schuss des Mujahids dem Vigilanten zugeschrieben", t);
      if (v.phase === "over" && v.said && /<reveal>|<reveal2>/.test(t)) melde("Erzähler sagt die Nachricht doppelt", t);
      if (v.phase === "over" && !t.includes("<revealwin>")) melde("Erzähler ohne Sieger-Marke", t);
      // Sätze, die nicht zur Lage passen
      const boese = ["Mafia","Pate","Spion","Saboteur","Bombenleger","Erpresser"], erwischt = v.prog.filter(p => !p.alive && boese.includes(p.role)).length, rest = v.setup.mafia - erwischt, doof = (k, re) => { if (re.test(t)) melde("Erzähler passt nicht: " + k, kurz(v) + ": " + t); };
      if (v.night <= 1) doof("„schon wieder“ in Nacht 1", /schon wieder dich selbst/);
      if (erwischt) doof("„immer daneben“, Mafia war aber dabei", /immer daneben/);
      if (v.phase === "night" && v.step === "mafia" && rest === 1) doof("Mehrzahl für den letzten Mafioso", /^Mafia.*(ihr |Brüder|euch)/i);
      if (v.phase === "night" && v.step === "witch" && v.lage.traenke < 2 && !v.ghost.includes("witch")) doof("Trank ist schon weg", /Zwei Tränke|Heiltrank|retten oder/);
      if (v.lage.kugelWeg) doof("Kugel ist schon weg", /Kugel bleibt|noch eine Kugel|zu lange zielt|nur eine Kugel/);
      if (n && n.savedBy !== "doc") doof("Arzt hat nur einmal gerettet", /Doppelschicht/);
      if (v.mafiaWeg && ["night","day","vote"].includes(v.phase)) doof("Mafia ist schon weg", /Mafia (sitzt|raus)|kommt die Mafia|ist Mafia|die Mafia (hat|macht)/);
      if (v.mafiaWeg || (v.phase === "over" && v.winner === "town")) doof("keine anderen Mafiosi mehr", /anderen schwitzen/);
      if (v.phase === "over" && v.roundPts) for (const p of v.prog) if (v.roundPts[p.id] && new RegExp(p.name + ", (du hast dich heute|nächstes Mal wird)|Dank an " + p.name).test(t)) melde("Erzähler: Spott über einen Gewinner", t);
      if ((v.setup || {}).mafia === 1 && /[Mm]afia/.test(t) && /Einigt euch|einigt euch|Ein paar von euch sind Mafia|eure Familie/.test(t)) melde("Erzähler: Mehrzahl bei einer Mafia", t); }
  } return JSON.stringify([__n, __f]); })`;
const HANDY = `(async L => { ${KOPF} connOk = true;
  for (const v0 of L){ const v = structuredClone(v0); mafWahl = { key:"" }; gehalten = null; V = v;
    const zeig = was => { try { render(); } catch(e){ melde("Handy-Absturz", kurz(v) + " " + was + " " + (v.mine || {}).role + " " + e.stack); return; }
      const wo = kurz(v) + " " + was + " " + (v.mine || {}).role + ((v.mine || {}).alive ? "" : " tot"), k = text(); if (k) melde("Handy-Text kaputt", wo + ": " + k);
      if (document.documentElement.scrollWidth > innerWidth + 1) melde("Handy scrollt seitlich", wo); const r = raus("#card"); if (r) melde("Handy: Text ragt aus dem Bild", wo + " " + r);
      const f = document.querySelector(".maf-privat"); if (f) for (const e of f.querySelectorAll("b,small")) if (e.scrollWidth > e.clientWidth + 1) melde("Handy: Text im Feld gekürzt", wo + ": " + e.textContent);
      const h = document.body.innerText; if (v.hold === 1) for (const p of v.prog) if (p.id !== v.you.id && h.includes(p.name)) melde("Handy: Name vor dem Erzähler", wo + " " + p.name);
      const augen = v.phase === "night" && v.nightMode === "eyes", dran = augen && (v.mine.myStep || v.mine.ghostCall);
      if (augen && document.querySelector(".maf-reiter, [data-halten], .maf-privat")) melde("Handy: verdeckte Wahl bei Augen zu", wo);
      if (augen && !dran && document.querySelector(".maf-liste")) melde("Handy: Namensliste im Schlaf", wo);
      if (dran && !h.includes(v.mine.ghostCall ? "Geist" : v.mine.roleName)) melde("Handy: Rolle fehlt beim Aufruf", wo);
      if (!dran && gehalten === null && (v.phase !== "over" || v.hold) && v.mine && v.mine.roleName && v.mine.alive && !["Bürger","Mafia"].includes(v.mine.roleName) && new RegExp("(^|[^\\\\wäöü])" + v.mine.roleName + "([^\\\\wäöü]|$)").test(h) && !JSON.stringify([v.prog.map(p => p.role), v.clown, v.news, v.verdict, v.hunt, v.mayor && "Bürgermeister", v.hunt && "Mujahid"]).includes(v.mine.roleName) && !/Richter hat|Hexe|Arzt|Vigilante|Bodyguard|Serienmörder|Clown hat|Dorfdepp/.test(h)) melde("Handy: eigene Rolle steht offen", wo + ": " + h.replace(/\\n/g, " / ").slice(0, 300)); };
    zeig("offen");
    if (v.hold !== 1 && v.mine && v.mine.role){ const haelt = document.querySelector(".haupttaste") || document.querySelector(".maf-reiter");
      if (haelt) for (const s of [0, 1]){ mafWahl.s = s; gehalten = 1; zeig("Schritt " + (s + 1) + " gehalten"); 
        if (document.querySelector(".maf-liste")){ gehalten = null; render(); const b = [...document.querySelectorAll(".maf-name")]; for (const x of [b[0], b.at(-1)]) if (x){ gehalten = null; render(); x.click(); gehalten = 1; zeig("Schritt " + (s + 1) + " gewählt"); } }
        gehalten = null; if (v.phase !== "night" && v.phase !== "roles") break; }
      if (["morning","day","vote"].includes(v.phase)){ mafWahl.geheim = true; mafWahl.s = 1; mafWahl.wahl && (mafWahl.wahl[1] = null); zeig("geheim"); gehalten = 1; zeig("geheim gehalten"); gehalten = null; } }
  } return JSON.stringify([__n, __f]); })`;
(async () => {
  for (let i = 0; i < 60; i++){ try { await fetch(`http://localhost:${PORT}/json/version`); await fetch(B + "/host"); break; } catch(e){ await sleep(200); } }
  const tv = alle.filter(x => x[0] === "tv").map(x => x[1]), ph = alle.filter(x => x[0] === "ph").map(x => x[1]), halb = (l, i) => l.filter((_, k) => k % 2 === i);
  const lauf = async (name, url, w, h, mobil, code, L) => { const t = await tab(B + url, w, h, mobil); let n = 0; const f = {};
    for (let i = 0; i < L.length; i += 60){ const [a, b] = JSON.parse(await t.ev(`(${code})(${JSON.stringify(L.slice(i, i + 60)).replace(/\u2028|\u2029/g, " ")})`)); n += a; for (const k in b) f[k] ? f[k][0] += b[k][0] : f[k] = b[k]; }
    if (process.env.MAFB_BILD){ const da = new Set(); for (const v of L){ const k = [v.phase, v.step, v.ann, v.hold, v.mine && v.phase === "night" ? v.mine.role : ""].join("-"); if (da.has(k) || da.size > 40) continue; da.add(k);
      await t.ev(`V = ${JSON.stringify(v)}; ${mobil ? "gehalten = null; mafWahl = { key:'' };" : "narrShown = [V.code, V.round, V.phase, V.night, V.step].join('|'); narrLevel = 3;"} render(); 1`); await sleep(500); await t.bild(path.join(process.env.MAFB_BILD, name.replace(/\W/g, "") + "-" + k + ".png")); } }
    const K = Object.entries(f); check(!K.length, name + ": " + L.length + " Spielstände, " + n + " Texte" + K.map(([k, x]) => "\n      " + k + " (" + x[0] + "×): " + x[1]).join("")); };
  await Promise.all([lauf("TV 1280x720", "/host", 1280, 720, false, TV, halb(tv, 0)), lauf("TV 1920x1080", "/host", 1920, 1080, false, TV, halb(tv, 1)), lauf("Handy 390", "/", 390, 844, true, HANDY, halb(ph, 0)), lauf("Handy 360", "/", 360, 640, true, HANDY, halb(ph, 1))]
    .map(p => p.catch(e => check(false, "Abbruch: " + e.message)))); ende();
})();
