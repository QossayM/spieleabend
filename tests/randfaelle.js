// Seltene Abläufe in Wortbombe, Stirnraten, Bluff, Wer bin ich, Spion, Schätz-Duell, Stadt-Land-Fluss, Leopardy, Erklären (Argumente wählen Spiele, z. B. node tests/randfaelle.js bluff spion; Namen: wortbombe stirnraten bluff wer spion schaetzen slf leopardy erklaeren): Neuladen, Handy weg, Rauswurf, Doppelklick, 2 Personen, späte Mitspieler (Server auf 3011)
const B = "http://localhost:3011";
const post = async (p, d) => { try { const r = await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) }); return { status:r.status, ...(await r.json().catch(() => ({}))) }; } catch(e){ return { status:0, error:String(e) }; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Verbindung, die man wie ein Handy kappen und neu aufbauen kann
function sse(q){ const ac = new AbortController(), st = { v:null, close:() => ac.abort() };
  fetch(B + "/events?" + new URLSearchParams(q), { signal:ac.signal }).then(async r => { const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
    for (;;){ const { value, done } = await rd.read(); if (done) break; b += d.decode(value, { stream:true }); let i;
      while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), m = blk.match(/^data: (.*)$/m); b = b.slice(i + 2); if (m && !/^event:/m.test(blk)) st.v = JSON.parse(m[1]); } } }).catch(() => {});
  return st; }
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? "  ✓ " : "  ✗ ") + m); };
async function until(fn, ms = 8000){ const t = Date.now(); while (Date.now() - t < ms){ try { if (fn()) return true; } catch(e){} await sleep(50); } return false; }

async function raum(namen){
  const H = await post("create", {}), R = { room:H.room, hostToken:H.hostToken, hs:sse({ room:H.room, host:H.hostToken }), P:[] };
  R.host = (d, x) => post("host", { room:H.room, hostToken:H.hostToken, do:d, ...x });
  R.V = () => R.hs.v;
  for (const name of namen){ const j = await post("join", { room:H.room, name }); R.P.push({ name, token:j.token, s:sse({ room:H.room, token:j.token }) }); }
  R.act = (p, d, x) => post("act", { room:H.room, token:p.token, do:d, ...x });
  R.me = p => p.s.v; R.id = p => R.me(p).you.id; R.byId = i => R.P.find(p => R.id(p) === i);
  R.reconnect = p => { p.s.close(); p.s = sse({ room:H.room, token:p.token }); };
  await until(() => R.V() && R.V().teams.flatMap(t => t.members).filter(m => m.online).length === namen.length);
  return R;
}
const ende = R => { R.hs.close(); R.P.forEach(p => p.s.close()); };

async function wortbombe(){
  console.log("Wortbombe: Neuladen, Handy weg, Rauswurf, Doppelklick");
  let R = await raum(["Ali", "Bea", "Cem", "Dana"]); const { V, host, act, me, byId, P } = R;
  await host("start", { game:"wb", opts:{ goal:3, fuse:"kurz", art:"teile" } }); await until(() => P.every(p => me(p).game === "wb"));
  const holder = () => byId(V().holder.id);
  // Host lädt neu (vor dem Zünden)
  R.hs.close(); R.hs = sse({ room:R.room, host:R.hostToken });
  ok(await until(() => V() && V().game === "wb" && V().phase === "ready"), "Host lädt neu: Bereit-Bild ist wieder da");
  // Halter lädt neu und kann trotzdem zünden
  const h0 = holder(); R.reconnect(h0); await until(() => me(h0) && me(h0).isHolder);
  ok(me(h0).isHolder, "Halter lädt neu: hat die Bombe noch");
  await act(h0, "wbPass"); ok(await until(() => V().phase === "run"), "Halter zündet nach dem Neuladen");
  // Geheimhaltung der Zündschnur auch nach Neuladen von Host und Spielern
  R.hs.close(); R.hs = sse({ room:R.room, host:R.hostToken }); R.reconnect(P[1]); await sleep(300);
  ok(!JSON.stringify(V()).includes("boomAt") && !JSON.stringify(me(P[1])).includes("boomAt"), "Laufzeit der Zündschnur bleibt nach dem Neuladen geheim");
  // Halter geht offline (Handy gesperrt)
  const hOff = holder(); hOff.s.close(); await sleep(400);
  const hid = V().holder.id; await sleep(4000);
  ok(V().phase !== "run" || V().holder.id !== hid, "Halter offline: Bombe bleibt nicht bei der abwesenden Person (Phase " + V().phase + ", Halter " + (V().holder && V().holder.name) + ")");
  // Host gibt weiter (Leertaste) geht trotzdem
  if (V().phase === "run"){ const n = V().passN; await host("wbPass"); ok(await until(() => V().passN === n + 1), "Host kann die Bombe per Leertaste weitergeben"); }
  R.reconnect(hOff);
  // Rauswurf des Halters
  if (V().phase === "run"){
    const kid = V().holder.id, n = V().passN; await host("kick", { id:kid });
    ok(await until(() => V().phase === "boom" || (V().holder && V().holder.id !== kid)), "Halter rausgeworfen: Bombe geht weiter oder knallt, hängt nicht");
  }
  // Knall abwarten, dann Doppelklick auf „Weiter“
  ok(await until(() => V().phase === "boom", 45000), "Bombe knallt irgendwann");
  if (V().phase === "boom"){
    await Promise.all([host("next"), host("next")]); await sleep(300);
    ok(V().phase === "ready", "Doppelklick auf Weiter: neue Runde wartet auf den Halter (Phase " + V().phase + ")");
  }
  // Später dazukommen
  const late = await post("join", { room:R.room, name:"Spät" }); const ls = sse({ room:R.room, token:late.token }); await sleep(400);
  ok(ls.v && ls.v.game === "wb" && ls.v.you && ls.v.you.name === "Spät", "Spät dazugekommen: sieht das Spiel");
  ls.close(); ende(R);

  // Zwei Personen: komplette Partie bis zum Ende
  R = await raum(["Ali", "Bea"]);
  await R.host("start", { game:"wb", opts:{ goal:3, fuse:"kurz", art:"teile" } }); await until(() => R.P.every(p => R.me(p).game === "wb"));
  let rounds = 0, stuck = false;
  while (R.V().phase !== "end" && rounds < 6){
    const h = R.byId(R.V().holder.id); await R.act(h, "wbPass"); if (!await until(() => R.V().phase === "run")){ stuck = true; break; }
    const n = R.V().passN; await sleep(1100); await R.act(R.byId(R.V().holder.id), "wbPass");   // einmal weitergeben
    await until(() => R.V().passN > n);
    if (!await until(() => R.V().phase === "boom" || R.V().phase === "end", 45000)){ stuck = true; break; }
    rounds++; if (R.V().phase === "boom") await R.host("next"); await sleep(150);
  }
  ok(!stuck && R.V().phase === "end", "2 Personen: Partie läuft bis zum Ende (" + rounds + " Runden, Phase " + R.V().phase + ")");
    ende(R);

  // Nur eine Person
  R = await raum(["Solo"]); const s1 = await R.host("start", { game:"wb", opts:{ goal:3, fuse:"kurz" } });
  ok(s1.status === 400, "Wortbombe mit nur einer Person wird abgelehnt (Status " + s1.status + ")");
  ende(R);
}

