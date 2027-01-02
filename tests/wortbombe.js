// Wortbombe: Halter-Knopf, Sperre, Teamwechsel, Einspruch, Knall, Punkte, nächste Runde, Ende (Server auf 3011)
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
  const P = []; for (const name of ["Ali", "Bea", "Cem", "Dana", "Emre"]){ const j = await post("join", { room:H.room, name }); P.push({ name, token:j.token, s:sse({ room:H.room, token:j.token }) }); }
  const act = (p, d, x) => post("act", { room:H.room, token:p.token, do:d, ...x });
  const V = () => hs.v, me = p => p.s.v, id = p => me(p).you.id, byId = i => P.find(p => id(p) === i), team = p => me(p).you.team;
  await until(() => V() && V().teams.flatMap(t => t.members).filter(m => m.online).length === P.length);

  console.log("Start");
  ok((await host("start", { game:"wb", opts:{ goal:3, fuse:"kurz", art:"teile" } })).ok, "Spiel startet");
  await until(() => P.every(p => me(p).game === "wb"));
  ok(V().phase === "ready" && V().goal === 3 && V().topic && V().topic.k !== "thema", "Bereit, Ziel 3, Silbenaufgabe: " + V().topic.k + " " + V().topic.t);
  const holder = () => byId(V().holder.id), others = () => P.filter(p => p !== holder());
  ok(V().holder && holder() && team(holder()) === V().turn, "Halter gehört zum Team am Zug");
  ok(P.filter(p => me(p).isHolder).length === 1 && me(holder()).isHolder, "genau ein Handy hat die Bombe");
  await act(others()[0], "wbPass");
  ok(V().phase === "ready", "andere können nicht zünden");
  const before = V().teamScores.slice();   // vor dem Zünden: die Bombe kann danach jederzeit knallen
  await act(holder(), "wbPass");
  await until(() => V().phase === "run");
  ok(V().phase === "run" && V().runAt && !("boomAt" in V()), "gezündet, Laufzeit bleibt geheim");

  console.log("Weitergeben");
  const h0 = holder(); await act(h0, "wbPass");
  ok(V().passN === 0 && holder() === h0, "Sperre: sofortiges Weitertippen zählt nicht");
  await sleep(1100);
  const n0 = V().passN; await act(holder(), "wbPass"); await until(() => V().passN === n0 + 1);
  ok(team(holder()) !== team(h0), "Bombe springt ins andere Team");
  const teams = [team(holder())];
  for (let i = 0; i < 2; i++){ await sleep(1050); const n = V().passN; await act(holder(), "wbPass"); await until(() => V().passN === n + 1); teams.push(team(holder())); }
  ok(teams[0] !== teams[1] && teams[1] !== teams[2], "Teams wechseln sich ab");
  ok(V().log.length === 3 && V().passes === 3, "TV zeigt die Übergaben");

  console.log("Einspruch");
  await sleep(1050);
  const giver = holder(), gt = team(giver), np = V().passN; await act(giver, "wbPass"); await until(() => V().passN === np + 1);
  const mate = P.find(p => p !== giver && team(p) === gt), rival = P.find(p => team(p) !== gt);
  ok(!me(mate).canObject && me(rival).canObject, "nur die Gegenseite darf Einspruch einlegen");
  await act(mate, "wbObject");
  ok(holder() !== giver, "Einspruch aus dem eigenen Team zählt nicht");
  await act(rival, "wbObject"); await until(() => holder() === giver);
  ok(holder() === giver && V().prev.obj && V().prev.byName === rival.name, "Einspruch: Bombe zurück zu " + giver.name);
  ok(V().log[V().log.length - 1].obj, "Übergabe ist als Einspruch markiert");
  const nAfter = V().passN; await act(rival, "wbObject");
  ok(V().passN === nAfter && holder() === giver, "zweiter Einspruch zählt nicht");

  console.log("Knall");
  ok(await until(() => V().phase === "boom", 40000), "Bombe knallt");
  const bt = V().boom.team;
  ok(V().teamScores.every((s, i) => s === before[i] + (i === bt ? 0 : 1)), "alle anderen Teams +1, Team mit Bombe nichts");
  ok(P.every(p => me(p).phase === "boom"), "alle Handys zeigen den Knall");
  await host("next"); await until(() => V().phase === "ready");
  ok(V().round === 2 && V().turn === bt && team(holder()) === bt, "Runde 2: das explodierte Team fängt an");

  console.log("Später Einspruch");   // in Runde 2: frische Zündschnur (mindestens 15 s), hier knallt noch nichts
  await act(holder(), "wbPass"); await until(() => V().phase === "run");
  await sleep(1050);
  const np2 = V().passN, t2 = team(holder()); await act(holder(), "wbPass"); await until(() => V().passN === np2 + 1);
  const late = P.find(p => team(p) !== t2); const h2 = holder();
  await sleep(4200);
  await act(late, "wbObject");
  ok(V().phase === "run" && holder() === h2, "Einspruch nach 4 Sekunden zählt nicht");

  console.log("Halter verlässt den Raum");
  const gone = holder(), gtm = team(gone);
  await host("kick", { id:id(gone) }); P.splice(P.indexOf(gone), 1);
  await until(() => V().holder && V().holder.id !== id(gone));
  ok(V().phase === "run" && holder() && team(holder()) === gtm, "Bombe geht an die nächste Person im selben Team");

  console.log("Ende");
  await host("score", { team:(bt + 1) % 2, delta:5 });
  ok(await until(() => V().phase === "boom", 40000), "Bombe knallt wieder");
  await host("next"); await until(() => V().phase === "end");
  ok(V().phase === "end" && V().ranking && V().ranking[0].score >= 3, "Ziel erreicht: Endstand");

  console.log((fail ? "FEHLER" : "OK") + ", " + pass + " bestanden" + (fail ? ", " + fail + " FEHLER" : ""));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log("ABBRUCH", e); process.exit(1); });
