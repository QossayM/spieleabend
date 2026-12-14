// Figuren: freie Vergabe, eindeutig, Fehler bei vergebener Figur (strict), Ändern, im Host-Bild sichtbar
const ROOT = require("path").resolve(__dirname, __dirname.endsWith("layout") ? "../.." : ".."), S = require("path").join(require("os").tmpdir(), "spieleabend-tests"); require("fs").mkdirSync(S, { recursive:true });
const { spawn } = require("child_process");
const SP = 3022, B = "http://localhost:" + SP, sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [ROOT + "/server.js"], { env:{ ...process.env, PORT:SP, VOICE_KEY:"" }, stdio:"ignore" });
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };
const post = async (p, d) => { const r = await fetch(B + "/api/" + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(d) }); return { status:r.status, j:await r.json() }; };
async function view(room, q){ const ac = new AbortController(), r = await fetch(`${B}/events?room=${room}&${q}`, { signal:ac.signal }); const rd = r.body.getReader(); let t = "";
  while (!/data: .*\n/.test(t)){ const { value } = await rd.read(); t += new TextDecoder().decode(value); } ac.abort(); return JSON.parse(/data: (.*)\n/.exec(t)[1]); }
(async () => {
  await sleep(800);
  const { j:{ room, hostToken } } = await post("create", {});
  const a = await post("join", { room, name:"Ana", av:5, strict:true });
  check(a.status === 200 && a.j.av === 5, "gewählte Figur bekommen (5)");
  const b = await post("join", { room, name:"Ben", av:5, strict:true });
  check(b.status === 409 && /Ana/.test(b.j.error), "vergebene Figur: Fehler nennt Ana (" + b.j.error + ")");
  const c = await post("join", { room, name:"Cem", av:5 });
  check(c.status === 200 && c.j.av !== 5 && c.j.av >= 0 && c.j.av < 30, "ohne strict: andere freie Figur (" + c.j.av + ")");
  const d = await post("join", { room, name:"Dua" });
  check(d.status === 200 && d.j.av >= 0 && d.j.av < 30, "ohne Wahl: zufällige Figur");
  const x = await post("join", { room, name:"Xa", av:99 });
  check(x.status === 200 && x.j.av < 30, "ungültige Nummer: zufällige Figur");
  const e = await post("join", { room, name:"Ana", token:a.j.token, av:7, strict:true });
  check(e.status === 200 && e.j.av === 7, "Figur in der Lobby ändern (7)");
  const f = await post("join", { room, name:"Ben2", av:5, strict:true });
  check(f.status === 200 && f.j.av === 5, "alte Figur 5 ist wieder frei");
  const g = await post("join", { room, name:"Ana", token:a.j.token, av:5, strict:true });
  check(g.status === 409, "zu vergebener Figur wechseln geht nicht");
  for (let i = 0; i < 24; i++) await post("join", { room, name:"P" + i });
  const V = await view(room, "host=" + hostToken), avs = V.teams.flatMap(t => t.members.map(m => m.av));
  check(avs.length === 29 && new Set(avs).size === 29, "29 Spieler, 29 verschiedene Figuren");
  check(V.teams.every(t => t.members.every(m => Number.isInteger(m.av))), "Host sieht die Figur jedes Spielers");
  const me = await view(room, "token=" + a.j.token);
  check(me.you && me.you.av === 7, "Spieler sieht seine eigene Figur");
  srv.kill(); console.log(`\n${ok}/${ok + bad} bestanden`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("ABBRUCH", e.message); srv.kill(); process.exit(2); });