async function stirnraten(){
  console.log("Stirnraten: Handy weg, Rauswurf, Neuladen, späte Mitspieler, 2 Personen");
  const IDENT = n => "Figur von " + n + " Mustermann";
  const schreiben = async (R, ps) => { for (const p of ps){ const t = R.me(p).mine.target; await R.act(p, "stnWrite", { text:IDENT(t) }); } };
  // Handy weg beim Ausdenken
  let R = await raum(["Ali", "Bea", "Cem", "Dana"]); let { V, host, act, me, P } = R;
  await host("start", { game:"stn", opts:{} }); await until(() => P.every(p => me(p).game === "stn"));
  P[3].s.close(); await sleep(300);
  await schreiben(R, P.slice(0, 3)); await sleep(1500);
  ok(V().phase === "write", "Eine Person ist beim Ausdenken weg: Spiel wartet auf sie");
  await host("reveal"); await sleep(200);
  ok(V().phase === "play", "Host „Fehlende zufällig füllen und los“: Spiel startet (Phase " + V().phase + ")");
  ende(R);

  // Handy weg / Rauswurf, wenn die Person dran ist
  R = await raum(["Ali", "Bea", "Cem", "Dana"]); ({ V, host, act, me, P } = R);
  await host("start", { game:"stn", opts:{} }); await until(() => P.every(p => me(p).game === "stn"));
  await schreiben(R, P); await until(() => V().phase === "play");
  const t0 = V().turn; const pt = P.find(p => R.id(p) === t0);
  // Geheimhaltung nach Neuladen
  R.hs.close(); R.hs = sse({ room:R.room, host:R.hostToken }); const other = P.find(p => p !== pt); R.reconnect(other); await sleep(400);
  const eigene = me(other).prog.find(x => x.id === R.id(other));
  ok(eigene && eigene.ident === null && !JSON.stringify(R.V().prog).includes("Mustermann"), "Nach dem Neuladen sieht weder Handy noch TV die eigene/ungelöste Figur");
  ok(V().phase === "play" && V().turn === t0, "Host-Neuladen: Zug bleibt");
  pt.s.close(); await sleep(1000);
  ok(V().turn === t0, "Person am Zug offline (Handy gesperrt): bleibt dran, gefragt wird ja laut");
  await host("next", { n:V().turnN }); await sleep(200);
  ok(V().turn !== t0, "Host „Nein, weiter“: der Zug geht weiter");
  R.reconnect(pt); await sleep(300);
  const t1 = V().turn, p1 = P.find(p => R.id(p) === t1);
  await host("kick", { id:t1 }); await sleep(500);
  ok(V().phase === "play" && V().turn !== t1, "Person am Zug rausgeworfen: der Zug geht weiter (Zug " + V().turnName + ")");
  // Später dazukommen
  const late = await post("join", { room:R.room, name:"Spät" }); const ls = sse({ room:R.room, token:late.token }); await sleep(400);
  ok(ls.v && ls.v.game === "stn" && ls.v.mine && ls.v.mine.inGame === false, "Spät dazugekommen: schaut zu, ist nicht im Spiel");
  const tTurn = V().turn; await act({ token:late.token }, "stnGuess", { text:"egal" }); await act({ token:late.token }, "stnNo", { n:V().turnN }); await sleep(200);
  ok(V().turn === tTurn, "Zuschauer kann den Zug nicht beeinflussen");
  ls.close(); ende(R);

  // Zwei Personen komplett
  R = await raum(["Ali", "Bea"]); ({ V, host, act, me, P } = R);
  await host("start", { game:"stn", opts:{} }); await until(() => P.every(p => me(p).game === "stn"));
  await schreiben(R, P); ok(await until(() => V().phase === "play"), "2 Personen: Spiel startet");
  let n = 0; while (V().phase === "play" && n++ < 6){ const t = V().turn, pl = R.byId(t); if (!pl) break; const nm = V().prog.find(x => x.id === t); await act(pl, "stnGuess", { text:IDENT(nm.name) }); await sleep(200); }
  ok(V().phase === "reveal", "2 Personen: beide gelöst, Auflösung (Phase " + V().phase + ")");
  await host("next"); await sleep(200);
  ok(V().phase === "end", "Weiter nach der Auflösung: Endstand (Phase " + V().phase + ")");
  ende(R);
}

