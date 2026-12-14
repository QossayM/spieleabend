// Kompletter Durchlauf aller Spiele gegen einen lokalen Server (AI_MOCK=1) plus gezielte Prüfungen der Korrekturen
const B = "http://localhost:" + (process.env.PORT || 3997);
const D = process.argv[2] || require("path").resolve(__dirname, "..");
const LEO = require(D + "/data/leopardy.json"), WHO = require(D + "/data/werbinich.json");
const post = async (p, d) => { const r = await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) }); return { status:r.status, ...(await r.json().catch(() => ({}))) }; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function sse(q){ const st = { v:null, ctl:new AbortController() };
  fetch(B + "/events?" + new URLSearchParams(q), { signal:st.ctl.signal }).then(async r => { const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
    for (;;){ const { value, done } = await rd.read(); if (done) break; b += d.decode(value, { stream:true }); let i;
      while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), m = blk.match(/^data: (.*)$/m); b = b.slice(i + 2); if (m && !/^event:/m.test(blk)) st.v = JSON.parse(m[1]); } } }).catch(() => {});
  return st; }
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c){ pass++; console.log("  ✓ " + msg); } else { fail++; console.log("  ✗ " + msg); } };
async function until(fn, ms = 6000){ const t = Date.now(); while (Date.now() - t < ms){ if (fn()) return true; await sleep(60); } return false; }

