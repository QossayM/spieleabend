// Mafia in echten Handy-Tabs: verdeckte Handy-Nacht, „Augen zu“ mit einem Tipp und Sonderrollen.
const { spawn } = require("child_process"), path = require("path"), os = require("os");
const S = path.join(process.env.TMPDIR || os.tmpdir(), "spieleabend-tests"), SP = 3061, PORT = 9371;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let gut = 0, bad = 0; const check = (c, m) => { c ? gut++ : bad++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
const srv = spawn(process.execPath, [path.join(__dirname, "../server.js")], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + path.join(S, "chrome-mafwahl-" + process.pid), "--no-first-run", "--mute-audio", "about:blank"], { stdio:"ignore" });
const done = () => { try { chrome.kill(); srv.kill(); } catch(e){} console.log(`\n${gut}/${gut + bad} bestanden`); process.exit(bad ? 1 : 0); };
setTimeout(() => { check(false, "ABBRUCH: zu lange"); done(); }, 150000);
async function tab(url, mobil){
  const t = await (await fetch(`http://localhost:${PORT}/json/new?about:blank`, { method:"PUT" })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map(), errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } if (d.method === "Runtime.exceptionThrown") errs.push(d.params.exceptionDetails.exception?.description || "?"); };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd("Runtime.enable"); await cmd("Page.enable"); await cmd("Emulation.setDeviceMetricsOverride", mobil ? { width:390, height:844, deviceScaleFactor:1, mobile:true } : { width:1280, height:720, deviceScaleFactor:1, mobile:false });
  const ev = async e => { const r = await cmd("Runtime.evaluate", { expression:e, returnByValue:true, awaitPromise:true }); if (r.result.exceptionDetails) throw Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const bis = async (e, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms){ try { if (await ev(e)) return true; } catch(x){} await sleep(50); } return false; };
  await cmd("Page.navigate", { url }); await bis(`document.readyState === "complete" && typeof V !== "undefined" && !!V`);
  const bild = async name => {
    if (!process.env.MAF_BILDER) return;
    const r = await cmd("Page.captureScreenshot", { format:"png" });
    require("fs").writeFileSync(path.join(S, name + ".png"), Buffer.from(r.result.data, "base64"));
  };
  return { ev, bis, errs, bild };
}
const HELFER = `window.T = {
  taste(t){ const b = [...document.querySelectorAll("button")].find(b => b.textContent.trim() === t); if (!b) throw Error("Taste fehlt: " + t + " in " + document.body.innerText.slice(0, 200)); b.click(); return 1; },
  tippe(n){ const b = [...document.querySelectorAll(".maf-name")].find(b => (n === "Niemand" ? b.matches(".niemand") : b.querySelector("span:last-of-type").textContent === n)); if (!b) throw Error("Name fehlt: " + n); b.click(); return 1; },
  halte(){ const b = document.querySelector("[data-halten]"); if (!b) return "(keine Haltetaste)"; b.dispatchEvent(new KeyboardEvent("keydown", { key:" ", bubbles:true })); const t = [...document.querySelectorAll("#kartentext b, #kartentext small, #kartentext strong, #kartentext p")].map(e => e.textContent).join(" | "); document.dispatchEvent(new KeyboardEvent("keyup", { key:" ", bubbles:true })); return t; },
  aussen(){ return document.querySelector(".maf-seite").innerText.replace(/\\d:\\d\\d/g, ""); } }; 1`;