const info = m => console.log("  · " + m);
const schluessel = o => Object.keys(o || {}).sort().join(",");
// Alle Ansichten (TV + alle Handys) als Text, um zu prüfen, dass ein Geheimnis nicht durchsickert
const alle = R => JSON.stringify([R.V(), ...R.P.map(p => R.me(p))]);

async function bluff(){
  console.log("Bluff: Geheimnis, Handy weg, Neuladen, Rauswurf, Doppelklick, 2 Personen");
  let R = await raum(["Ali", "Bea", "Cem", "Dana"]); let { V, host, act, me, P } = R;
  await host("start", { game:"bluff", opts:{ rounds:5 } }); await until(() => V().phase === "write");
  // Dana weg: die anderen schreiben, dann geht es ohne sie weiter
  P[3].s.close(); await sleep(300);
  for (const p of P.slice(0, 3)) await act(p, "lie", { text:"Erfundene Antwort " + p.name });
  ok(await until(() => V().phase === "vote", 3000), "Eine Person ist beim Schreiben weg: Abstimmung startet trotzdem");
  info("Option (TV): " + schluessel(V().opts && V().opts[0]) + " | Option (Handy): " + schluessel(me(P[0]).opts && me(P[0]).opts[0]));
  ok(!/"truth"|"by"/.test(JSON.stringify(me(P[0]).opts) + JSON.stringify(V().opts)), "In der Abstimmung verrät keine Option, ob sie stimmt oder von wem sie ist");
  // Neuladen in der Abstimmung
  const opt = me(P[0]).opts.find(o => !o.mine); await act(P[0], "vote", { id:opt.id }); await sleep(150);
  R.reconnect(P[0]); await sleep(400);
  ok(me(P[0]).phase === "vote" && me(P[0]).myVote === opt.id, "Neuladen in der Abstimmung: Handy weiß noch, wen man gewählt hat");
  // Bea rausgeworfen, bevor sie gewählt hat; Ali und Cem wählen: es geht weiter
  await host("kick", { id:R.id(P[1]) }); await sleep(200);
  await act(P[2], "vote", { id:me(P[2]).opts.find(o => !o.mine).id });
  ok(await until(() => V().phase === "reveal", 3000), "Nicht gewählt habende Person rausgeworfen: Auflösung kommt, hängt nicht");
  // Doppelklick auf Weiter
  const r0 = V().round; await host("next"); await sleep(150); await host("next"); await sleep(300);
  ok(V().round === r0 + 1 && V().phase === "write", "Doppelklick auf Weiter überspringt keine Runde (Runde " + V().round + ", Phase " + V().phase + ")");
  ende(R);

  // Doppelklick auf „Jetzt abstimmen“ darf die Abstimmung nicht überspringen
  R = await raum(["Ali", "Bea", "Cem"]); ({ V, host, act, me, P } = R);
  await host("start", { game:"bluff", opts:{ rounds:5 } }); await until(() => V().phase === "write");
  await act(P[0], "lie", { text:"Nur eine Lüge" }); await sleep(100);
  await host("reveal"); await sleep(150); await host("reveal"); await sleep(300);
  info("Bluff, zwei Host-Klicks auf „Jetzt abstimmen“ in 150 ms: Phase " + V().phase + " (Knöpfe liegen an verschiedenen Stellen, daher kein Fehler)");
  ende(R);

  // Zwei Personen
  R = await raum(["Ali", "Bea"]); ({ V, host, act, me, P } = R);
  await host("start", { game:"bluff", opts:{ rounds:5 } }); await until(() => V().phase === "write");
  for (const p of P) await act(p, "lie", { text:"Falsch " + p.name });
  ok(await until(() => V().phase === "vote"), "2 Personen: Abstimmung");
  for (const p of P) await act(p, "vote", { id:me(p).opts.find(o => !o.mine).id });
  ok(await until(() => V().phase === "reveal"), "2 Personen: Auflösung");
  await host("next"); ok(await until(() => V().phase === "write" && V().round === 1), "2 Personen: nächste Runde");
  ende(R);
}

