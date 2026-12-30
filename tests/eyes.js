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
  console.log("Augen zu");
  await host("start", { game:"mafia", opts:{ rounds:1, time:120, extra:[] } });   // Standard = Augen zu
  await until(() => V().phase === "roles" && P.every(p => me(p).game === "mafia" && me(p).mine));
  const by = r => P.filter(p => role(p) === r), M = by("mafia"), DET = by("det")[0], DOC = by("doc")[0], CIT = by("cit");
  ok(V().nightMode === "eyes", "Standard ist „Augen zu“");
  for (const p of P) await act(p, "mafReady");
  await until(() => V().phase === "night");
  ok(V().step === "sleep" && JSON.stringify(V().steps) === '["sleep","mafia","doc","det"]', "Nacht beginnt mit „Alle schließen die Augen“, dann Mafia, Arzt, Detektiv");
  await until(() => P.every(p => me(p).phase === "night"));
  ok(P.every(p => !me(p).mine.myStep && me(p).mine.targets.length === 0), "beim Einschlafen hat niemand eine Aufgabe");
  const t0 = Date.now(); ok(await until(() => V().step === "mafia", 9000), "nach dem Einschlafen wird die Mafia aufgerufen");
  const sleepMs = Date.now() - t0; ok(sleepMs > 5500, "Einschlafen dauert fest ~7 s (" + Math.round(sleepMs / 100) / 10 + " s)");
  await until(() => P.every(p => me(p).step === "mafia"));
  ok(M.every(p => me(p).mine.myStep && me(p).mine.targets.length === 4) && [DET, DOC, ...CIT].every(p => !me(p).mine.myStep && !me(p).mine.targets.length), "nur die Mafia sieht ihre Aufgabe");
  await act(DOC, "mafAct", { id:id(CIT[0]) }); await act(DET, "mafAct", { id:id(M[0]) });
  await sleep(150); ok(!(me(DET).mine.checks || []).length, "Arzt und Detektiv können außerhalb ihres Schritts nichts tun");
  await act(M[0], "mafAct", { id:id(CIT[0]) }); await act(M[1], "mafAct", { id:id(CIT[1]) });
  await sleep(300); ok(V().step === "mafia" && !me(M[0]).mine.stepEnd && M.every(p => me(p).mine.done), "Uneinig: trotz beider Tipps noch Zeit zum Ändern");
  ok(V().prog.every(p => !p.acted), "Fernseher zeigt nicht, wer getippt hat");
  const f0 = Date.now(); await act(M[1], "mafAct", { id:id(CIT[0]) });
  ok(await until(() => V().step === "doc" && P.every(p => me(p).step === "doc"), 4000), "alle Mafiosi „Fertig“ → gleich weiter zum Arzt (" + Math.round((Date.now() - f0) / 100) / 10 + " s)");
  ok(me(DOC).mine.myStep && M.every(p => !me(p).mine.myStep) && !me(DOC).mine.done, "Arzt ist dran, „Fertig“ ist zurückgesetzt");
  await until(() => V().endAt);
  ok(Math.abs(V().endAt - Date.now() - 20000) < 500, "Arzt hat 20 Sekunden ab Ende der Ansage");
  await act(DOC, "mafAct", { id:id(CIT[0]) });
  ok(await until(() => V().step === "det" && P.every(p => me(p).step === "det"), 4000), "Arzt „Fertig“ → weiter zum Detektiv");
  await act(DET, "mafAct", { id:id(M[1]) }); await sleep(150);
  ok(me(DET).mine.checks.length === 1 && me(DET).mine.checks[0].mafia, "Detektiv sieht sein Ergebnis");
  const rest = V().endAt - Date.now();
  ok(rest > 3300 && rest <= 4000 && me(DET).mine.stepEnd, "Detektiv hat vier Sekunden zum Lesen");
  ok(await until(() => V().phase === "morning", 5000), "danach wird es automatisch Morgen");
  ok(V().news.saved && !V().news.victim, "Arzt hat gerettet");
  // Tag: Arzt rauswählen, dann prüfen, dass sein Schritt trotzdem kommt und gleich lang dauert
  await host("next"); await until(() => V().phase === "day"); await host("next"); await until(() => V().phase === "vote");
  for (const p of P) if (p !== DOC) await act(p, "mafVote", { id:id(DOC) });
  await act(DOC, "mafVote", { id:"skip" }); await until(() => V().phase === "verdict");
  ok(V().verdict.out === DOC.name, "Arzt rausgewählt");
  ok(JSON.stringify(V().ghost) === '["doc"]', "Fernseher plant die nächste Nacht schon mit totem Arzt: " + JSON.stringify(V().ghost));
  await host("next"); await until(() => V().step === "sleep");
  ok(JSON.stringify(V().steps) === '["sleep","mafia","doc","det"]' && JSON.stringify(V().ghost) === '["doc"]', "toter Arzt wird trotzdem aufgerufen (zum Verarschen)");
  await host("next"); await until(() => V().step === "mafia");
  for (const m of M) await act(m, "mafAct", { id:id(CIT[1]) });
  await host("next"); await until(() => V().step === "doc");
  const d0 = Date.now(); ok(await until(() => V().step === "det", 4000), "Schritt des toten Arztes ist nach dem Spruch gleich vorbei");
  ok(Date.now() - d0 > 900, "aber mit kurzer Pause (" + Math.round((Date.now() - d0) / 100) / 10 + " s)");
  await host("next"); await until(() => V().phase === "morning" || V().phase === "over");
  ok(V().news.victim === CIT[1].name, "Mafia-Opfer der 2. Nacht: " + CIT[1].name);
  await host("next"); await until(() => V().phase === "day");
  ok(!V().steps.includes("doc") && JSON.stringify(V().ghost) === "[]", "toter Arzt wird nur einmal verarscht, danach nicht mehr aufgerufen: " + JSON.stringify(V().steps));
  console.log("\n" + pass + " bestanden, " + fail + " fehlgeschlagen"); process.exit(fail ? 1 : 0);
})().catch(e => { console.error("ABBRUCH", e); process.exit(2); });
