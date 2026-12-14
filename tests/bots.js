process.on("uncaughtException", e => console.log("Fehler (Bot läuft weiter):", e.message));
// 3 Test-Bots für einen Raum auf Render. Spielen Mafia selbstständig (mit kleinen Pausen wie echte Leute).
// Start: node bots.js RAUMCODE
const B = process.env.BOTS_SERVER || "https://spieleabend-ynoa.onrender.com", ROOM = String(process.argv[2] || "").toUpperCase();
const NAMES = ["Bot Ali", "Bot Bea", "Bot Cem", "Bot Lena", "Bot Murat", "Bot Jonas", "Bot Elif", "Bot Tim"].slice(0, Number(process.env.BOTS || 3));
const post = (p, d) => fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) }).then(r => r.json()).catch(() => ({}));
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const log = (...a) => console.log(new Date().toLocaleTimeString("de-AT"), ...a);

function bot(name, token){
  let v = null, done = new Set(), lastPhase = "";
  const act = (d, x) => post("act", { room:ROOM, token, do:d, ...x });
  const once = (key, ms, fn) => { if (done.has(key)) return; done.add(key); setTimeout(() => { if (v) fn(); }, ms); };
  function think(){
    if (!v || v.game !== "mafia" || !v.mine){ lastPhase = ""; return; }
    if (v.phase === "roles" && lastPhase !== "roles") done.clear();   // neues Spiel im selben Raum: alles wieder offen
    lastPhase = v.phase;
    const m = v.mine, k = [v.round, v.night, v.phase].join("|"), nm = id => (v.prog.find(p => p.id === id) || {}).name;
    if (v.phase === "roles" && m.role && !m.ready) once(k, rnd(2000, 5000), () => { if (!v.mine || !v.mine.role) return; log(name, "ist", m.roleName); act("mafReady"); });
    if (!m.alive) return;
    if (v.phase === "night" && m.targets.length) once(k, rnd(3000, 9000), () => {
      const mm = v && v.mine;   // aktueller Stand (Spiel kann inzwischen beendet sein)
      if (!mm || v.phase !== "night" || !mm.alive || !(mm.targets || []).length) return;
      let t = pick(mm.targets);
      if (mm.mates){ const partner = mm.mates.find(x => x.pick); if (partner){ const id = mm.targets.find(i => nm(i) === partner.pick); if (id) t = id; } }
      log(name, "(" + mm.roleName + ") Nacht:", nm(t)); act("mafAct", { id:t });
    });
    // Mafia-Bot schließt sich später einem abweichenden Partner an
    if (v.phase === "night" && m.mates && m.act){ const partner = m.mates.find(x => x.pick && x.alive); const mine = nm(m.act);
      if (partner && partner.pick !== mine) once(k + "|follow", rnd(1500, 3000), () => { if (!v || !v.mine || !v.mine.targets) return; const id = v.mine.targets.find(i => nm(i) === partner.pick); if (id){ log(name, "folgt dem Partner:", partner.pick); act("mafAct", { id }); } }); }
    if (v.phase === "day" && m.canShow && Math.random() < 0.5) once(k + "|mayor", rnd(5000, 15000), () => { if (!v.mine || !v.mine.canShow) return; log(name, "zeigt sich als Bürgermeister"); act("mafMayor"); });
    if (v.phase === "day" && !m.ready) once(k, rnd(20000, 35000), () => { if (!v.mine || v.phase !== "day") return; log(name, "will abstimmen"); act("mafReady"); });
    if (v.phase === "vote" && !m.vote) once(k, rnd(4000, 10000), () => {
      if (!v.mine || v.phase !== "vote") return;
      const opts = v.prog.filter(p => p.inGame && p.alive && p.id !== v.you.id && !(v.mine.mates || []).some(x => x.id === p.id));
      const t = opts.length ? pick(opts).id : "skip"; log(name, "stimmt für", nm(t) || "niemanden"); act("mafVote", { id:t });
    });
  }
  (async function listen(){
    for (;;){
      try {
        const r = await fetch(B + "/events?" + new URLSearchParams({ room:ROOM, token }));
        if (r.status === 404){ log(name, "Raum ist weg, Bot hört auf."); process.exit(0); }
        const rd = r.body.getReader(), d = new TextDecoder(); let b = "";
        for (;;){ const { value, done:end } = await rd.read(); if (end) break; b += d.decode(value, { stream:true }); let i;
          while ((i = b.indexOf("\n\n")) >= 0){ const blk = b.slice(0, i), mm = blk.match(/^data: (.*)$/m); b = b.slice(i + 2);
            if (mm && !/^event:/m.test(blk)){ v = JSON.parse(mm[1]); if (!v.you){ log(name, "wurde entfernt."); return; } think(); } } }
      } catch(e){}
      await new Promise(r => setTimeout(r, 2000));
    }
  })();
}
(async () => {
  if (!/^[A-Z]{4}$/.test(ROOM)){ console.log("Raumcode fehlt"); process.exit(1); }
  for (const n of NAMES){ const j = await post("join", { room:ROOM, name:n }); if (!j.token){ console.log("Beitritt fehlgeschlagen:", j.error); process.exit(1); } log(n, "ist beigetreten"); bot(n, j.token); }
})();
