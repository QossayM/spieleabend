// Sonderrollen: Pate, Narr, Bürgermeister, Vigilante (Server auf 3011)
const B = "http://localhost:3011";
const post = async (p, d) => { const r = await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) }); return { status:r.status, ...(await r.json().catch(() => ({}))) }; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function sse(q){ const st = { v:null }; fetch(B + "/events?" + new URLSearchParams(q)).then(async r => { const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
  for (;;){ const { value, done } = await rd.read(); if (done) break; b += d.decode(value, { stream:true }); let i;
    while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), m = blk.match(/^data: (.*)$/m); b = b.slice(i + 2); if (m && !/^event:/m.test(blk)) st.v = JSON.parse(m[1]); } } }).catch(() => {}); return st; }
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
async function until(fn, ms = 8000){ const t = Date.now(); while (Date.now() - t < ms){ try { if (fn()) return true; } catch(e){} await sleep(50); } return false; }
const NAMES = ["Ali","Bea","Cem","Dana","Emre","Fatma","Gül","Hans"];
async function room(n, opts, auto = true){
  const H = await post("create", {}), hs = sse({ room:H.room, host:H.hostToken }), host = (d, x) => post("host", { room:H.room, hostToken:H.hostToken, do:d, ...x });
  const ctl = { auto };   // spielt den Erzähler: sofort fertig (abschaltbar)
  let lastK = ""; const iv = setInterval(() => { const v = hs.v; if (ctl.auto && v && v.narrKey && v.narrKey !== lastK){ lastK = v.narrKey; host("narrDone", { key:v.narrKey }); } }, 50);
  const P = []; for (const name of NAMES.slice(0, n)){ const j = await post("join", { room:H.room, name }); P.push({ name, token:j.token, s:sse({ room:H.room, token:j.token }) }); }
  const act = (p, d, x) => post("act", { room:H.room, token:p.token, do:d, ...x });
  const V = () => hs.v, me = p => p.s.v, id = p => me(p).you.id, role = p => me(p).mine.role;
  await until(() => V().teams.flatMap(t => t.members).filter(m => m.online).length === n);
  await host("start", { game:"mafia", opts });
  await until(() => V().phase === "roles" && P.every(p => me(p).game === "mafia" && me(p).mine && me(p).mine.role));
  const by = r => P.filter(p => role(p) === r);
  return { H, host, P, act, V, me, id, role, by, ctl, stop:() => clearInterval(iv) };
}
const count = (g, n) => { const c = {}; g.P.forEach(p => { const r = g.role(p); c[r] = (c[r] || 0) + 1; }); return JSON.stringify(Object.keys(c).sort().map(k => k + ":" + c[k])); };
(async () => {
  console.log("Verteilung");
  for (const [n, want] of [[4, '["doc:1","jester:1","mafia:1","mayor:1"]'], [6, '["boss:1","det:1","doc:1","jester:1","mafia:1","mayor:1"]'],
                           [7, '["boss:1","cit:1","det:1","doc:1","jester:1","mafia:1","mayor:1"]'], [8, '["boss:1","cit:1","det:1","doc:1","jester:1","mafia:1","mayor:1","vig:1"]']]){
    const g = await room(n, { rounds:1, time:120 }); ok(count(g) === want, n + " Personen: " + count(g)); g.stop();
  }
  { const g = await room(6, { rounds:1, time:120, extra:["jester"] }); ok(count(g) === '["cit:1","det:1","doc:1","jester:1","mafia:2"]', "nur Narr eingeschaltet: " + count(g)); g.stop(); }

  console.log("Augen zu, 8 Personen: Pate, Detektiv, Vigilante, Morgen in Stufen");
  const g = await room(8, { rounds:1, time:120 });
  const { P, act, V, me, id, host, by } = g, [M] = by("mafia"), [BOSS] = by("boss"), [DET] = by("det"), [DOC] = by("doc"), [J] = by("jester"), [MY] = by("mayor"), [VIG] = by("vig"), [CIT] = by("cit");
  ok(V().setup.mafia === 2 && V().setup.boss === 1 && V().setup.vig === 1, "Host kennt die Aufstellung (2 Mafia, davon 1 Pate, 1 Vigilante)");
  ok(me(BOSS).mine.mates.length === 1 && me(BOSS).mine.mates[0].name === M.name && me(M).mine.mates[0].boss, "Mafia und Pate kennen sich, der Pate ist markiert");
  for (const p of P) await act(p, "mafReady");
  await until(() => V().phase === "night");
  ok(JSON.stringify(V().steps) === '["sleep","mafia","doc","det","vig"]', "Nacht: Mafia, Arzt, Detektiv, Vigilante");
  await host("next"); await until(() => V().step === "mafia" && P.every(p => me(p).step === "mafia"));
  ok(me(BOSS).mine.myStep && me(M).mine.myStep && !me(J).mine.myStep && !me(MY).mine.myStep, "Pate wacht mit der Mafia auf, Narr und Bürgermeister nicht");
  ok(!me(BOSS).mine.targets.includes(id(M)) && me(BOSS).mine.targets.includes(id(CIT)), "Pate kann keine Mafia als Opfer wählen");
  await act(M, "mafAct", { id:id(CIT) }); await act(BOSS, "mafAct", { id:id(CIT) });
  await host("next"); await until(() => V().step === "doc" && P.every(p => me(p).step === "doc"));
  await act(DOC, "mafAct", { id:id(DOC) });
  await host("next"); await until(() => V().step === "det" && P.every(p => me(p).step === "det"));
  await act(DET, "mafAct", { id:id(BOSS) }); await sleep(150);
  ok(me(DET).mine.checks.length === 1 && me(DET).mine.checks[0].mafia === false, "Detektiv hält den Paten für unschuldig");
  await host("next"); await until(() => V().step === "vig" && P.every(p => me(p).step === "vig"));
  ok(me(VIG).mine.myStep && me(VIG).mine.bullet && me(VIG).mine.targets.length === 7, "Vigilante ist dran und hat eine Kugel");
  await act(VIG, "mafAct", { id:id(M) }); await sleep(100);
  ok(V().preview && V().preview.news[0].victim === CIT.name && V().preview.news[0].shot === M.name, "Erzähler-Vorschau kennt Opfer und Schuss");
  g.ctl.auto = false;
  await host("next"); await until(() => V().phase === "morning");
  ok(V().news.victim === CIT.name && V().news.shot === M.name && V().news.shotRole === "Mafia", "Morgen: Mafia-Opfer " + CIT.name + ", Vigilante trifft " + M.name);
  await until(() => P.every(p => me(p).phase === "morning"));
  const Bea = DOC;
  ok(me(Bea).hold === 1 && !me(Bea).news && me(Bea).prog.find(p => p.id === id(CIT)).alive && me(Bea).prog.find(p => p.id === id(M)).alive, "Handy: noch nichts verraten, beide gelten als lebendig");
  await host("narrShow", { key:V().narrKey, stage:1 }); await sleep(200);
  ok(me(Bea).hold === 0 && me(Bea).news.victim === CIT.name && !me(Bea).news.shot && me(Bea).prog.find(p => p.id === id(M)).alive, "Stufe 1: Opfer sichtbar, Schuss noch geheim");
  await host("narrShow", { key:V().narrKey, stage:2 }); await sleep(200);
  ok(me(Bea).news.shot === M.name && !me(Bea).prog.find(p => p.id === id(M)).alive && me(Bea).prog.find(p => p.id === id(M)).role === "Mafia", "Stufe 2: Schuss sichtbar, " + M.name + " ist raus");
  g.ctl.auto = true; await host("narrDone", { key:V().narrKey });

  console.log("Tag: Bürgermeister zeigt sich, Narr wird rausgewählt");
  await host("next"); await until(() => V().phase === "day");
  ok(me(MY).mine.canShow && !me(J).mine.canShow, "nur der Bürgermeister kann sich zeigen");
  await act(J, "mafMayor"); await act(MY, "mafMayor"); await sleep(150);
  ok(V().mayor === MY.name && me(J).mayor === MY.name && me(J).prog.find(p => p.id === id(MY)).role === "Bürgermeister", "alle sehen den Bürgermeister");
  ok(!me(MY).mine.canShow, "zeigen geht nur einmal");
  await host("next"); await until(() => V().phase === "vote");
  // Narr: Bürgermeister (2) + Detektiv = 3; Vigilante: Pate + Arzt = 2; Pate: Narr + Vigilante = 2  → ohne doppelte Stimme wäre es Gleichstand
  await act(MY, "mafVote", { id:id(J) }); await act(DET, "mafVote", { id:id(J) });
  await act(BOSS, "mafVote", { id:id(VIG) }); await act(DOC, "mafVote", { id:id(VIG) });
  g.ctl.auto = false;
  await act(J, "mafVote", { id:id(BOSS) }); await act(VIG, "mafVote", { id:id(BOSS) });
  ok(await until(() => V().phase === "over"), "Partie vorbei");
  ok(V().verdict.out === J.name && V().winner === "jester" && V().roundPts[id(J)] === 3 && !V().roundPts[id(MY)], "der Narr gewinnt allein (+3), dank doppelter Bürgermeister-Stimme");
  await until(() => P.every(p => me(p).phase === "over"));
  ok(me(DOC).hold === 1 && !me(DOC).verdict && !me(DOC).winner, "Handy: Urteil noch geheim");
  await host("narrShow", { key:V().narrKey, stage:1 }); await sleep(200);
  ok(me(DOC).hold === 2 && me(DOC).verdict.out === J.name && !me(DOC).winner, "Stufe 1: Urteil sichtbar, Sieger noch nicht");
  await host("narrShow", { key:V().narrKey, stage:3 }); await sleep(200);
  ok(me(DOC).hold === 0 && me(DOC).winner === "jester", "Stufe 3: der Narr gewinnt, auch am Handy");
  g.stop();

  console.log("Alles am Handy, 8 Personen: Arzt flickt den Schuss, danach keine Kugel mehr");
  { const g = await room(8, { rounds:1, time:120, night:"phone" });
    const { P, act, V, me, id, host, by } = g, [M] = by("mafia"), [BOSS] = by("boss"), [DOC] = by("doc"), [J] = by("jester"), [VIG] = by("vig"), [CIT] = by("cit");
    for (const p of P) await act(p, "mafReady");
    await until(() => V().phase === "night" && P.every(p => me(p).phase === "night"));
    await act(M, "mafAct", { id:id(CIT) }); await act(BOSS, "mafAct", { id:id(CIT) });
    await act(DOC, "mafAct", { id:id(J) }); await act(VIG, "mafAct", { id:id(J) });
    for (const p of P) if (![M, BOSS, DOC, VIG].includes(p)) await act(p, "mafAct", { id:me(p).mine.targets[0] });
    ok(await until(() => V().phase === "morning", 9000), "alle fertig: es wird Morgen");
    ok(V().news.victim === CIT.name && !V().news.shot && V().news.shotSaved, "Arzt hat den Schuss geflickt, " + J.name + " lebt");
    await until(() => me(VIG).phase === "morning");
    ok(me(VIG).mine.bullet === false, "Kugel ist trotzdem verbraucht");
    for (let i = 0; i < 4 && V().phase !== "night"; i++){ await host("next"); await sleep(300); }
    ok(V().phase === "night", "zweite Nacht");
    await until(() => me(VIG).phase === "night" && me(VIG).night === 2);
    ok(me(VIG).mine.targets.length === 0, "Vigilante hat keine Ziele mehr");
    for (const p of P) if (p !== VIG && me(p).mine.alive) await act(p, "mafAct", { id:me(p).mine.targets.find(t => t !== id(J)) || me(p).mine.targets[0] });
    ok(await until(() => V().phase === "morning" || V().phase === "over", 9000), "ohne Kugel muss der Vigilante nicht tippen, die Nacht endet trotzdem");
    g.stop(); }
  console.log("\n" + pass + " bestanden, " + fail + " fehlgeschlagen"); process.exit(fail ? 1 : 0);
})().catch(e => { console.error("ABBRUCH", e); process.exit(2); });
