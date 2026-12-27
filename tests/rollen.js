// Neue Mafia-Rollen (Server auf 3011): Hexe, Mujahid, Amor, Bodyguard, Clown, Dorfdepp, Alter Mann, Serienmörder,
// Seher, Spurenleser, Richter, Saboteur, Bombenleger, Erpresser, Totenbeschwörer, Zwillinge, Henker, Wolfskind, Überlebender
const B = "http://localhost:3011";
const post = async (p, d) => { const r = await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) }); return { status:r.status, ...(await r.json().catch(() => ({}))) }; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function sse(q){ const st = { v:null }; fetch(B + "/events?" + new URLSearchParams(q)).then(async r => { const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
  for (;;){ const { value, done } = await rd.read(); if (done) break; b += d.decode(value, { stream:true }); let i;
    while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), m = blk.match(/^data: (.*)$/m); b = b.slice(i + 2); if (m && !/^event:/m.test(blk)) st.v = JSON.parse(m[1]); } } }).catch(() => {}); return st; }
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
async function until(fn, ms = 8000){ const t = Date.now(); while (Date.now() - t < ms){ try { if (fn()) return true; } catch(e){} await sleep(50); } return false; }
const NAMES = ["Ali","Bea","Cem","Dana","Emre","Fatma","Gül","Hans","Ines","Jan"];
async function room(n, extra){
  const H = await post("create", {}), hs = sse({ room:H.room, host:H.hostToken }), host = (d, x) => post("host", { room:H.room, hostToken:H.hostToken, do:d, ...x });
  let lastK = ""; const iv = setInterval(() => { const v = hs.v; if (v && v.narrKey && v.narrKey !== lastK){ lastK = v.narrKey; host("narrDone", { key:v.narrKey }); } }, 50);
  const P = []; for (const name of NAMES.slice(0, n)){ const j = await post("join", { room:H.room, name }); P.push({ name, token:j.token, s:sse({ room:H.room, token:j.token }) }); }
  const act = (p, d, x) => post("act", { room:H.room, token:p.token, do:d, ...x });
  const V = () => hs.v, me = p => p.s.v, id = p => me(p).you.id, role = p => me(p).mine.role;
  await until(() => V().teams.flatMap(t => t.members).filter(m => m.online).length === n);
  await host("start", { game:"mafia", opts:{ rounds:1, time:120, night:"phone", extra } });
  await until(() => V().phase === "roles" && P.every(p => me(p).game === "mafia" && me(p).mine && me(p).mine.role));
  const by = r => P.filter(p => role(p) === r), one = r => by(r)[0];
  // Nacht im Handy-Modus: wer noch nichts getippt hat und muss, tippt irgendein gültiges Ziel (Verdacht)
  const rest = async () => { await sleep(200); for (const p of P){ const m = me(p).mine; if (m.alive && !m.act && m.targets.length && m.role !== "cupid") await act(p, "mafAct", { id:["vig","witch","medium"].includes(m.role) ? "skip" : m.targets[0] }); } };
  const night = async () => { for (const p of P) await act(p, "mafReady"); await until(() => V().phase === "night" && P.every(p => me(p).phase === "night")); };
  const count = () => { const c = {}; P.forEach(p => { const r = role(p); c[r] = (c[r] || 0) + 1; }); return JSON.stringify(Object.keys(c).sort().map(k => k + ":" + c[k])); };
  return { host, P, act, V, me, id, role, by, one, rest, night, count, stop:() => clearInterval(iv) };
}
(async () => {
  console.log("Hexe, Mujahid, Amor");
  { const g = await room(8, ["witch","hunter","cupid"]), { act, V, me, id, one, by, host } = g;
    ok(g.count() === '["cit:1","cupid:1","det:1","doc:1","hunter:1","mafia:2","witch:1"]', "8 Personen: " + g.count());
    const [M0, M1] = by("mafia"), H = one("hunter"), C = one("cit"), W = one("witch"), DOC = one("doc"), CU = one("cupid");
    await g.night();
    ok(me(CU).mine.targets.length === 8 && Array.isArray(me(CU).mine.love), "Amor darf zwei Verliebte wählen");
    await act(CU, "mafLove", { id:id(H) }); await act(CU, "mafLove", { id:id(C) });
    await act(M0, "mafAct", { id:id(H) }); await act(M1, "mafAct", { id:id(H) });
    await act(DOC, "mafAct", { id:id(DOC) });
    await until(() => me(W).mine.prey === H.name);
    ok(me(W).mine.prey === H.name && me(W).mine.potions.heal && me(W).mine.potions.poison, "Hexe sieht das Opfer der Mafia und hat beide Tränke");
    await act(W, "mafAct", { id:id(M0) });
    await g.rest();
    ok(await until(() => V().phase === "morning"), "Morgen");
    const n = V().news, hows = n.more.map(m => m.how + ":" + m.name).sort().join(",");
    ok(n.victim === H.name && hows === ["love:" + C.name, "poison:" + M0.name].sort().join(","), "Opfer " + H.name + ", Gift trifft " + M0.name + ", " + C.name + " stirbt vor Liebeskummer (" + hows + ")");
    ok(me(C).mine.lover === H.name && me(H).mine.lover === C.name, "die Verliebten kennen sich");
    await host("next"); ok(await until(() => V().phase === "hunt" && me(H).mine.hunting), "der tote Mujahid darf noch schießen");
    ok(me(H).mine.hunting.includes(id(M1)) && !me(H).mine.hunting.includes(id(H)), "Mujahid zielt auf Lebende");
    await act(H, "mafShoot", { id:id(M1) });
    ok(await until(() => V().phase === "over", 12000) && V().winner === "town", "Mujahid trifft die letzte Mafia: Die Stadt gewinnt");
    ok(V().hunt.target === M1.name && !me(W).mine.potions.poison && me(W).mine.potions.heal, "Hexe hat nur das Gift verbraucht");
    g.stop(); }

  console.log("Bodyguard, Clown, Dorfdepp");
  { const g = await room(8, ["guard","clown","fool"]), { act, V, me, id, one, by, host } = g;
    ok(g.count() === '["cit:1","clown:1","det:1","doc:1","fool:1","guard:1","mafia:2"]', "8 Personen: " + g.count());
    const M = by("mafia"), GU = one("guard"), C = one("cit"), E = one("clown"), DET = one("det"), F = one("fool"), DOC = one("doc");
    await g.night();
    for (const m of M) await act(m, "mafAct", { id:id(C) });
    await act(GU, "mafAct", { id:id(C) }); await act(DOC, "mafAct", { id:id(DOC) });
    await act(DET, "mafAct", { id:id(M[0]) }); await sleep(150);
    ok(me(DET).mine.checks[0].mafia, "Detektiv findet die Mafia (kein Ablenken mehr)");
    await g.rest();
    ok(await until(() => V().phase === "morning"), "Morgen");
    ok(V().news.saved && V().news.savedBy === "guard" && !V().news.victim && V().news.more.some(m => m.how === "guard" && m.name === GU.name), "der Bodyguard stirbt statt " + C.name);
    await host("next"); await until(() => V().phase === "day");
    ok(me(E).mine.canClown && !me(E).mine.dayTargets.includes(id(E)), "Clown darf am Tag aufdecken");
    ok(V().prog.find(p => p.id === id(DET)).role === null, "Detektiv ist noch geheim");
    await act(E, "mafClown", { id:id(DET) });
    ok(await until(() => V().prog.find(p => p.id === id(DET)).role === "Detektiv") && me(C).prog.find(p => p.id === id(DET)).role === "Detektiv" && V().clown.name === DET.name, "Clown deckt den Detektiv vor allen auf");
    ok(!me(E).mine.canClown && me(E).mine.clownUsed, "nur einmal pro Partie");
    await host("next"); await until(() => V().phase === "vote");
    for (const p of g.P) if (me(p).mine.alive && p !== F) await act(p, "mafVote", { id:id(F) });
    await act(F, "mafVote", { id:id(C) });
    ok(await until(() => V().phase === "verdict"), "Urteil");
    ok(V().verdict.fool && me(F).mine.alive && !me(F).mine.canVote && V().prog.find(p => p.id === id(F)).role === "Dorfdepp", "der Dorfdepp überlebt die Rauswahl, darf aber nicht mehr abstimmen");
    g.stop(); }

  console.log("Alter Mann, Serienmörder");
  { const g = await room(8, ["elder","killer"]), { act, V, me, id, one, by, host } = g;
    const M = by("mafia"), EL = one("elder"), K = one("killer"), DOC = one("doc"), C = by("cit")[0];
    ok(EL && K && by("cit").length === 2, "8 Personen: " + g.count());
    await g.night();
    for (const m of M) await act(m, "mafAct", { id:id(EL) });
    await act(K, "mafAct", { id:id(C) }); await act(DOC, "mafAct", { id:id(DOC) });
    await g.rest();
    ok(await until(() => V().phase === "morning"), "Morgen");
    ok(V().news.savedBy === "elder" && me(EL).mine.alive && V().news.more.some(m => m.how === "killer" && m.name === C.name), "Alter Mann übersteht den Angriff, der Serienmörder erwischt " + C.name);
    g.stop(); }

  console.log("Seher, Spurenleser, Richter");
  { const g = await room(8, ["seer","tracker","judge"]), { act, V, me, id, one, by, host } = g;
    const M = by("mafia"), S = one("seer"), T = one("tracker"), J = one("judge"), DOC = one("doc"), C = one("cit");
    ok(S && T && J, "8 Personen: " + g.count());
    await g.night();
    await act(S, "mafAct", { id:id(M[0]) }); await sleep(150);
    ok(me(S).mine.visions[0].role === "Mafia", "der Seher sieht die genaue Rolle");
    for (const m of M) await act(m, "mafAct", { id:id(C) });
    await act(T, "mafAct", { id:id(M[0]) }); await act(DOC, "mafAct", { id:id(DOC) });
    await g.rest();
    ok(await until(() => V().phase === "morning"), "Morgen");
    ok(me(T).mine.tracks[0].visit === C.name, "der Spurenleser sieht, dass " + M[0].name + " bei " + C.name + " war");
    await host("next"); await until(() => V().phase === "day"); await host("next"); await until(() => V().phase === "vote");
    ok(me(J).mine.canJudge, "Richter kann die Abstimmung abbrechen");
    await act(J, "mafJudge");
    ok(await until(() => V().phase === "verdict") && V().verdict.cancel && !V().verdict.out, "Abstimmung abgebrochen, niemand fliegt");
    ok(!me(J).mine.canJudge && me(J).mine.judgeUsed, "nur einmal pro Partie");
    g.stop(); }

  console.log("Richter urteilt allein");
  { const g = await room(8, ["judge"]), { act, V, me, id, one, by, host } = g;
    const J = one("judge"), C = by("cit")[0], DOC = one("doc"), M = by("mafia");
    ok(J, "8 Personen: " + g.count());
    await g.night();
    for (const m of M) await act(m, "mafAct", { id:id(C) });
    await act(DOC, "mafAct", { id:id(C) });
    await g.rest();
    ok(await until(() => V().phase === "morning"), "Morgen");
    await host("next"); await until(() => V().phase === "day");
    ok(me(J).mine.canDecree && !me(J).mine.dayTargets.includes(id(J)), "Richter darf schon in der Diskussion urteilen");
    await act(J, "mafDecree", { id:id(M[0]) });
    ok(await until(() => V().phase === "verdict") && V().verdict.decree && V().verdict.out === M[0].name, "Richter wirft " + M[0].name + " allein raus, ohne Abstimmung");
    ok(!me(J).mine.canDecree && me(J).mine.decreeUsed, "nur einmal pro Partie");
    g.stop(); }

  console.log("Saboteur, Bombenleger");
  { const g = await room(8, ["sab","bomber"]), { act, V, me, id, one, host } = g;
    const SA = one("sab"), BO = one("bomber"), DOC = one("doc"), DET = one("det"), C = one("cit");
    ok(SA && BO && g.count().includes('"sab:1"'), "beide Mafia-Plätze sind Sonderrollen: " + g.count());
    ok(me(SA).mine.mates.length === 1 && me(SA).mine.mates[0].roleName === "Bombenleger", "Mafia sieht die Rollen der Partner");
    await g.night();
    ok(me(SA).mine.targets2.length > 0 && me(BO).mine.targets2.length > 0, "Saboteur und Bombenleger haben eine zweite Aufgabe");
    await act(SA, "mafAct", { id:id(DOC) }); await act(BO, "mafAct", { id:id(DOC) });
    await act(SA, "mafAct2", { id:id(DOC) }); await act(BO, "mafAct2", { id:id(DET) });
    await act(DOC, "mafAct", { id:id(DOC) });
    await g.rest();
    ok(await until(() => V().phase === "morning"), "Morgen");
    ok(V().news.victim === DOC.name, "der sabotierte Arzt kann sich nicht retten");
    ok(me(SA).mine.sabUsed && me(BO).mine.bomb === DET.name, "Sabotage verbraucht, Bombe liegt bei " + DET.name);
    await host("next"); await until(() => V().phase === "day"); await host("next"); await until(() => V().phase === "vote");
    for (const p of g.P) if (me(p).mine.alive && p !== BO) await act(p, "mafVote", { id:id(BO) });
    await act(BO, "mafVote", { id:id(C) });
    ok(await until(() => V().phase === "verdict" || V().phase === "over"), "Urteil");
    ok(V().verdict.out === BO.name && V().verdict.more.some(m => m.how === "bomb" && m.name === DET.name), "der Bombenleger reißt " + DET.name + " mit");
    g.stop(); }

  console.log("Henker, Überlebender");
  { const g = await room(8, ["exe","survivor"]), { me, one, P } = g, X = one("exe");
    ok(X && one("survivor"), "8 Personen: " + g.count());
    ok(me(X).mine.exeTarget && P.some(p => p.name === me(X).mine.exeTarget && g.role(p) !== "mafia"), "Henker hat ein unschuldiges Ziel");
    g.stop(); }

  console.log("Zwillinge, Wolfskind, Erpresser, Totenbeschwörer");
  { const g = await room(10, ["twin","wild","blackmail","medium"]), { act, V, me, id, one, by, host, P } = g;
    const T = by("twin"), W = one("wild"), BM = one("blackmail"), MD = one("medium"), DOC = one("doc");
    ok(T.length === 2 && W && BM && MD, "10 Personen: " + g.count());
    ok(me(T[0]).mine.twin === T[1].name && me(T[1]).mine.twin === T[0].name, "Zwillinge kennen sich");
    ok(me(W).mine.mentorPick && me(W).mine.mentorPick.length === 9, "Wolfskind wählt ein Vorbild");
    const victim = P.find(p => !["mafia","blackmail","wild","doc","medium"].includes(g.role(p)));
    await act(W, "mafMentor", { id:id(victim) });
    await g.night();
    for (const m of P.filter(p => ["mafia","blackmail"].includes(g.role(p)))) await act(m, "mafAct", { id:id(victim) });
    await act(BM, "mafAct2", { id:id(MD) }); await act(DOC, "mafAct", { id:id(DOC) });
    await g.rest();
    ok(await until(() => V().phase === "morning"), "Morgen");
    ok(V().news.victim === victim.name && V().muted === MD.name && !me(MD).mine.canVote, "Erpresser bringt " + MD.name + " zum Schweigen");
    await until(() => me(W).mine.turned);   // erfährt es erst, wenn der Erzähler es verkündet hat
    ok(me(W).mine.role === "mafia" && me(W).mine.turned && me(BM).mine.mates.some(m => m.name === W.name), "Wolfskind wechselt zur Mafia, als sein Vorbild stirbt");
    await host("next"); await until(() => V().phase === "day"); await host("next"); await until(() => V().phase === "vote");
    ok(!me(MD).mine.canVote, "Erpresste dürfen nicht abstimmen");
    await host("next"); await until(() => V().phase === "verdict" || V().phase === "over");
    if (V().phase === "verdict"){
      await host("next"); await until(() => V().phase === "night" && P.every(p => me(p).phase === "night"));
      ok(me(MD).mine.targets.includes(id(victim)), "Totenbeschwörer kann einen Geist rufen");
      await act(MD, "mafAct", { id:id(victim) }); await sleep(150);
      ok(me(victim).mine.ghostCall && me(victim).mine.ghostCall.targets.length > 0, "der Geist bekommt die Frage");
      await act(victim, "mafTip", { id:id(BM) });
      await g.rest();
      ok(await until(() => V().phase === "morning" || V().phase === "over"), "Morgen");
      ok(me(MD).mine.tips && me(MD).mine.tips[0] && me(MD).mine.tips[0].tip === BM.name, "Totenbeschwörer hört den Tipp des Geists");
    }
    g.stop(); }

  console.log("\n" + pass + " bestanden, " + fail + " fehlgeschlagen");
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log("ABBRUCH " + e.message); process.exit(1); });
