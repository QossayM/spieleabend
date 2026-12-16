// Stirnraten: Ausdenken im Kreis, Geheimhaltung, Züge, Raten, Bestätigen, Punkte, Auflösung (Server auf 3011)
const B = "http://localhost:3011";
const post = async (p, d) => { const r = await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) }); return { status:r.status, ...(await r.json().catch(() => ({}))) }; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function sse(q){ const st = { v:null }; fetch(B + "/events?" + new URLSearchParams(q)).then(async r => { const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
  for (;;){ const { value, done } = await rd.read(); if (done) break; b += d.decode(value, { stream:true }); let i;
    while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), m = blk.match(/^data: (.*)$/m); b = b.slice(i + 2); if (m && !/^event:/m.test(blk)) st.v = JSON.parse(m[1]); } } }).catch(() => {}); return st; }
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
async function until(fn, ms = 8000){ const t = Date.now(); while (Date.now() - t < ms){ try { if (fn()) return true; } catch(e){} await sleep(50); } return false; }
const IDENT = { Ali:"Albert Einstein", Bea:"Pippi Langstrumpf", Cem:"Darth Vader", Dana:"Kaiserin Sisi" };

(async () => {
  const H = await post("create", {}), hs = sse({ room:H.room, host:H.hostToken }), host = (d, x) => post("host", { room:H.room, hostToken:H.hostToken, do:d, ...x });
  const P = []; for (const name of Object.keys(IDENT)){ const j = await post("join", { room:H.room, name }); P.push({ name, token:j.token, s:sse({ room:H.room, token:j.token }) }); }
  const act = (p, d, x) => post("act", { room:H.room, token:p.token, do:d, ...x });
  const V = () => hs.v, me = p => p.s.v, id = p => me(p).you.id, byId = i => P.find(p => id(p) === i);
  await until(() => V() && V().teams.flatMap(t => t.members).filter(m => m.online).length === P.length);
  // Ein Bot: denkt sich nichts aus und wird beim Fragen übersprungen
  await host("addBot");
  await until(() => V().teams.flatMap(t => t.members).length === 5);

  console.log("Ausdenken");
  ok((await post("host", { room:H.room, hostToken:H.hostToken, do:"start", game:"stn" })).ok, "Spiel startet");
  await until(() => P.every(p => me(p).game === "stn" && me(p).phase === "write"));
  const targets = P.map(p => me(p).mine.target);
  ok(P.every(p => me(p).mine.inGame && me(p).mine.target && me(p).mine.target !== p.name), "jeder hat eine andere Person zum Ausdenken");
  const botTarget = V().prog.find(x => x.wrote);
  ok(V().prog.filter(x => x.wrote).length === 1 && botTarget, "der Bot hat automatisch einen Vorschlag bekommen");
  const sug = await act(P[0], "stnSuggest");
  ok(typeof sug.t === "string" && sug.t.length > 1, "Vorschlag kommt: " + sug.t);
  ok((await act(P[0], "stnWrite", { text:"  " })).status === 400, "leere Eingabe wird abgelehnt");
  // Jeder schreibt für sein Ziel die vorgesehene Figur (Ziel kann auch der Bot sein)
  for (const p of P){ const t = me(p).mine.target; await act(p, "stnWrite", { text:IDENT[t] || "Pumuckl" }); }
  await until(() => V().phase === "play");
  ok(V().phase === "play", "alle fertig: Fragerunde beginnt");

  console.log("Geheimhaltung");
  const self = p => me(p).prog.find(x => x.id === id(p));
  ok(P.every(p => self(p).ident === null), "niemand sieht die eigene Person");
  ok(P.every(p => me(p).prog.filter(x => x.id !== id(p)).every(x => x.ident)), "jeder sieht alle anderen Personen");
  ok(V().prog.every(x => x.ident === null), "der Fernseher zeigt noch keine Person");
  { const seen = P.slice(1).map(p => me(p).prog.find(x => x.id === id(P[0])).ident);
    ok(seen[0] && seen.every(x => x === seen[0]), "alle anderen sehen für Ali dieselbe Person: " + seen[0]); }

  console.log("Züge");
  const bot = V().prog.find(x => !P.some(p => p.name === x.name));
  ok(V().turn && V().turn !== bot.id, "Bot ist nie dran");
  const t0 = V().turn, n0 = V().turnN;
  await act(byId(t0), "stnNo", { n:n0 }); await act(byId(t0), "stnNo", { n:n0 });   // doppelt getippt
  await until(() => V().turnN === n0 + 1);
  await sleep(150);
  ok(V().turnN === n0 + 1 && V().turn !== t0, "„Nein“ gibt den Zug weiter, ein doppelter Tipp zählt nur einmal");
  const t1 = V().turn;
  const other = P.find(p => id(p) !== t1);
  await act(other, "stnGuess", { text:"egal" });
  ok(V().turn === t1 && !V().lastGuess, "nur wer dran ist, darf raten");

  console.log("Raten");
  const p1 = byId(t1), first = me(P.find(p => p !== p1)).prog.find(x => x.id === t1).ident;   // so wie die anderen sie sehen
  await act(p1, "stnGuess", { text:first.toLowerCase().replace(/e/, "ä") });   // mit Tippfehler
  await until(() => V().prog.find(x => x.id === t1).solved);
  const s1 = V().prog.find(x => x.id === t1);
  ok(s1.solved && s1.rank === 1 && s1.pts === 5, "richtig trotz Tippfehler: 1. Platz, 5 Punkte (5 im Spiel)");
  ok(s1.ident === first, "der Fernseher zeigt die erratene Person");
  ok(me(p1).mine.ident === first && self(p1).ident === first, "das eigene Handy zeigt sie jetzt auch");
  ok(V().turn !== t1, "nach dem Tipp ist die nächste Person dran");
  const t2 = V().turn, p2 = byId(t2);
  await act(p2, "stnGuess", { text:"Ganz falsch" });
  await until(() => V().lastGuess && V().lastGuess.id === t2);
  ok(!V().lastGuess.ok && V().turn !== t2, "falscher Tipp: Zug vorbei");
  ok((await act(p2, "stnOk")).ok && !V().prog.find(x => x.id === t2).solved, "den eigenen Tipp kann man nicht selbst bestätigen");
  const judge = P.find(p => p !== p2);
  await act(judge, "stnOk");
  await until(() => V().prog.find(x => x.id === t2).solved);
  ok(V().prog.find(x => x.id === t2).pts === 4, "die anderen werten ihn als richtig: 2. Platz, 4 Punkte");

  console.log("Auflösung");
  await host("reveal");
  await until(() => V().phase === "reveal");
  ok(V().prog.every(x => x.ident && x.by), "alle Personen und wer sie sich ausgedacht hat sind aufgedeckt");
  ok(P.every(p => me(p).mine.ident && me(p).mine.ident === V().prog.find(x => x.id === id(p)).ident), "jedes Handy kennt jetzt die eigene Person");
  await host("next");
  await until(() => V().phase === "end");
  const rk = V().ranking;
  ok(rk && rk[0].score === 5 && rk[1].score === 4, "Wertung: " + rk.map(x => x.name + " " + x.score).join(", "));

  console.log(`\n${pass} bestanden, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log("ABBRUCH", e.message); process.exit(1); });