async function partie(nr, titel, namen, extra, night){
  const log = [], ok = (c, m) => log.push([c, m]);
  const tv = await tab(`http://tv${nr}.localhost:${SP}/host`); await tv.ev("voiceOn = false; 1"); const room = await tv.ev("V.code");
  const P = await Promise.all(namen.map(async name => { const j = await (await fetch(`http://localhost:${SP}/api/join`, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ room, name }) })).json();
    return { name, token:j.token }; }));
  for (let i = 0; i < P.length; i += 5) await Promise.all(P.slice(i, i + 5).map(async (p, k) => { p.t = await tab(`http://h${nr}x${i + k}.localhost:${SP}/?r=${room}`, true); await p.t.ev(`token = ${JSON.stringify(p.token)}; store.set("spieleabend-token-" + room, token); start(); 1`); await p.t.bis("V && V.you"); await p.t.ev(HELFER); }));
  await tv.ev(`host("start", { game:"mafia", opts:{ rounds:1, time:120, extra:${JSON.stringify(extra)}, night:"${night}" } })`); await Promise.all(P.map(p => p.t.bis("V.mine && V.mine.role")));
  for (const p of P) p.rolle = await p.t.ev("V.mine.role");
  const wer = r => P.find(p => p.rolle === r), alle = r => P.filter(p => p.rolle === r);
  // Ein Schritt: Reiter, antippen, prüfen, bestätigen. Gibt die gehaltenen Texte vorher und nachher zurück
  const schritt = async (p, s, ziel, taste = "Auswahl bestätigen") => { if (s != null) await p.t.ev(`T.taste("Schritt ${s + 1}")`); const vor = await p.t.ev("T.halte()"); await p.t.ev(`T.tippe(${JSON.stringify(ziel)})`); const mitte = await p.t.ev("T.halte()"); await p.t.ev(`T.taste("${taste}")`); await sleep(150); return [vor, mitte, await p.t.ev("T.halte()")].join(" ⇒ "); };
  const ende = () => { const f = [tv, ...P.map(p => p.t)].flatMap(t => t.errs); ok(!f.length, "keine Fehler im Browser" + (f.length ? ": " + f[0].slice(0, 300) : "")); console.log(titel); log.forEach(l => check(...l)); };
  return { tv, P, wer, alle, schritt, ok, ende, phase:(p, s) => tv.bis(`V.phase === "${p}"${s ? ` && V.step === "${s}"` : ""}`, 30000) };
}
async function handyNacht(){
  const G = await partie(1, "Alle wählen am Handy", "Ali Bea Cem Dana Emre Fatma Gregor Hilde Ines Jan Kaan Lena Mo".split(" "), ["boss", "sab", "bomber", "blackmail", "mayor", "vig", "witch", "cupid", "seer", "judge", "wild"], "phone"), { P, wer, ok, schritt } = G;
  try {
    ok((await wer("witch").t.ev("T.halte()")).startsWith("Hexe"), "Rollenkarte zeigt die Rolle nur beim Halten"); ok(!(await wer("witch").t.ev("T.aussen()")).includes("Hexe"), "losgelassen steht sie nirgends");
    await wer("cit").t.ev(`T.taste("Auswahl")`);
    const c = wer("cit").t, markiert = () => c.ev(`[...document.querySelectorAll(".maf-name[aria-pressed=true]")].map(b => b.textContent).join()`);
    await c.ev(`T.tippe("Bea")`); ok(await markiert() === "Bea", "der angetippte Name ist sofort markiert: " + await markiert());
    await c.ev(`T.tippe("Niemand")`); ok(await markiert() === "Niemand", "nur eine Markierung: " + await markiert());
    let t = await schritt(wer("cit"), null, "Niemand"); ok(/Keine Aufgabe/.test(t), "Bürger haben unter „Auswahl“ keine Aufgabe: " + t); await wer("cit").t.ev(`T.taste("Rolle")`);
    await Promise.all(P.map(p => p.t.ev(`T.taste("Ich bin bereit")`))); ok(await G.phase("night"), "alle bereit: Nacht beginnt"); await Promise.all(P.map(p => p.t.bis(`V.phase === "night" && document.querySelector(".maf-reiter")`)));
    const dk = wer("doc"); await dk.t.ev(`T.tippe(${JSON.stringify(dk.name)}); 1`); await dk.t.ev(`T.taste("Auswahl bestätigen")`);
    ok(await dk.t.bis("!!V.mine.act", 3000), "bestätigen geht ohne vorheriges Halten");
    ok(await dk.t.bis(`[...document.querySelectorAll("button")].some(b => b.textContent === "✓ Bestätigt") && !!document.querySelector(".maf-name[aria-pressed=true]")`, 3000), "danach steht „✓ Bestätigt“, der Name bleibt markiert");
    const opfer = wer("judge").name, sab = wer("sab"), hexe = wer("witch"), amor = wer("cupid"), seher = wer("seer"), det = wer("det");
    t = await schritt(sab, 0, wer("boss").name); ok(/Ungültige Wahl/.test(t) && !(await sab.t.ev("V.mine.act")), "Mafia kann keinen Partner wählen: " + t);
    for (const r of ["boss", "sab", "bomber", "blackmail"]){ t = await schritt(wer(r), 0, opfer); ok(new RegExp("Bestätigt · " + opfer).test(t), r + " wählt das Opfer"); }
    ok(!(await sab.t.ev("V.mine.done")) && !(await G.tv.ev("V.closing")), "Nacht wartet auf Schritt 2");
    ok(/Bestätigt\.$/.test(await schritt(sab, 1, "Niemand")), "Saboteur: heute nicht"); ok(/Bestätigt\.$/.test(await schritt(wer("bomber"), 1, wer("cit").name)), "Bombenleger legt die Bombe"); ok(/Bestätigt\.$/.test(await schritt(wer("blackmail"), 1, wer("mayor").name)), "Erpresser wählt"); ok(/Keine Aufgabe/.test(await schritt(wer("boss"), 1, "Niemand")), "Pate: Schritt 2 leer");
    t = await schritt(hexe, 0, opfer); ok(t.includes(opfer + " heilen") && await hexe.t.ev("V.mine.potions.healNow"), "Hexe heilt das Opfer: " + t);
    t = await schritt(hexe, 0, "Niemand"); ok(/nicht heilen/.test(t) && !(await hexe.t.ev("V.mine.potions.healNow")), "und nimmt es zurück: " + t); t = await schritt(hexe, 0, opfer); ok(await hexe.t.ev("V.mine.potions.healNow"), "und heilt doch");
    ok(/Kein Gift/.test(await schritt(hexe, 1, "Niemand")), "kein Gift");
    await schritt(amor, 0, amor.name); t = await schritt(amor, 1, seher.name); ok((await amor.t.ev("V.mine.love.length")) === 2, "Amor verkuppelt zwei: " + t);
    t = await schritt(amor, 1, det.name); ok(await amor.t.ev(`V.mine.love.map(mafName).sort().join()`) === [amor.name, det.name].sort().join(), "Amor tauscht die zweite Person: " + t);
    t = await schritt(det, 0, wer("bomber").name); ok(/Mafia\./.test(t) && !/Keine Mafia/.test(t), "Detektiv sieht das Ergebnis: " + t); t = await schritt(seher, 0, wer("mayor").name); ok(/Rolle · Bürgermeister/.test(t), "Seher sieht die Rolle: " + t);
    ok(/Bestätigt/.test(await schritt(wer("vig"), 0, "Niemand")), "Vigilante schießt nicht"); ok(/Bestätigt/.test(await schritt(wer("doc"), 0, wer("doc").name)), "Arzt schützt sich selbst");
    ok(!(await G.tv.ev("V.closing")), "Nacht wartet noch auf den Rest");
    for (const p of P) if (["cit", "mayor", "judge", "wild"].includes(p.rolle)) ok(/Bestätigt/.test(await schritt(p, 0, sab.name)), p.rolle + " nennt einen Verdacht");
    ok(await G.phase("morning"), "alle fertig: Morgen kommt von selbst"); ok(await G.tv.ev("V.news.saved && !V.news.victim && V.news.savedBy === 'witch'"), "Heiltrank hat gewirkt"); ok(await G.tv.ev("V.news.muted") === wer("mayor").name, "Erpressung hat gewirkt");
    await G.tv.ev(`host("next")`); ok(await G.phase("day"), "Tag"); await Promise.all(P.map(p => p.t.bis(`V.phase === "day" && !!document.querySelector(".maf-drei")`)));
    for (const p of P){ await p.t.ev(`T.taste("Geheime Aktion")`); p.aktion = await p.t.ev("T.halte()"); p.bild = (await p.t.ev("T.aussen()")).replace(p.name, ""); }
    ok(new Set(P.map(p => p.bild.replace(/\s+/g, " ").replace(/^.*Partie/, ""))).size === 1, "„Geheime Aktion“ sieht bei allen gleich aus"); ok(/Keine geheime Aktion/.test(wer("cit").aktion), "Bürger: keine Aktion"); ok(/Dich zeigen/.test(wer("mayor").aktion), "Bürgermeister: " + wer("mayor").aktion);
    await schritt(wer("mayor"), null, "Niemand"); ok(!(await G.tv.ev("V.mayor")), "„Niemand“ löst nichts aus"); await schritt(wer("mayor"), null, wer("mayor").name); ok(await G.tv.ev("V.mayor") === wer("mayor").name, "Bürgermeister zeigt sich");
    const ziel = wer("vig").name; t = await schritt(wer("judge"), null, ziel); ok(t.includes("Urteil · " + ziel) && await G.phase("verdict") && await G.tv.ev("V.verdict.out") === ziel, "Richter urteilt allein: " + t);
  } catch(e){ ok(false, "ABBRUCH " + e.message.slice(0, 400)); }
  G.ende();
}
const sichtbar = (p, text) => p.t.bis(`T.aussen().includes(${JSON.stringify(text)})`, 3500);
async function tipp(p, ziel, danach){
  if (!await p.t.bis(`[...document.querySelectorAll(".maf-aufruf button:enabled, .handy-fuss button:enabled")].some(e => e.textContent.trim() === ${JSON.stringify(ziel.name || ziel)} || e.querySelector("span:last-of-type")?.textContent === ${JSON.stringify(ziel.name || ziel)})`, 2500)) throw Error(p.rolle + ": Taste fehlt in " + await p.t.ev("T.aussen()"));
  await p.t.ev(`T.${typeof ziel === "string" ? "taste" : "tippe"}(${JSON.stringify(ziel.name || ziel)})`);
  if (!await sichtbar(p, danach)) throw Error(p.rolle + ": erwartet „" + danach + "“, gesehen " + await p.t.ev("T.aussen()"));
}
async function neu(p){
  await p.t.ev("location.reload(); 1");
  if (!await p.t.bis("V && V.mine && V.mine.myStep && document.readyState === 'complete' && !window.T")) throw Error("Neuladen: " + p.rolle);
  await p.t.ev(HELFER);
}
async function augenZu(){
  const G = await partie(2, "Augen zu", "Ada Bob Cleo Dino Ella Finn Gina Hugo".split(" "), ["sab", "vig", "medium", "hunter"], "eyes"), { P, wer, ok, schritt } = G;
  const dran = async (step, p) => { await G.phase("night", step); return p.t.bis(`V.step === "${step}" && V.mine.myStep`); };
  try {
    await Promise.all(P.map(p => p.t.ev(`T.taste("Ich bin bereit")`))); ok(await G.phase("night"), "Nacht beginnt");
    const sab = wer("sab"), maf = wer("mafia"), opfer = wer("cit").name, det = wer("det");
    await dran("mafia", sab);
    ok(await sichtbar(det, "Augen zu") && await det.t.ev('!document.querySelector(".maf-name, .maf-reiter, [data-halten]")'), "Schlafende sehen nur den Hinweis");
    await tipp(sab, wer("cit"), "Tippe zum Ändern");
    ok(await sichtbar(maf, sab.name + " wählt " + opfer), "Partnerwahl steht offen da");
    await tipp(maf, det, "Tippe zum Ändern");
    ok(await sichtbar(sab, maf.name + " wählt " + det.name) && await sichtbar(sab, "dieselbe Person"), "Uneinig: Partnerwahl und Hinweis");
    await tipp(maf, wer("cit"), "Euer Opfer");
    ok(await sichtbar(sab, "Wen willst du sabotieren?"), "Erst nach Einigung kommt die zweite Frage");
    ok(await sab.t.ev('[...document.querySelectorAll(".maf-aufruf .maf-name, .handy-fuss button")].every(b => b.disabled)'), "Zweite Frage ist kurz gesperrt (Doppeltipp)");
    await tipp(sab, "Heute nicht", "Augen zu");
    ok(await G.tv.bis('V.step !== "mafia"', 6000), "Mafia fertig: der Erzähler geht weiter");
    const doc = wer("doc"), vig = wer("vig");
    await dran("doc", doc); await tipp(doc, doc, "Du schützt " + doc.name + ".");
    await dran("det", det);
    ok(await sichtbar(det, "Wen willst du prüfen?") && await det.t.ev(`!document.querySelector(".maf-reiter, [data-halten], .handy-fuss button") &&
      [...document.querySelectorAll(".maf-name span:last-of-type")].map(e => e.textContent).join() === V.mine.targets.map(mafName).join() &&
      document.querySelector(".maf-liste").scrollHeight <= document.querySelector(".maf-liste").clientHeight + 1`), "Detektiv: nur erlaubte Ziele, ohne Scrollen oder Bestätigung");
    await det.t.bild("detektiv-wahl");
    const ergebnis = sab.name + " gehört zur Mafia.";
    await tipp(det, sab, ergebnis); await det.t.bild("detektiv-ergebnis");
    await neu(det);
    ok(await sichtbar(det, ergebnis) && await det.t.ev('!document.querySelector(".maf-name")'), "Ergebnis bleibt nach dem Neuladen");
    await dran("vig", vig); await tipp(vig, "Nicht schießen", "Du behältst die Kugel.");
    let t;
    ok(await G.phase("morning") && await G.tv.ev("V.news.victim") === opfer, "Morgen: das Opfer stimmt");
    await G.tv.ev(`host("next")`); await G.phase("day"); await G.tv.ev(`host("next")`); await G.phase("vote");
    const ziel = wer("hunter"); await Promise.all(P.filter(p => p.rolle !== "cit" && p !== ziel).map(async p => { await p.t.bis(`V.phase === "vote"`); p.wahl = await schritt(p, null, ziel.name, "Stimme bestätigen"); }));
    await ziel.t.bis(`V.phase === "vote"`); await schritt(ziel, null, "Niemand", "Stimme bestätigen");
    ok(det.wahl.includes("Stimme · " + ziel.name), "Stimme: " + det.wahl); ok(await G.phase("verdict") && await G.tv.ev("V.verdict.out") === ziel.name, "alle haben gewählt: Urteil");
    await G.tv.ev(`host("next")`); ok(await G.phase("hunt", "aim"), "der Mujahid darf schießen"); await ziel.t.bis("!!V.mine.hunting"); t = await schritt(ziel, null, maf.name); ok(await G.phase("hunt", "shot") && await G.tv.ev("V.hunt.target") === maf.name, "letzter Schuss trifft: " + t.slice(0, 90));
    ok(await G.phase("night"), "zweite Nacht"); await dran("mafia", sab);
    await tipp(sab, doc, "Wen willst du sabotieren?"); await tipp(sab, vig, "Du sabotierst " + vig.name);
    await dran("doc", doc);
    ok(!await doc.t.ev('V.mine.targets.includes(V.you.id)'), "Arzt darf sich nicht erneut schützen");
    await tipp(doc, det, "Du schützt " + det.name);
    await dran("det", det); await tipp(det, doc, doc.name + " gehört nicht zur Mafia.");
    const geist = wer("cit"), md = wer("medium"); await dran("medium", md); await tipp(md, geist, "Du rufst den Geist");
    ok(await sichtbar(geist, "Wen verdächtigst du?"), "Geist bekommt die Frage offen");
    await tipp(geist, sab, "Du verdächtigst " + sab.name);
    await dran("vig", vig);
    ok(await sichtbar(geist, "Augen zu") && !await geist.t.ev("V.mine.ghostCall"), "Geist schläft danach wieder");
  } catch(e){ ok(false, "ABBRUCH " + e.message.slice(0, 400)); }
  G.ende();
}
async function sonderrollen(){
  const G = await partie(3, "Augen zu mit Sonderrollen", "Ida Jan Kai Lea Mia Noa Oli Pia".split(" "), ["cupid","witch","seer","bomber","blackmail"], "eyes"), { wer, ok } = G;
  try {
    const amor = wer("cupid"), hexe = wer("witch"), bm = wer("bomber"), er = wer("blackmail"), ziel = wer("cit");
    await Promise.all(G.P.map(p => p.t.ev('T.taste("Ich bin bereit")')));
    await G.phase("night", "cupid"); await tipp(amor, ziel, "In wen verliebt sich " + ziel.name);
    await neu(amor);
    ok(await sichtbar(amor, "In wen verliebt sich " + ziel.name) && await amor.t.ev('document.querySelectorAll(".maf-name").length === 7'), "Amor: erste Person nach Neuladen ausgeschlossen");
    await tipp(amor, hexe, "sind verliebt.");
    await G.phase("night", "mafia"); await tipp(bm, ziel, "Tippe zum Ändern"); await tipp(er, ziel, "Wen willst du erpressen?");
    await tipp(er, wer("doc"), "Du erpresst "); await tipp(bm, "Heute nicht", "Augen zu");
    await G.phase("night", "witch"); await tipp(hexe, "Nicht heilen", "Wen willst du vergiften?");
    await neu(hexe);
    ok(await sichtbar(hexe, "Wen willst du vergiften?"), "Hexe: nach Neuladen beim Gift");
    await tipp(hexe, "Kein Gift", "Du behältst das Gift.");
    await G.phase("night", "doc"); await tipp(wer("doc"), wer("doc"), "Du schützt ");
    await G.phase("night", "det"); await tipp(wer("det"), er, "gehört zur Mafia.");
    await G.phase("night", "seer"); await tipp(wer("seer"), hexe, hexe.name + " ist Hexe.");
    ok(await G.phase("morning"), "Alle Zusatzfragen und Seher erledigt");
  } catch(e){ ok(false, "ABBRUCH " + e.message.slice(0, 400)); }
  G.ende();
}
(async () => { for (let i = 0; i < 40; i++){ try { await fetch(`http://localhost:${PORT}/json/list`); await fetch(`http://localhost:${SP}/ping`); break; } catch(e){ await sleep(250); } }
  await Promise.all([handyNacht(), augenZu()]); await sonderrollen(); done(); })().catch(e => { check(false, "ABBRUCH " + e.message); done(); });