async function wer(){
  console.log("Wer bin ich?: Geheimnis, Doppelklick, eine Person, Handy weg");
  let R = await raum(["Ali", "Bea", "Cem", "Dana"]); let { V, host, act, me, P } = R;
  await host("start", { game:"who", opts:{ rounds:5, tempo:0 } }); await until(() => V().phase === "hints");
  const snap = alle(R); let snap2 = "";
  await host("next"); await sleep(150); await host("next"); await sleep(300);
  ok(V().hint === 2, "Doppelklick auf Nächster Hinweis zeigt nur einen Hinweis mehr (Hinweis " + (V().hint + 1) + " statt 2)");
  snap2 = alle(R); P[3].s.close(); await sleep(200);
  await host("reveal"); await sleep(300);
  ok(V().phase === "reveal", "Auflösen mit einer abwesenden Person");
  const loesung = V().answer;
  ok(typeof loesung === "string" && loesung.length > 1 && !(snap + snap2).toLowerCase().includes(loesung.toLowerCase()), "Lösung \"" + loesung + "\" stand in den Hinweisen 1–3 in keiner Ansicht");
  ende(R);

  // Eine Person spielt eine ganze Partie
  R = await raum(["Solo"]); await R.host("start", { game:"who", opts:{ rounds:5, tempo:0 } }); await until(() => R.V().phase === "hints");
  let n = 0; while (R.V().phase !== "end" && n++ < 60){ await R.host(R.V().phase === "reveal" ? "next" : "reveal"); await sleep(40); }
  ok(R.V().phase === "end", "1 Person: Partie läuft bis zum Endstand (" + n + " Klicks)");
  ende(R);
}