(async () => {
  const H = await post("create", {}), hs = sse({ room:H.room, host:H.hostToken });
  const host = (d, x) => post("host", { room:H.room, hostToken:H.hostToken, do:d, ...x });
  const P = [];
  for (const n of ["Ali", "Bea", "Cem", "Dana"]){ const j = await post("join", { room:H.room, name:n }); P.push({ name:n, token:j.token, s:sse({ room:H.room, token:j.token }) }); }
  const act = (p, d, x) => post("act", { room:H.room, token:p.token, do:d, ...x });
  await until(() => hs.v && hs.v.teams.flatMap(t => t.members).filter(m => m.online).length === 4);
  const V = () => hs.v, me = p => p.s.v;

  console.log("Schätz-Duell");
  await host("start", { game:"sch", opts:{ mode:"solo", rounds:5, time:0 } });
  for (let i = 0; i < 5; i++){
    await until(() => V().phase === "guess" && V().round === i);
    for (const p of P) await act(p, "guess", { value:100 + i });
    ok(await until(() => V().phase === "reveal"), "Runde " + (i + 1) + ": löst automatisch auf, wenn alle geschätzt haben");
    await host("next");
  }
  ok(await until(() => V().phase === "end") && V().ranking.length === 4, "Spielende mit 4 Plätzen");
  // Korrektur: Rauswurf löst die Wartenden aus
  await host("lobby"); await host("start", { game:"sch", opts:{ mode:"team", rounds:5, time:0 } });
  await until(() => V().phase === "guess");
  for (const p of P.slice(0, 3)) await act(p, "guess", { value:5 });
  await sleep(150); ok(V().phase === "guess", "wartet noch auf die 4. Person");
  const extra = await post("join", { room:H.room, name:"Ede" }); const es = sse({ room:H.room, token:extra.token }); await sleep(300);
  await host("kick", { id:me(P[3]).you.id }); P[3].s.ctl.abort(); P.pop();
  await sleep(100); ok(V().phase === "guess", "nach Rauswurf von Dana: Ede fehlt noch");
  await host("kick", { id:es.v.you.id }); es.ctl.abort();
  ok(await until(() => V().phase === "reveal"), "nach Rauswurf von Ede geht es automatisch weiter");
  ok(V().teamScores.every(Number.isFinite), "Teampunkte sind Zahlen");
  await host("finish"); await host("lobby");
  const d2 = await post("join", { room:H.room, name:"Dana" }); P.push({ name:"Dana", token:d2.token, s:sse({ room:H.room, token:d2.token }) });
  await until(() => V().teams.flatMap(t => t.members).filter(m => m.online).length === 4);
  await host("teams", { n:2 }); await sleep(100);

  console.log("Leopardy (Eintippen)");
  await host("start", { game:"leo", opts:{ board:"kurz", input:"tippen" } });
  await until(() => V().phase === "board" && P.every(p => me(p) && me(p).game === "leo"));
  const T = V().turn, O = 1 - T, pT = P.find(p => me(p).you.team === T), pO = P.find(p => me(p).you.team === O);
  await act(pT, "pick", { ci:0, lv:1 }); await until(() => V().phase === "all");
  const q = V().cur.q, entry = LEO.pool.flatMap(c => c.lv.flat()).find(e => e[0] === q);
  await act(pO, "answer", { text:entry[1] }); await act(pT, "answer", { text:"quatsch" });
  ok(await until(() => V().phase === "result", 9000), "alle Teams haben geantwortet, Auflösung");
  ok(V().cur.winner === O && V().turn === O, "richtiges Team gewinnt und ist am Zug");
  await host("leoToggle", { team:O }); await sleep(100);
  ok(V().cur.winner === -1 && V().turn === T, "Korrektur: Urteil umgedreht, wieder das Team von vorher am Zug");
  await host("next"); await until(() => V().phase === "board");
  ok(V().turn === O, "keiner hatte recht: der Zug geht reihum weiter");
  await host("finish"); await host("lobby");

  console.log("Leopardy (Rausrufen)");
  await host("start", { game:"leo", opts:{ board:"kurz", input:"rufen" } });
  await until(() => V().phase === "board" && P.every(p => me(p) && me(p).game === "leo"));
  const T2 = V().turn, O2 = 1 - T2, a1 = P.find(p => me(p).you.team === T2), b1 = P.find(p => me(p).you.team === O2);
  const s0 = V().teamScores.slice();
  await host("pick", { ci:1, lv:1 }); await until(() => V().phase === "buzz");
  await act(a1, "buzz"); await until(() => V().phase === "answer"); await host("judge", { ok:false });
  await until(() => V().phase === "buzz"); await act(b1, "buzz"); await until(() => V().phase === "answer"); await host("judge", { ok:true });
  await until(() => V().phase === "result");
  ok(V().teamScores[T2] === s0[T2] - 200 && V().teamScores[O2] === s0[O2] + 200 && V().turn === O2, "falsch −200, richtig +200, Gewinner am Zug");
  await host("override", { ok:false }); await sleep(100);
  ok(V().teamScores[O2] === s0[O2] - 200 && V().turn === T2, "Korrektur: „Doch falsch“ gibt den Zug zurück");
  await host("finish"); await host("lobby");

  console.log("Erklären, Pantomime & Zeichnen");
  await host("start", { game:"act", opts:{ modes:["say","mime","draw"], time:60, goal:20, all:"aus" } });
  const turns = {};
  for (let t = 0; t < 30 && V().phase !== "end"; t++){
    await until(() => V().phase === "who");
    const team = V().turn, ex = P.find(p => me(p).you.team === team); turns[team] = (turns[team] || 0) + 1;
    await act(ex, "claim"); await act(ex, "diff", { level:3 }); await act(ex, "go"); await until(() => V().phase === "run");
    for (let i = 0; i < (team === 0 ? 3 : 2); i++){ const wn = V().wn; await act(ex, "got", { wn }); await until(() => V().wn > wn); }
    await host("actGot", { team:7 });   // ungültiges Team: darf nichts kaputt machen
    await act(ex, "fail"); await until(() => V().phase === "result"); await host("next"); await sleep(80);
  }
  ok(V().phase === "end", "Spiel endet beim Ziel");
  ok(turns[0] === turns[1], "beide Teams gleich viele Züge (" + JSON.stringify(turns) + ")");
  ok(V().ranking.every(x => Number.isFinite(x.score)), "Punkte sind Zahlen, auch nach ungültiger Host-Eingabe");
  await host("lobby");

  console.log("Stadt-Land-Fluss");
  await host("start", { game:"slf", opts:{ rounds:3 } }); await until(() => V().phase === "write");
  let L = V().letter, w = L + "ambert";
  await act(P[1], "slfAns", { ci:0, text:L, draft:false, seq:1 });
  await act(P[1], "slfAns", { ci:1, text:(L === "Z" ? "B" : "Z") + "ebra", draft:false, seq:1 });
  await act(P[1], "slfAns", { ci:2, text:L + L + L, draft:false, seq:1 });
  await sleep(100);
  const m1 = me(P[1]).mine;
  ok(m1[0].st === "bad" && /Buchstabe/.test(m1[0].hint), "einzelner Buchstabe abgelehnt („" + m1[0].hint + "“)");
  ok(m1[1].st === "bad" && /Fängt nicht/.test(m1[1].hint), "falscher Anfangsbuchstabe abgelehnt");
  ok(m1[2].st === "bad", "nur derselbe Buchstabe abgelehnt („" + m1[2].hint + "“)");
  for (let ci = 0; ci < 5; ci++) await act(P[0], "slfAns", { ci, text:w + ci, draft:false, seq:ci + 2 });
  ok(await until(() => V().phase === "review", 8000), "alle 5 richtig: Runde stoppt automatisch");
  ok(V().stopBy === "Ali" && V().table.every(r => r[0].st === "ok" && r[0].info), "Ali hat gestoppt, die TV-Tabelle zeigt, was die KI verstanden hat");
  await host("next"); await until(() => V().phase === "write" && V().round === 1);
  L = V().letter;
  const id1 = me(P[1]).you.id;
  await act(P[1], "slfAns", { ci:0, text:L + "quatsch", draft:false, seq:1 });   // Testmodus-KI sagt: falsch
  await act(P[2], "slfAns", { ci:0, text:L + "ambert", draft:true, seq:1 });     // nur Entwurf, beim Stopp prüfen
  await host("slfStop"); await host("slfToggle", { id:id1, ci:0 });
  await sleep(2500);
  const row = V().table[0], e1 = row.find(x => x.id === id1), e2 = row.find(x => x.name === "Cem");
  ok(e1.st === "ok" && e1.by === "host", "Korrektur: Host-Entscheidung bleibt, auch wenn die KI später anders urteilt");
  ok(e2.st === "ok", "Entwurf im Feld wird beim Stopp geprüft und zählt");
  await host("finish"); await host("lobby");

  console.log("Bluff-Runde");
  await host("start", { game:"bluff", opts:{ rounds:5 } }); await until(() => V().phase === "write");
  const tooTrue = await act(P[0], "lie", { text:"x" });   // gültig, kurze Lüge
  for (const [i, p] of P.entries()) await act(p, "lie", { text:"Erfundene Antwort " + i });
  ok(await until(() => V().phase === "vote"), "alle haben gelogen: Abstimmung startet");
  const truth = () => me(P[0]).opts;
  const opts0 = me(P[0]).opts, own = opts0.find(o => o.mine);
  const r1 = await act(P[0], "vote", { id:own.id }); await sleep(50);
  ok(me(P[0]).myVote == null, "eigene Lüge kann man nicht wählen");
  // Bea, Cem, Dana tippen auf Alis Lüge, Ali auf irgendwas anderes
  for (const p of P.slice(1)) await act(p, "vote", { id:own.id });
  await act(P[0], "vote", { id:opts0.find(o => !o.mine).id });
  ok(await until(() => V().phase === "reveal"), "alle haben getippt: Auflösung");
  ok((V().roundPts[me(P[0]).you.id] || 0) >= 3, "Ali bekommt 1 Punkt pro Reingefallenem (" + V().roundPts[me(P[0]).you.id] + ")");
  await host("finish"); await host("lobby");

  console.log("Wer bin ich?");
  await host("start", { game:"who", opts:{ rounds:5, tempo:0 } }); await until(() => V().phase === "hints");
  // Manche Rätsel teilen sich den vagen 1. Hinweis: dann erst nach dem 2. Hinweis raten
  let hi = 0, cands = WHO.filter(x => x.h[0] === V().hints[0]);
  if (cands.length > 1){ await host("next"); await until(() => V().hints.length === 2); hi = 1; cands = cands.filter(x => x.h[1] === V().hints[1]); }
  const W = cands[0];
  await act(P[0], "whoGuess", { text:W.a });
  await act(P[1], "whoGuess", { text:"quatsch" });
  await until(() => me(P[1]).mine.last && !me(P[1]).mine.last.pend, 5000);
  ok(V().scores[me(P[0]).you.id] === 5 - hi, "richtig beim " + (hi + 1) + ". Hinweis: " + (5 - hi) + " Punkte");
  ok(me(P[1]).mine.locked, "falscher Tipp sperrt bis zum nächsten Hinweis");
  await host("next"); await sleep(100);
  ok(!me(P[1]).mine.locked && V().pts === 4 - hi, "nächster Hinweis: wieder raten, jetzt " + (4 - hi) + " Punkte");
  await host("reveal"); ok(await until(() => V().phase === "reveal") && V().answer === W.a, "Auflösung zeigt die Lösung (" + V().phase + " | " + V().answer + " | erwartet " + W.a + ")");
  await host("finish"); await host("lobby");

  console.log("Der Spion");
  await host("start", { game:"spy", opts:{ rounds:3, time:180 } }); await until(() => V().phase === "talk");
  const spyOf = () => P.find(p => me(p).mine.spy), civ = () => P.find(p => !me(p).mine.spy);
  ok(V().place == null && V().spyName == null, "Fernseher verrät weder Ort noch Spion");
  ok(P.filter(p => me(p).mine.spy).length === 1 && new Set(P.filter(p => !me(p).mine.spy).map(p => me(p).mine.place)).size === 1, "genau ein Spion, alle anderen kennen denselben Ort");
  let S = spyOf();
  for (const p of P.slice(0, 3)) await act(p, "spyReady");
  ok(await until(() => V().phase === "vote"), "mehr als die Hälfte will abstimmen: Abstimmung");
  const spyId = me(S).you.id;
  for (const p of P) if (p !== S) await act(p, "spyVote", { id:spyId });
  await act(S, "spyVote", { id:me(civ()).you.id });
  ok(await until(() => V().phase === "last"), "Spion entlarvt: letzte Chance");
  await act(S, "spyGuess", { place:me(civ()).mine.place });
  await until(() => V().phase === "reveal");
  ok(V().outcome === "lastOk" && V().roundPts[spyId] === 3 && P.filter(p => p !== S).every(p => V().roundPts[me(p).you.id] === 3), "Ort doch erraten: Spion +3, alle anderen +2 +1");
  await host("next"); await until(() => V().phase === "talk" && V().round === 1);
  S = spyOf(); ok(me(S).you.id !== spyId, "nächste Runde: ein anderer ist Spion");
  const wrong = V().places.find(o => o !== me(civ()).mine.place);
  await act(S, "spyGuess", { place:wrong }); await until(() => V().phase === "reveal");
  ok(V().outcome === "guessBad" && P.filter(p => p !== S).every(p => V().roundPts[me(p).you.id] === 2), "falsch geraten: alle anderen +2");
  await host("finish"); ok(await until(() => V().phase === "end") && V().ranking.length === 4, "Spielende mit Rangliste");

  console.log("\n" + pass + " bestanden, " + fail + " fehlgeschlagen");
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error("ABBRUCH", e); process.exit(2); });
