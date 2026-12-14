const B = "http://localhost:3011";
const post = async (p, d) => { const r = await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) }); return { status:r.status, ...(await r.json().catch(() => ({}))) }; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function sse(q){ const st = { v:null }; fetch(B + "/events?" + new URLSearchParams(q)).then(async r => { const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
  for (;;){ const { value, done } = await rd.read(); if (done) break; b += d.decode(value, { stream:true }); let i;
    while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), m = blk.match(/^data: (.*)$/m); b = b.slice(i + 2); if (m && !/^event:/m.test(blk)) st.v = JSON.parse(m[1]); } } }).catch(() => {}); return st; }
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
async function until(fn, ms = 8000){ const t = Date.now(); while (Date.now() - t < ms){ try { if (fn()) return true; } catch(e){} await sleep(50); } return false; }
(async () => {
  const H = await post("create", {}), hs = sse({ room:H.room, host:H.hostToken }), host = (d, x) => post("host", { room:H.room, hostToken:H.hostToken, do:d, ...x });
  { let lastK = ""; setInterval(() => { const v = hs.v; if (v && v.narrKey && v.narrKey !== lastK){ lastK = v.narrKey; host("narrDone", { key:v.narrKey }); } }, 50); }   // spielt den Fernseher-Erzähler: sofort fertig
  const P = []; for (const n of ["Ali","Bea","Cem","Dana","Emre","Fatma"]){ const j = await post("join", { room:H.room, name:n }); P.push({ name:n, token:j.token, s:sse({ room:H.room, token:j.token }) }); }
  const act = (p, d, x) => post("act", { room:H.room, token:p.token, do:d, ...x });
  const V = () => hs.v, me = p => p.s.v, id = p => me(p).you.id, role = p => me(p).mine.role;
  await until(() => V().teams.flatMap(t => t.members).filter(m => m.online).length === 6);
  console.log("Partie 1");
  await host("start", { game:"mafia", opts:{ rounds:3, time:120, night:"phone", extra:[] } });
  await until(() => V().phase === "roles" && P.every(p => me(p).game === "mafia" && me(p).mine));
  const by = r => P.filter(p => role(p) === r);
  let M = by("mafia"), DET = by("det")[0], DOC = by("doc")[0], CIT = by("cit");
  ok(M.length === 2 && DET && DOC && CIT.length === 2, "6 Personen: 2 Mafia, 1 Detektiv, 1 Arzt, 2 Bürger");
  ok(V().prog.every(p => p.role == null) && JSON.stringify(V()).indexOf('"mafia"') < 0 || V().prog.every(p => p.role == null), "Fernseher kennt keine Rollen");
  ok(P.every(p => me(p).prog.filter(x => x.id !== id(p)).every(x => x.role == null)), "kein Handy sieht fremde Rollen");
  ok(M.every(p => me(p).mine.mates.length === 1 && me(p).mine.mates[0].id === id(M.find(q => q !== p))) && [DET, DOC, ...CIT].every(p => me(p).mine.mates == null), "nur die Mafia kennt ihre Partner");
  for (const p of P) await act(p, "mafReady");
  ok(await until(() => V().phase === "night"), "alle bereit: Nacht 1 beginnt");
  await until(() => P.every(p => me(p).phase === "night"));
  ok(me(M[0]).mine.targets.every(t => !M.some(m => id(m) === t)), "Mafia kann keine Mafia auswählen");
  // Mafia uneinig, alle anderen fertig
  await act(M[0], "mafAct", { id:id(CIT[0]) }); await act(M[1], "mafAct", { id:id(CIT[1]) });
  await act(DOC, "mafAct", { id:id(CIT[0]) }); await act(DET, "mafAct", { id:id(M[0]) });
  for (const c of CIT) await act(c, "mafAct", { id:id(M[1]) });
  await sleep(200); ok(V().phase === "night", "Mafia uneinig: die Nacht läuft weiter");
  await until(() => me(M[1]).mine.mates[0].pick === "Cem" || true);
  ok(me(M[1]).mine.mates[0].pick === CIT[0].name, "Mafia sieht die Wahl des Partners");
  const chk = me(DET).mine.checks; ok(chk.length === 1 && chk[0].mafia === true, "Detektiv erfährt: " + chk[0].name + " ist Mafia");
  await act(DET, "mafAct", { id:id(DOC) }); await sleep(100);
  ok(me(DET).mine.checks.length === 1, "Detektiv: nur eine Überprüfung pro Nacht");
  await act(M[1], "mafAct", { id:id(CIT[0]) });
  ok(await until(() => V().phase === "morning"), "Mafia einig: der Morgen bricht an");
  ok(V().news.saved && !V().news.victim && V().prog.every(p => p.alive), "Arzt hat das Opfer gerettet, niemand raus");
  ok(V().news.suspect === M[1].name, "Verdacht der Bürger wird gezeigt");
  await host("next"); ok(await until(() => V().phase === "day"), "Diskussion beginnt");
  for (const p of P.slice(0, 4)) await act(p, "mafReady");
  ok(await until(() => V().phase === "vote"), "mehr als die Hälfte will abstimmen: Abstimmung");
  for (const p of P) if (p !== M[0]) await act(p, "mafVote", { id:id(M[0]) });
  await act(M[0], "mafVote", { id:"skip" });
  ok(await until(() => V().phase === "verdict"), "alle haben abgestimmt");
  ok(V().verdict.out === M[0].name && V().verdict.outRole === "Mafia" && V().prog.find(p => p.id === id(M[0])).role === "Mafia", "Mafia rausgewählt, Rolle wird aufgedeckt");
  const held = P.map(me);
  ok(held.every(v => v.hold === 1 && !v.verdict && !v.comment && v.prog.every(x => x.alive && (x.id === v.you.id || !x.role) && !x.voteFor)) && me(M[0]).mine.alive === true,
     "Handys: Urteil, Stimmen und Rolle bleiben geheim, bis der Erzähler es sagt");
  await host("narrShow", { key:V().narrKey, stage:1 });
  ok(await until(() => P.every(p => me(p).hold === 0 && me(p).verdict && me(p).verdict.out === M[0].name)), "Erzähler sagt den Namen: alle Handys zeigen das Urteil");
  ok(me(M[0]).mine.alive === false, "Ausgeschiedener sieht „Du bist raus“");
  await host("next"); await until(() => V().phase === "night" && P.every(p => me(p).phase === "night"));
  ok(!me(DOC).mine.targets.includes(id(CIT[0])), "Arzt darf nicht zweimal dieselbe Person beschützen");
  ok(me(M[0]).mine.targets.length === 0, "Ausgeschiedene haben keine Nachtaufgabe");
  await act(M[1], "mafAct", { id:id(CIT[1]) }); await act(DOC, "mafAct", { id:id(DOC) }); await act(DET, "mafAct", { id:id(M[1]) });
  for (const c of CIT) await act(c, "mafAct", { id:c === CIT[0] ? id(DOC) : id(CIT[0]) });
  ok(await until(() => V().phase === "morning"), "Nacht 2 vorbei");
  ok(V().news.victim === CIT[1].name && V().news.victimRole === "Bürger", "Bürger wurde erwischt, Rolle aufgedeckt");
  await host("next"); await until(() => V().phase === "day"); await host("next"); await until(() => V().phase === "vote");
  for (const p of [DET, DOC, CIT[0]]) await act(p, "mafVote", { id:id(M[1]) }); await act(M[1], "mafVote", { id:id(DET) });
  ok(await until(() => V().phase === "over"), "letzte Mafia raus: Partie vorbei");
  const pts = V().roundPts;
  ok(V().winner === "town" && pts[id(DET)] === 3 && pts[id(CIT[1])] === 2 && !pts[id(M[0])], "Stadt gewinnt: Überlebende +3, Ausgeschiedene +2, Mafia 0");
  ok(V().prog.every(p => p.role), "am Ende sind alle Rollen aufgedeckt");
  const oldM = M.map(id);

  console.log("Partie 2");
  await host("next"); await until(() => V().phase === "roles" && V().round === 1 && P.every(p => me(p).round === 1));
  M = by("mafia"); CIT = P.filter(p => role(p) !== "mafia");
  ok(M.every(p => !oldM.includes(id(p))), "faire Verteilung: diesmal sind andere die Mafia");
  await host("next"); await until(() => P.every(p => me(p).phase === "night"));
  // Nacht: Opfer = erster Nicht-Mafioso, Arzt schützt sich selbst
  const victims = CIT.filter(p => role(p) !== "doc");
  for (const m of M) await act(m, "mafAct", { id:id(victims[0]) });
  await host("next"); await until(() => V().phase === "morning");
  ok(V().news.victim === victims[0].name, "Mafia trifft: " + victims[0].name);
  await host("next"); await host("next"); await until(() => V().phase === "vote");
  // Gleichstand
  const alive = P.filter(p => me(p).mine.alive);
  await act(alive[0], "mafVote", { id:id(alive[1]) }); await act(alive[1], "mafVote", { id:id(alive[0]) });
  await host("next"); await until(() => V().phase === "verdict");
  ok(V().verdict.out == null && V().verdict.tie, "Gleichstand: niemand scheidet aus");
  await host("next"); await until(() => P.every(p => me(p).phase === "night"));
  for (const m of M) await act(m, "mafAct", { id:id(victims[1]) });
  await host("next");
  ok(await until(() => V().phase === "over") && V().winner === "mafia", "Mafia so viele wie der Rest: Mafia gewinnt (Nachricht: " + V().news.victim + ")");
  ok(M.every(p => V().roundPts[id(p)] === 3), "Mafia bekommt +3");
  await host("finish");
  ok(await until(() => V().phase === "end") && V().ranking.length === 6, "Spielende mit Rangliste: " + V().ranking.map(x => x.name + " " + x.score).join(", "));
  console.log("\n" + pass + " bestanden, " + fail + " fehlgeschlagen"); process.exit(fail ? 1 : 0);
})().catch(e => { console.error("ABBRUCH", e); process.exit(2); });