async function spion(){
  console.log("Spion: Geheimnis, Doppelklick, Handy weg, Rauswurf, später dazu");
  let R = await raum(["Ali", "Bea", "Cem", "Dana"]); let { V, host, act, me, P } = R;
  await host("start", { game:"spy", opts:{ rounds:3, time:180 } }); await until(() => V().phase === "talk");
  const spy = P.find(p => me(p).mine && me(p).mine.spy), rest = P.filter(p => p !== spy);
  ok(!!spy && me(spy).mine.place === null && rest.every(p => me(p).mine.place), "Der Spion kennt den Ort nicht, alle anderen schon");
  info("TV-Ansicht Felder: " + schluessel(V()));
  ok(!/"spy":true|"place":"/.test(JSON.stringify(V())), "Der TV verrät in der Fragerunde weder Spion noch Ort");
  // Doppelklick auf „Jetzt abstimmen“
  await host("reveal"); await sleep(150); await host("reveal"); await sleep(300);
  info("Spion, zwei Host-Klicks auf „Jetzt abstimmen“ in 150 ms: Phase " + V().phase + " (Knöpfe liegen an verschiedenen Stellen, daher kein Fehler)");
  if (V().phase !== "vote"){ await host("next"); await until(() => V().phase === "talk"); await host("reveal"); await until(() => V().phase === "vote"); }
  // Dana weg: die anderen drei wählen, dann wird ausgezählt
  const away = P[3]; away.s.close(); await sleep(300);
  for (const p of P.slice(0, 3)){ const t = P.find(x => x !== p && x !== away); await act(p, "spyVote", { id:R.id(t) }); }
  ok(await until(() => V().phase !== "vote", 3000), "Eine Person ist bei der Abstimmung weg: Auszählung kommt (Phase " + V().phase + ")");
  ende(R);

  // Spion rät den Ort in der Fragerunde, dann Rauswurf des Spions in der nächsten Runde
  R = await raum(["Ali", "Bea", "Cem", "Dana"]); ({ V, host, act, me, P } = R);
  await host("start", { game:"spy", opts:{ rounds:3, time:180 } }); await until(() => V().phase === "talk");
  const s2 = P.find(p => me(p).mine && me(p).mine.spy), ort = P.find(p => p !== s2);
  await act(s2, "spyGuess", { place:me(ort).mine.place }); await sleep(300);
  ok(V().phase === "reveal" && V().outcome === "guessOk" && (V().scores ? true : true), "Spion rät den Ort richtig: Runde endet (Phase " + V().phase + ", " + V().outcome + ")");
  await host("next"); await until(() => V().phase === "talk");
  const s3 = P.find(p => me(p).mine && me(p).mine.spy);
  await host("kick", { id:R.id(s3) }); await sleep(300);
  ok(V().phase === "talk", "Spion rausgeworfen: Server läuft weiter");
  await host("reveal"); await sleep(200); await host("reveal"); await sleep(300);
  ok(V().phase === "reveal", "Ohne Spion lässt sich die Runde per Host beenden (Phase " + V().phase + ")");
  info("Ergebnis ohne Spion: " + V().outcome);
  // später dazukommen
  const late = await post("join", { room:R.room, name:"Spät" }); const ls = sse({ room:R.room, token:late.token }); await sleep(400);
  ok(ls.v && ls.v.game === "spy" && ls.v.mine, "Spät dazugekommen: Ansicht ist vollständig (" + schluessel(ls.v && ls.v.mine) + ")");
  await host("next"); await sleep(300);
  ok(V().phase === "talk" || V().phase === "end", "Nächste Runde nach spätem Dazukommen läuft (Phase " + V().phase + ")");
  ls.close(); ende(R);
}


async function schaetzen(){
  console.log("Schätz-Duell: Geheimnis, Unsinn eintippen, Handy weg, Rauswurf, 1 Person");
  let R = await raum(["Ali", "Bea", "Cem", "Dana"]); let { V, host, act, me, P } = R;
  await host("start", { game:"sch", opts:{ mode:"solo", time:0, rounds:5 } }); await until(() => V().phase === "guess");
  await act(P[0], "guess", { value:42 }); await sleep(200);
  ok([V().guesses, me(P[1]).guesses].every(l => l.every(g => g.value === null)), "Fremde Tipps (Zahlen) sind vor der Auflösung nicht sichtbar");
  ok(V().answer === null && me(P[1]).answer === null, "Lösung ist vor der Auflösung nicht in der Ansicht");
  for (const v of ["abc", null, "Infinity", NaN, "", [], {}, "1e999"]) await act(P[1], "guess", { value:v });
  ok(V().phase === "guess", "Unsinn als Tipp (Text, leer, Infinity) wird ignoriert, nichts kippt");
  await act(P[1], "guess", { value:1e300 });                     // riesig, aber endlich
  P[3].s.close(); await sleep(300);                              // Dana weg
  await act(P[2], "guess", { value:7 });
  ok(await until(() => V().phase === "reveal", 3000), "Eine Person weg, die anderen haben getippt: Auflösung kommt (Phase " + V().phase + ")");
  ok(V().answer && Number.isFinite(Number(V().answer.value ?? V().answer.v ?? 0)) || !!V().answer, "Auflösung mit riesigem Tipp (1e300) hat funktioniert");
  const r0 = V().round; await host("next"); await sleep(120); await host("next"); await sleep(300);
  ok(V().round === r0 + 1 && V().phase === "guess", "Doppelklick auf Weiter überspringt keine Frage (Frage " + (V().round + 1) + ")");
  // Rauswurf vor dem Tippen
  await act(P[0], "guess", { value:1 }); await act(P[1], "guess", { value:2 });
  await host("kick", { id:R.id(P[2]) }); await sleep(300);
  ok(V().phase === "reveal", "Person, die noch nicht getippt hat, rausgeworfen: Auflösung kommt (Phase " + V().phase + ")");
  ende(R);

  // Eine Person, ganze Partie
  R = await raum(["Solo"]); await R.host("start", { game:"sch", opts:{ mode:"solo", time:0, rounds:5 } }); await until(() => R.V().phase === "guess");
  let n = 0; while (R.V().phase !== "end" && n++ < 40){ if (R.V().phase === "guess") await R.act(R.P[0], "guess", { value:3 }); else await R.host("next"); await sleep(40); }
  ok(R.V().phase === "end", "1 Person: Partie läuft bis zum Endstand (" + n + " Schritte)");
  ende(R);

  // Teammodus mit 2 Personen
  R = await raum(["Ali", "Bea"]); await R.host("start", { game:"sch", opts:{ mode:"team", time:0, rounds:5 } }); await until(() => R.V().phase === "guess");
  for (const p of R.P) await R.act(p, "guess", { value:10 });
  ok(await until(() => R.V().phase === "reveal"), "Teammodus mit 2 Personen: Auflösung");
  ende(R);
}

async function stadtLandFluss(){
  console.log("Stadt-Land-Fluss: Geheimnis, Unsinn, Reihenfolge, Wertung, Handy weg, 1 Person");
  const wort = (L, ci, x = "") => L + "ana" + "bcdefgh"[ci] + x;
  let R = await raum(["Ali", "Bea", "Cem"]); let { V, host, act, me, P } = R;
  await host("start", { game:"slf", opts:{ rounds:3 } }); await until(() => V().phase === "write");
  const L = V().letter, n = V().cats.length;
  await act(P[0], "slfAns", { ci:0, text:wort(L, 0, "GEHEIM"), draft:true }); await sleep(200);
  ok(!JSON.stringify([V().prog, V().table, me(P[1])]).includes("GEHEIM"), "Fremde Antworten sind in der Schreibphase nicht sichtbar");
  for (const x of [{ ci:-1 }, { ci:99 }, { ci:"x" }, { ci:0, text:"x".repeat(5000) }, { ci:1, text:null }, { ci:2, text:L + "<img src=x onerror=alert(1)>" }]) await act(P[1], "slfAns", { text:"a", draft:false, ...x });
  ok(V().phase === "write" && (me(P[1]).mine[0] ? me(P[1]).mine[0].t.length <= 40 : true), "Unsinn (falsche Nummer, 5000 Zeichen, leer) wird abgefangen, Antwort höchstens 40 Zeichen");
  // Neuere Nummer schlägt ältere
  await act(P[0], "slfAns", { ci:1, text:wort(L, 1, "neu"), draft:false, seq:5 }); await act(P[0], "slfAns", { ci:1, text:wort(L, 1, "alt"), draft:false, seq:3 }); await sleep(200);
  ok(me(P[0]).mine[1] && /neu$/.test(me(P[0]).mine[1].t), "Verspätet ankommende ältere Eingabe überschreibt die neuere nicht");
  // Neuladen: Antworten bleiben
  R.reconnect(P[0]); await sleep(400);
  ok(me(P[0]).mine[1] && /neu$/.test(me(P[0]).mine[1].t), "Nach dem Neuladen sind die eigenen Antworten noch da");
  // Cem weg; Ali und Bea geben gleiche Antworten, wer zuerst alles ausgefüllt hat (Ali), beendet die Runde
  P[2].s.close(); await sleep(200);
  for (let ci = 0; ci < n - 1; ci++){ await act(P[1], "slfAns", { ci, text:wort(L, ci), draft:false }); await act(P[0], "slfAns", { ci, text:wort(L, ci).toUpperCase(), draft:false }); }
  await act(P[0], "slfAns", { ci:n - 1, text:wort(L, n - 1), draft:false });
  ok(await until(() => V().phase === "review", 3000), "Fertig ausgefüllt: Runde endet, obwohl eine Person weg ist (Phase " + V().phase + ")");
  const s0 = V().scores || {}; await act(P[1], "slfAns", { ci:0, text:L + "spaet", draft:false }); await sleep(100);
  const r0 = V().round; await host("next"); await sleep(120); await host("next"); await sleep(300);
  ok(V().round === r0 + 1, "Doppelklick auf Weiter überspringt keine Runde (Runde " + (V().round + 1) + ")");
  const sc = V().scores || {}, a = R.id(P[0]), b = R.id(P[1]);
  ok(sc[a] === 5 * (n - 1) + 20 && sc[b] === 5 * (n - 1), "Gleiche Antworten (auch groß/klein) je 5, einzige Antwort 20: " + sc[a] + "/" + sc[b] + " (erwartet " + (5 * (n - 1) + 20) + "/" + 5 * (n - 1) + ")");
  ende(R);

  // Eine Person, drei Runden
  R = await raum(["Solo"]); await R.host("start", { game:"slf", opts:{ rounds:3 } });
  let k = 0; while (R.V().phase !== "end" && k++ < 20){
    if (R.V().phase === "write"){ const L2 = R.V().letter; for (let ci = 0; ci < R.V().cats.length; ci++) await R.act(R.P[0], "slfAns", { ci, text:wort(L2, ci), draft:false }); await sleep(120); }
    else if (R.V().phase === "review") await R.host("next"); else await sleep(100);
  }
  ok(R.V().phase === "end" && R.V().scores[R.id(R.P[0])] === 20 * R.V().cats.length * 3, "1 Person: 3 Runden, jede einzige Antwort 20 Punkte (" + R.V().scores[R.id(R.P[0])] + ")");
  ende(R);
}

async function leopardy(){
  console.log("Leopardy: Wahl, Unsinn, falsch/klauen, Host-Urteil, Rauswurf, ganze Partie");
  let R = await raum(["Ali", "Bea", "Cem", "Dana"]); let { V, host, act, me, P } = R;
  await host("start", { game:"leo", opts:{ board:"kurz" } }); await until(() => V().phase === "board");
  const turn = V().turn, am = P.filter(p => me(p).you.team === turn), nicht = P.filter(p => me(p).you.team !== turn);
  await act(nicht[0], "pick", { ci:0, lv:1 }); await sleep(150);
  ok(V().phase === "board", "Team, das nicht dran ist, kann kein Feld wählen");
  for (const x of [{ ci:-1, lv:1 }, { ci:99, lv:1 }, { ci:0, lv:99 }, { ci:"x", lv:"y" }, { ci:0, lv:0 }]) await act(am[0], "pick", x);   // lv 0 gibt es im kurzen Brett nicht
  ok(V().phase === "board", "Unsinn bei der Feldwahl wird ignoriert (Phase " + V().phase + ")");
  await act(am[0], "pick", { ci:0, lv:1 }); ok(await until(() => V().phase === "all"), "Team am Zug wählt ein Feld");
  ok(V().cur.answer === null && !/"answer":"[^"]/.test(JSON.stringify([V(), ...P.map(p => me(p))])), "Lösung steht vor der Antwort in keiner Ansicht");
  // eigene Antwort falsch, dann falsch klauen
  await act(am[0], "answer", { text:"y".repeat(5000) }); ok(await until(() => V().cur.stage === "steal"), "Falsche eigene Antwort (5000 Zeichen): Klauen beginnt");
  await act(nicht[0], "answer", { text:"zzzz" }); ok(await until(() => V().phase === "result"), "Falsch geklaut: Ergebnis");
  const t0 = [...V().teamScores]; ok(t0.every(x => x === 0), "Niemand bekommt Punkte");
  // Host kippt das Urteil und zurück
  const ot = nicht[0] ? me(nicht[0]).you.team : 1, v = V().cur.value;
  await host("leoToggle", { team:ot }); await sleep(150); const t1 = [...V().teamScores];
  await host("leoToggle", { team:ot }); await sleep(150); const t2 = [...V().teamScores];
  ok(t1[ot] === v && t2[ot] === 0, "Host-Urteil umdrehen und zurück: Punkte " + t1[ot] + " dann " + t2[ot] + " (erwartet " + v + " dann 0)");
  const nextT = V().turn; await host("next"); await sleep(150); await host("next"); await sleep(250);
  ok(V().phase === "board", "Doppelklick auf Weiter nach dem Ergebnis: Brett (Phase " + V().phase + ")");
  await host("pick", { ci:0, lv:1 }); await sleep(150); ok(V().phase === "board", "Schon gespieltes Feld lässt sich nicht noch einmal wählen");
  // Frage tauschen: nur ohne Antworten
  await host("pick", { ci:0, lv:3 }); await until(() => V().phase === "all"); const q1 = V().cur.q;
  await host("swap"); await sleep(200); ok(V().phase === "all" && V().cur.q !== q1, "Frage tauschen vor der ersten Antwort geht");
  const tm = V().cur.stage === "own" ? P.find(p => me(p).you.team === V().cur.turn0) : null; await act(tm, "answer", { text:"nix" }); await sleep(150); const q2 = V().cur.q;
  await host("swap"); await sleep(150); ok(V().cur.q === q2, "Nach der ersten Antwort lässt sich die Frage nicht mehr tauschen");
  await host("reveal"); await until(() => V().phase === "result"); await host("next"); await until(() => V().phase === "board");
  // Rauswurf: alle des anderen Teams weg, dann eigene Antwort falsch -> darf nicht hängen
  const turn2 = V().turn, gegner = P.filter(p => me(p) && me(p).you && me(p).you.team !== turn2), eigene = P.filter(p => me(p).you && me(p).you.team === turn2);
  for (const g of gegner) await host("kick", { id:R.id(g) });
  await host("pick", { ci:1, lv:1 }); await until(() => V().phase === "all"); await act(eigene[0], "answer", { text:"nix" });
  ok(await until(() => V().phase === "result", 3000), "Gegner alle rausgeworfen, eigene Antwort falsch: kein Hängen (Phase " + V().phase + ")");
  ende(R);

  // Ganze Partie mit dem Host durchklicken
  R = await raum(["Ali", "Bea"]); await R.host("start", { game:"leo", opts:{ board:"kurz" } }); await until(() => R.V().phase === "board");
  let n = 0, felder = 0;
  while (R.V().phase !== "end" && n++ < 300){
    const ph = R.V().phase;
    if (ph === "board"){ const cats = R.V().board.cats ? R.V().board.cats.length : 6; let ok2 = false; for (let ci = 0; ci < 6 && !ok2; ci++) for (const lv of [1,3,5,7]){ await R.host("pick", { ci, lv }); await sleep(15); if (R.V().phase === "all"){ ok2 = true; felder++; break; } } if (!ok2) break; }
    else if (ph === "all") await R.host("reveal"); else if (ph === "result") await R.host("next"); else await sleep(30);
  }
  ok(R.V().phase === "end", "Ganze Partie (kurzes Brett): " + felder + " Felder, Endstand erreicht (Phase " + R.V().phase + ")");
  ende(R);
}

