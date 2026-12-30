// Mafia-Zustände für measure.js: alle Phasen an TV und Handy, dazu jede Rolle an jedem Handy.
// Handy-Nacht: außen gleich. „Augen zu“: nur aufgerufene Rollen sehen die Wahl.
const PH = `window.__maf = {
  // Zustand nachstellen, ohne den Server zu bemühen: Felder von V und V.mine überschreiben
  setz(v, mine){ V = { ...V, ...v, mine:{ ...V.mine, ...mine } }; gehalten = null; mafWahl = { key:"" }; render(); return 1; },
  halt(an){ gehalten = an ? 1 : null; render(); return 1; },
  tippe(n){ const b = [...document.querySelectorAll(".maf-name")].at(n); b.click(); return 1; },
  reiter(n){ document.querySelectorAll(".maf-reiter button")[n].click(); return 1; },
  // Außenansicht: Aufbau, Texte und Maße aller Teile, ohne den Text im Feld
  aussen(ohneFeld){ return [...document.querySelectorAll(".maf-seite *")].filter(e => !(ohneFeld && e.closest(".maf-privat, .haupttaste") && !e.matches(".maf-privat, .haupttaste")) && !e.closest("svg *, .sch-zeit, .avatar *"))
    .map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [e.tagName, e.className.baseVal ?? e.className, e.children.length || (ohneFeld && e.matches(".haupttaste")) ? "" : e.textContent, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), s.color, s.backgroundColor, e.disabled || ""].join(";"); }).join("\\n"); },
  enge(){ const bad = [], f = document.querySelector(".maf-privat"); if (!f) return "Feld fehlt";
    for (const e of f.querySelectorAll("b,small")) if (e.scrollWidth > e.clientWidth + 1) bad.push("gekürzt: " + e.textContent);
    const l = document.querySelector(".maf-liste"); if (l.clientHeight < 58) bad.push("Liste zu niedrig: " + l.clientHeight);
    const m = document.querySelector(".handy-mitte"); if (m.scrollHeight > m.clientHeight + 1) bad.push("Mitte läuft über: " + (m.scrollHeight - m.clientHeight));
    return bad.join(", "); },
}; `;
module.exports = async ({ hs, ps, h, start, next, lobby, sleep, measure, post, tokens, extra, tag, bilder }) => {
  const fehler = [], soll = (c, m) => { if (!c){ fehler.push(m); console.log("  ✗ Mafia " + tag + ": " + m); } };
  const alles = async name => { await sleep(150); await Promise.all([...hs, ...ps].map(([x]) => x.ev("auflUhr.forEach(clearTimeout); auflUhr = []; auflPhase(null); 1")));   // Aufdecken ist durch
    await Promise.all([...hs, ...ps].map(async ([x, n]) => { const w = await measure(x); if (!/scrollY=\d+$/.test(w)) console.log((tag + "-" + name).padEnd(26), n.padEnd(4), w); }));
    if (bilder){ await hs[0][0].shot(`maf-${tag}-${name}-tv.png`); await ps[0][0].shot(`maf-${tag}-${name}-ph.png`); if (bilder > 1) await ps[1][0].shot(`maf-${tag}-${name}-ph360.png`); } };
  const ph = (e, n = "") => Promise.all(ps.map(async ([p, name]) => { const r = await p.ev(e); if (n && r) soll(false, n + " ph" + name + ": " + r); }));
  const tv = e => Promise.all(hs.map(([x]) => x.ev(e)));
  const phase = async (p, s) => { for (let i = 0; i < 60; i++){ if (await h.ev(`V.phase === ${JSON.stringify(p)} && ${s ? `V.step === ${JSON.stringify(s)}` : "true"}`)) return; await sleep(100); } throw Error("Mafia: Phase " + p + " kommt nicht, sondern " + await h.ev("V.phase + '/' + V.step")); };
  // Dieselbe Ansicht für jede Rolle. Alles in einem Aufruf, damit kein Server-Update dazwischenkommt.
  const gleich = (name, ohneFeld, varianten) => Promise.all(ps.map(async ([p, n]) => {
    const l = await p.ev(`(() => { const l = [], echt = V; let erste = null, wer = "";
      for (const [k, v, m, tun] of ${JSON.stringify(varianten)}){ V = echt; __maf.setz(v, m); if (tun) eval(tun);
        const eng = document.querySelector(".maf-privat") ? __maf.enge() : "", a = __maf.aussen(${ohneFeld}); if (eng) l.push(k + ": " + eng);
        if (erste === null){ erste = a; wer = k; } else if (a !== erste){ const x = erste.split("\\n"), y = a.split("\\n"), i = y.findIndex((z, j) => z !== x[j]); l.push(k + " sieht anders aus als " + wer + ": " + x[i] + " ↔ " + y[i]); } }
      V = echt; gehalten = null; render(); return l; })()`);
    l.forEach(t => soll(false, `${name} ph${n}: ${t}`)); }));
  const RUHE = `document.head.appendChild(Object.assign(document.createElement("style"), { id:"ruhe", textContent:"*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important}" })); 1`;   // Endzustand messen, nicht die Bewegung
  await tv("voiceOn = false; " + RUHE); await ph(PH + RUHE);

  await start("mafia", { extra, night:"phone", rounds:1 }); await phase("roles"); await sleep(400);
  await alles("rollen");
  const ids = await h.ev("V.prog.filter(p => p.inGame).map(p => p.id)"), namen = await h.ev("V.prog.filter(p => p.inGame).map(p => p.name)");
  const LANG = namen.reduce((a, b) => b.length > a.length ? b : a), langId = ids[namen.indexOf(LANG)];
  const NAMEN = { mafia:"Mafia", boss:"Pate", det:"Detektiv", doc:"Arzt", cit:"Bürger", mayor:"Bürgermeister", jester:"Narr", vig:"Vigilante", witch:"Hexe", hunter:"Mujahid", cupid:"Amor", guard:"Bodyguard", clown:"Clown", seer:"Seher", tracker:"Spurenleser", fool:"Dorfdepp", judge:"Richter", medium:"Totenbeschwörer", twin:"Zwilling", elder:"Alter Mann", spy:"Spion", sab:"Saboteur", bomber:"Bombenleger", blackmail:"Erpresser", killer:"Serienmörder", exe:"Henker", survivor:"Überlebender", wild:"Wolfskind" };
  const mate = [0, 1, 2].map(i => ({ id:ids[i], name:namen[i], roleName:"Mafia", alive:true, pick:null, done:false }));
  const LEER = { ready:false, act:null, act2:null, vote:null, myStep:false, done:false, stepEnd:false, targets:[], targets2:[], bullet:undefined, canShow:false, canVote:true, canJudge:false, canDecree:false, canClown:false, dayTargets:[], mates:null, checks:null, visions:null, tracks:null, tips:null, medium:undefined, potions:null, prey:null, love:null, mentorPick:null, ghostCall:null, hunting:null, alive:true };
  const mine = (role, x = {}) => ({ ...LEER, role, roleName:NAMEN[role], ...x });
  // Rollenkarte: jede Rolle passt gehalten auf jede Größe, verdeckt sehen alle gleich aus
  const boese = r => ["mafia", "boss", "spy", "sab", "bomber", "blackmail"].includes(r);
  const karten = Object.keys(NAMEN).map(r => [r, {}, mine(r, { mates:boese(r) ? mate : null, exeTarget:r === "exe" ? LANG : null, twin:r === "twin" ? LANG : null, lover:null, mentorPick:r === "wild" ? ids : null })]);
  await gleich("Rolle", false, karten);
  await gleich("Rolle/Auswahl", false, karten.map(k => [...k, "__maf.reiter(1)"]));
  await ph(`(() => { const l = [], echt = V;
    for (const [r, v, m] of ${JSON.stringify(karten)}){ V = echt; __maf.setz(v, m); __maf.halt(1);
      const k = document.querySelector(".geheimkarte"), b = k.getBoundingClientRect(), mitte = document.querySelector(".handy-mitte");
      const max = Math.max(...[...k.querySelectorAll("*")].filter(e => !e.closest("svg")).map(e => e.getBoundingClientRect().bottom));
      if (!k.textContent.includes(V.mine.roleName)) l.push(r + " fehlt"); if (max > b.bottom + 1) l.push(r + " läuft über um " + Math.round(max - b.bottom)); if (mitte.scrollHeight > mitte.clientHeight + 1) l.push(r + " scrollt um " + (mitte.scrollHeight - mitte.clientHeight)); }
    V = echt; __maf.setz({}, ${JSON.stringify(karten.find(k => k[0] === "exe")[2])}); __maf.halt(1); return l.join(", "); })()`, "Karte");
  if (bilder) await ps[0][0].shot(`maf-${tag}-karte-ph.png`);

  await next(); await phase("night"); await sleep(400);
  await tv("sse.close(); 1"); await ph("sse.close(); 1"); await alles("nacht-handy");   // danach überschreibt kein Server-Update die nachgestellten Zustände
  const N = await h.ev("V.night"), andere = ids.slice(0, 6).concat(langId);
  // Nacht: jede Rolle, mehrere Stände. Erst verdeckt, dann gehalten (Text im Feld ausgenommen)
  const nachtRollen = [["Bürger", mine("cit", { targets:ids })], ["Bürger fertig", mine("cit", { targets:ids, act:langId })], ["Mafia", mine("mafia", { mates:mate, targets:ids })], ["Mafia einig", mine("sab", { mates:mate.map(m => ({ ...m, pick:LANG })), targets:ids, act:langId, targets2:ids })],
    ["Saboteur verbraucht", mine("sab", { mates:mate, targets:ids, sabUsed:true })], ["Erpresser", mine("blackmail", { mates:mate, targets:ids, act:langId, targets2:ids, act2:langId })], ["Arzt", mine("doc", { targets:ids, act:langId })],
    ["Detektiv", mine("det", { targets:ids, act:langId, checks:[{ night:N, name:LANG, mafia:true }] })], ["Seher", mine("seer", { targets:ids, act:langId, visions:[{ night:N, name:LANG, role:"Totenbeschwörer" }] })],
    ["Hexe", mine("witch", { targets:ids, potions:{ heal:true, poison:true, healNow:false }, prey:LANG })], ["Hexe leer", mine("witch", { potions:{ heal:false, poison:false, healNow:false }, prey:LANG })], ["Amor", mine("cupid", { love:[langId] })], ["Amor später", mine("cupid")],
    ["Vigilante", mine("vig", { targets:ids, bullet:true })], ["Kugel weg", mine("vig", { bullet:false })], ["Totenbeschwörer", mine("medium", { medium:true })], ["Raus", mine("cit", { alive:false })], ["Geist", mine("cit", { alive:false, ghostCall:{ tip:null, targets:ids } })], ["Geist fertig", mine("cit", { alive:false, ghostCall:{ tip:LANG, targets:ids } })]];
  const verdeckt = tun => nachtRollen.map(([k, m]) => [k, { nightMode:"phone", step:null }, m, tun]);
  for (const s of [0, 1]){
    await gleich(`Handy-Nacht Schritt ${s + 1}`, false, verdeckt(`__maf.reiter(${s})`));
    await gleich(`Handy-Nacht Schritt ${s + 1} gehalten`, true, verdeckt(`__maf.reiter(${s}); __maf.halt(1)`));
    await gleich(`Handy-Nacht Schritt ${s + 1} vorgemerkt`, true, verdeckt(`__maf.reiter(${s}); __maf.tippe(${namen.indexOf(LANG)}); __maf.halt(1)`));
  }
  await gleich("Augen zu", false, nachtRollen.filter(([, m]) => !m.ghostCall).map(([k, m]) => [k, { nightMode:"eyes", step:"det" }, m]));
  const aufrufe = [
    ...nachtRollen.filter(([k]) => ["Mafia","Mafia einig","Erpresser","Arzt","Detektiv","Seher","Hexe","Vigilante","Geist","Geist fertig"].includes(k)),
    ...["doc","det","guard","seer","tracker","killer","medium"].map(r => [r, mine(r, { targets:ids })]),
    ["Amor", mine("cupid", { love:[langId], targets:ids })],
    ["Hexe Gift", mine("witch", { targets:ids, potions:{ heal:true, poison:true, decided:true, healNow:true }, prey:LANG })],
    ["Hexe nur Heiltrank", mine("witch", { potions:{ heal:true, poison:false }, prey:LANG })],
    ["Detektiv abgelenkt", mine("det", { act:langId, checks:[{ night:N, blocked:true }] })]
  ];
  await ph(`(() => { const echt = V, fehler = [];
    for (const [k, m] of ${JSON.stringify(aufrufe)}){
      __maf.setz({ nightMode:"eyes", step:m.ghostCall ? "medium" : m.role }, { ...m, myStep:m.alive });
      const f = document.querySelector(".maf-aufruf"), l = f?.querySelector(".maf-liste");
      if (!f || f.scrollWidth > f.clientWidth + 1 || f.querySelector(".maf-reiter, .maf-privat") ||
          [...f.querySelectorAll("strong, .aufgabe, .maf-name span")].some(e => e.scrollWidth > e.clientWidth + 1) ||
          (l && l.clientHeight < 58)) fehler.push(k);
    }
    V = echt; render(); return fehler.join(", "); })()`, "Aufruf zu eng");
  if (bilder){ await ph(`__maf.setz(${JSON.stringify({ nightMode:"phone", step:null })}, ${JSON.stringify(nachtRollen[5][1])}); __maf.tippe(3); __maf.halt(1)`); await ps[0][0].shot(`maf-${tag}-gehalten-ph.png`); }
  // Augen zu: Ansage, Aufruf, tote Rolle
  const setV = async v => { const j = JSON.stringify(v); await tv(`V = { ...V, ...${j} }; render(); 1`); await ph(`__maf.setz(${j}, {})`); };
  await setV({ nightMode:"eyes", step:"sleep", ghost:[], steps:["sleep", "mafia"] }); await alles("augen-zu");
  await setV({ step:"mafia" }); await alles("aufruf");
  await setV({ step:"medium", ghost:["medium"] }); await alles("aufruf-tot");

  // Ab hier alles nachgestellt, mit vollen Nachrichten
  const mehr = [{ name:LANG, how:"poison", role:"Totenbeschwörer" }, { name:namen[1], how:"love", role:"Bürgermeister" }];
  const news = { victim:LANG, victimRole:"Totenbeschwörer", saved:false, suspect:LANG, sus:4, shot:namen[2], shotRole:"Spurenleser", more:mehr, muted:LANG };
  await tv("mafiaFreigabe = () => window.__frei ?? 9; 1");
  await tv("__frei = 0; 1"); await setV({ phase:"morning", step:null, narrating:true, hold:1, wach:false, news }); await alles("vor-weckruf");
  for (const [x, n] of hs) soll(!(await x.ev("document.getElementById('stage').innerText")).includes(LANG), "TV " + n + " nennt das Opfer vor dem Erzähler");
  await ph(`document.querySelector(".maf-seite").innerText.includes(${JSON.stringify(LANG)}) ? "nennt das Opfer zu früh" : ""`, "Morgen");
  await ph("__maf.setz({ hold:1, wach:true }, {})"); await tv("mafTonStand = () => 1; render(); 1"); await alles("stadt-erwacht");
  await ph("__maf.setz({ hold:0, wach:false }, {})"); await tv("__frei = 9; render(); 1"); await alles("morgen-voll");
  await setV({ news:{ ...news, victim:null, victimRole:null, saved:true, savedBy:"guard", shot:null, more:[], muted:null } }); await alles("gerettet");

  // Tag und Abstimmung mit Hinweisen, danach „Geheime Aktion“ für jede Rolle gleich
  const oeffentlich = { mayor:LANG, muted:namen[1], clown:{ by:namen[2], name:LANG, role:"Totenbeschwörer" } };
  await setV({ phase:"day", narrating:false, news:null, ...oeffentlich }); await alles("tag");
  const tagRollen = [["Bürger", mine("cit")], ["Bürgermeister", mine("mayor", { canShow:true })], ["Clown", mine("clown", { canClown:true, dayTargets:andere })], ["Clown verbraucht", mine("clown", { clownUsed:true })], ["Richter", mine("judge", { canDecree:true, canJudge:true, dayTargets:andere })], ["Mafia", mine("mafia", { mates:mate })]];
  const AKTION = `[...document.querySelectorAll(".nebentaste")].find(b => b.textContent === "Geheime Aktion").click()`;
  for (const p of ["day", "vote"]){
    await gleich(p, false, tagRollen.map(([k, m]) => [k, { phase:p }, m]));
    await gleich(p + " Aktion", false, tagRollen.map(([k, m]) => [k, { phase:p }, m, AKTION]));
    await gleich(p + " Aktion gehalten", true, tagRollen.map(([k, m]) => [k, { phase:p }, m, `${AKTION}; __maf.tippe(${namen.indexOf(LANG)}); __maf.halt(1)`])); }
  await setV({ phase:"vote" }); await alles("abstimmung");
  await ph(AKTION + "; 1"); await alles("geheime-aktion");

  // Urteil mit allen Stimmen, letzte Wahl, letzter Schuss, Partieende
  const prog = await h.ev("V.prog"), zahl = prog.length, voteFor = i => i % 5 === 4 ? "niemanden" : i % 3 ? LANG : namen[1];
  const gewaehlt = prog.map((p, i) => ({ ...p, voteFor:voteFor(i), mayor:i === 3, ...(p.name === LANG ? { alive:false, role:"Totenbeschwörer" } : {}) }));
  const verdict = { out:LANG, outRole:"Totenbeschwörer", more:mehr };
  await tv("__frei = 0; 1"); await setV({ phase:"verdict", hold:1, prog:gewaehlt, verdict:null }); await alles("vor-urteil");
  await setV({ hold:0, verdict }); await tv("__frei = 9; render(); 1"); await alles("urteil");
  await setV({ verdict:{ out:null, tie:true, more:[] } }); await alles("gleichstand");
  const hunt = { name:LANG, step:"aim", target:null, more:[] };
  await setV({ phase:"hunt", step:"aim", hunt }); await alles("letzte-wahl");
  await ph(`__maf.setz({}, ${JSON.stringify(mine("hunter", { alive:false, hunting:ids.filter(i => i !== langId) }))}); __maf.tippe(2); __maf.halt(1); __maf.enge()`, "Letzter Schuss"); await alles("schuetze");
  await ph(`__maf.setz({}, ${JSON.stringify(mine("cit"))})`);
  await setV({ step:"shot", hunt:{ ...hunt, step:"shot", target:namen[1], targetRole:"Bürgermeister", more:mehr } }); await alles("schuss");
  const rollen = Object.values(NAMEN), fertig = prog.map((p, i) => ({ ...p, role:rollen[i % rollen.length], alive:i % 3 > 0 }));
  await setV({ phase:"over", step:null, hold:0, ann:"news", winner:"killer", prog:fertig, roundPts:Object.fromEntries(prog.map((p, i) => [p.id, i % 4 ? 0 : 3])) }); await alles("partieende");
  await tv("location.reload(); 1"); await ph("document.getElementById('ruhe').remove(); start(); 1"); await sleep(1500);   // Handys nicht neu laden: Sie teilen sich im Test den Speicher und damit den Namen
  await lobby(); console.log(`Mafia ${tag} (${zahl} Personen): ${fehler.length ? fehler.length + " Fehler" : "alle Rollen außen gleich"}`);
  return !fehler.length;
};
