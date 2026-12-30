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
  const P = []; for (const n of ["Ali","Bea","Cem","Dana"]){ const j = await post("join", { room:H.room, name:n }); P.push({ token:j.token, s:sse({ room:H.room, token:j.token }) }); }
  const act = (p, d, x) => post("act", { room:H.room, token:p.token, do:d, ...x }), V = () => hs.v;
  await until(() => V().teams.flatMap(t => t.members).filter(m => m.online).length === 4);
  await host("start", { game:"mafia", opts:{ rounds:1, time:120, extra:[] } });
  await until(() => V().phase === "roles");
  ok(V().narrating && !V().endAt && V().narrKey, "Rollen: Erzähler spricht, Zeit läuft noch nicht");
  ok(P[0].s.v.narrKey === undefined, "Handys bekommen keinen Erzähler-Schlüssel");
  for (const p of P) await act(p, "mafReady"); await sleep(400);
  ok(V().phase === "roles", "alle bereit, aber Erzähler spricht noch: Spiel wartet");
  await host("narrDone", { key:"falsch" }); await sleep(200);
  ok(V().phase === "roles" && V().narrating, "falscher Schlüssel wird ignoriert");
  await host("narrDone", { key:V().narrKey });
  ok(await until(() => V().phase === "night" && V().step === "sleep"), "Erzähler fertig + alle bereit: Nacht beginnt sofort");
  ok(V().narrating && !V().endAt, "„Augen zu“: Zeit wartet auf den Erzähler");
  await sleep(1500); const t0 = Date.now(); await host("narrDone", { key:V().narrKey }); await until(() => V().endAt);
  const left = V().endAt - t0; ok(left > 4000 && left < 6200, "„Augen zu“ dauert insgesamt mindestens 7 s (Rest " + (left / 1000).toFixed(1) + " s)");
  ok(await until(() => V().step === "mafia", 8000), "danach wird die Mafia aufgerufen");
  await sleep(500); const t1 = Date.now(); await host("narrDone", { key:V().narrKey }); await until(() => V().endAt);
  const l2 = V().endAt - t1; ok(l2 >= 31000 && l2 < 31500, "Mafia hat nach der Ansage 25 s plus 6 s in der ersten Nacht (" + (l2 / 1000).toFixed(1) + " s)");
  await host("next"); await until(() => V().step === "doc");
  ok(V().step === "doc" && V().narrating, "Host-Knopf „Weiter“ geht auch während einer Ansage");
  console.log(`\n${pass} bestanden, ${fail} fehlgeschlagen`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("ABBRUCH", e); process.exit(1); });