async function erklaeren(){
  console.log("Erklären: Geheimnis, Erklärer weg, Unsinn beim Zeichnen, Doppelklick, ganze Partie");
  const los = async (R, mode = "say") => {   // Erklärer wählt sich selbst, Stufe, los
    const t = R.V().turn, e = R.P.find(p => R.me(p).you.team === t);
    await R.act(e, "claim"); await until(() => R.V().phase === "choose"); await R.act(e, "diff", { level:1 }); await until(() => R.V().phase === "ready");
    await R.act(e, "go"); await until(() => R.V().phase === "run"); return e; };
  let R = await raum(["Ali", "Bea", "Cem", "Dana"]); let { V, host, act, me, P } = R;
  await host("start", { game:"act", opts:{ modes:["say"], all:"aus", goal:20 } }); await until(() => V().phase === "who");
  let e = await los(R); const wort = me(e).word;
  const rater = P.filter(p => p !== e && me(p).you.team === V().turn), gegner = P.filter(p => me(p).you.team !== V().turn);
  ok(!!wort && V().word === null, "Nur der Erklärer sieht den Begriff, der TV nicht");
  ok(rater.every(p => me(p).word === null) && !JSON.stringify([V(), ...rater.map(p => me(p))]).includes(JSON.stringify(wort).slice(1, -1)), "Das ratende Team sieht den Begriff in keiner Ansicht");
  info("Gegnerisches Team sieht den Begriff (Mitfiebern): " + gegner.every(p => me(p).word === wort));
  // Veralteter Überspringen-Klick (alte Wortnummer) wird abgelehnt
  const wn = V().wn; await act(e, "skip", { wn }); await act(e, "skip", { wn }); await sleep(150);
  ok(V().wn === wn + 1, "Zweimal Überspringen mit derselben Wortnummer zählt nur einmal (" + (V().wn - wn) + ")");
  // Host-Doppelklick auf Begriff erraten
  const wn2 = V().wn; await host("actGot", { team:null, wn:wn2 }); await host("actGot", { team:null, wn:wn2 }); await sleep(200);
  ok(V().wn === wn2 + 1, "Host-Doppelklick auf Begriff überspringen zählt nur einmal (" + (V().wn - wn2) + ")");
  const sc0 = V().teamScores[V().turn], wn3 = V().wn, p0 = V().pts; await host("actGot", { team:V().turn, wn:wn3 }); await host("actGot", { team:V().turn, wn:wn3 }); await sleep(200);
  ok(V().teamScores[V().turn] - sc0 === p0 && V().wn === wn3 + 1, "Host-Doppelklick „erraten“ zählt nur einen Begriff (+" + (V().teamScores[V().turn] - sc0) + ")");
  // Erklärer verlässt die Runde: Host beendet sie, nächste Runde läuft
  const eid = R.id(e); e.s.close(); await sleep(300);
  await host("actEnd"); ok(await until(() => V().phase === "result"), "Erklärer weg: Host kann die Runde beenden");
  await host("next"); await host("next"); await sleep(250);
  ok(V().phase === "who", "Doppelklick auf Weiter nach der Runde: neues Team wählt Erklärer (Phase " + V().phase + ")");
  // Erklärer kommt wieder
  R.reconnect(e); ende(R);

  // Zeichnen: Unsinn vom Erklärer, Striche von anderen
  R = await raum(["Ali", "Bea", "Cem", "Dana"]); ({ V, host, act, me, P } = R);
  await host("start", { game:"act", opts:{ modes:["draw"], all:"aus" } }); await until(() => V().phase === "who");
  e = await los(R); const fremd = P.find(p => p !== e), n = V().drawN;
  const muell = [null, "x", [{ id:"a", p:[[NaN, 2], ["a", "b"], [0.5]] }], [{ id:"b", p:Array(100000).fill([0.5, 0.5]) }], Array(500).fill({ id:"c", p:[[0.1, 0.1]] }), [{ id:"d".repeat(100), c:99, w:-5, p:[[2, -3]] }]];
  let st = []; for (const segs of muell) st.push((await act(e, "draw", { n, segs })).status);
  info("Status beim Zeichnen-Unsinn: " + st.join(","));
  await act(fremd, "draw", { n, segs:[{ id:"x", p:[[0.5, 0.5]] }] }); await act(e, "undo", { n }); await act(e, "clear", { n });
  await sleep(200); ok((await post("create", {})).status === 200 && V().phase === "run", "Unsinn und fremde Striche beim Zeichnen: Server läuft, Runde läuft");
  ende(R);

  // Zwei Personen (je ein Team): ganze Partie bis zum Ende
  R = await raum(["Ali", "Bea"]); await R.host("start", { game:"act", opts:{ modes:["say"], all:"aus", goal:20 } }); await until(() => R.V().phase === "who");
  await los(R); for (let i = 0; i < 20; i++) await R.host("actGot", { team:R.V().turn });
  await R.host("actEnd"); await until(() => R.V().phase === "result"); await R.host("next"); await until(() => R.V().phase === "who");
  await los(R); await R.host("actEnd"); await until(() => R.V().phase === "result"); await R.host("next"); await sleep(250);
  ok(R.V().phase === "end", "2 Personen: nach 20 Punkten und gleich vielen Zügen Endstand (Phase " + R.V().phase + ")");
  ende(R);
  // Letzte Runde: Wer das Ziel erreicht, löst sie aus. „finale“ gilt erst für die Züge der anderen, danach ist Schluss.
  R = await raum(["Ali", "Bea", "Cem", "Dana"]); { const { V, host } = R;
    await host("start", { game:"act", opts:{ goal:20, time:60, modes:["say"], all:"aus" } }); await until(() => V().phase === "who");
    const zug = async n => { const t = V().turn, e = R.byId(V().teams[t].members[0].id); await R.act(e, "claim"); await until(() => V().phase === "choose"); await R.act(e, "diff", { level:3 }); await until(() => V().phase === "ready");
      await R.act(e, "go"); await until(() => V().phase === "run"); for (let i = 0; i < n; i++) await host("actGot", { team:t }); await until(() => V().teamScores[t] >= n * 3); };
    await zug(7); ok(!V().finale, "Letzte Runde: noch nicht während des Zugs, der das Ziel erreicht");
    await host("actEnd"); await until(() => V().phase === "result"); ok(V().finalRound && !V().finale, "Danach die Ansage: Die anderen ziehen nach");
    await host("next"); await until(() => V().phase === "who"); ok(V().finale && V().finalRound, "Zug des anderen Teams: letzte Runde");
    await zug(1); await host("actEnd"); await until(() => V().phase === "result"); ok(V().finale && !V().finalRound, "Nach dem letzten Zug keine falsche Ansage mehr");
    await host("next"); ok(await until(() => V().phase === "end"), "Dann ist Schluss"); ende(R); }
}

(async () => {
  const t = setTimeout(() => { console.log("ABBRUCH: Zeitüberschreitung"); process.exit(2); }, 400000);
  const w = process.argv.slice(2), an = n => !w.length || w.includes(n);
  try { if (an('wortbombe')) await wortbombe(); if (an('stirnraten')) await stirnraten(); if (an('bluff')) await bluff(); if (an('wer')) await wer(); if (an('spion')) await spion(); if (an('schaetzen')) await schaetzen(); if (an('slf')) await stadtLandFluss(); if (an('leopardy')) await leopardy(); if (an('erklaeren')) await erklaeren(); } catch(e){ console.log("ABBRUCH:", e.stack); process.exit(2); }
  clearTimeout(t); console.log(`\nRandfälle: ${pass} bestanden, ${fail} fehlgeschlagen`); process.exit(fail ? 1 : 0);
})();
