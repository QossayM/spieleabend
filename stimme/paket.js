// Sammelt alle festen Erzähler-Stücke (ohne Namen) aus public/host.html, für das Aufnahme-Paket public/pack/.
// Start: node stimme/paket.js [ausgabe.json]   (danach: python stimme/paket.py ausgabe.json)
// Öffnet die Host-Seite headless, lässt den Erzähler jede Situation einmal durchspielen und merkt sich jede Liste,
// aus der er wählt (pickV). Jede Variante wird so zerlegt wie beim Sprechen (chunks), mit und ohne Mac.
const path = require("path"), fs = require("fs"), os = require("os"), { spawn } = require("child_process");
const ROOT = path.resolve(__dirname, ".."), OUT = process.argv[2] || path.join(os.tmpdir(), "spieleabend-paket.json");
const PORT = 9361, SP = 3041, B = "http://localhost:" + SP, TMP = path.join(os.tmpdir(), "spieleabend-paket-chrome");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [ROOT + "/server.js"], { env:{ ...process.env, PORT:SP, VOICE_KEY:"", AI_MOCK:"1" }, stdio:"ignore" });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--remote-debugging-port=" + PORT, "--user-data-dir=" + TMP, "--no-first-run", "--mute-audio", "about:blank"], { stdio:"ignore" });
const done = c => { try { chrome.kill(); srv.kill(); } catch(e){} process.exit(c); };

// Im Browser: alle Situationen durchspielen
const COLLECT = () => {
  const lists = []; const orig = window.pickV;
  window.pickV = (list, seed) => { lists.push(list); return orig(list, seed); };
  const NAMES = ["Xenia", "Quirin", "Yusuf", "Zoltan", "Wanda", "Ilvy"];
  const prog = NAMES.map((n, i) => ({ id:"p" + i, name:n, inGame:true, alive:true, online:true }));
  V.prog = prog;   // chunks() erkennt Namen an V.prog
  const ROLES = [...new Set(["Mafia", "Pate", "Detektiv", "Arzt", "Bürger", "Bürgermeister", "Narr", "Vigilante",
    "Zwilling", ...Object.values(MAF_EXTRA), ...MAF_BAD_NAMES])];   // inkl. der neuen Rollen
  const base = { game:"mafia", code:"ABCD", round:0, prog };
  const say = S => { try { mafNarration({ ...base, ...S }); } catch(e){ console.warn(e); } };
  const news = [{}, { saved:true }, { saved:true, shot:"Wanda", shotRole:"Bürger" }, { saved:true, shotSaved:true }, { shotSaved:true }];
  ROLES.forEach(r => { news.push({ victim:"Xenia", victimRole:r }); news.push({ shot:"Wanda", shotRole:r });
    news.push({ victim:"Xenia", victimRole:"Bürger", shot:"Wanda", shotRole:r }); news.push({ victim:"Xenia", victimRole:r, shotSaved:true });
    news.push({ victim:"Xenia", victimRole:"Bürger", more:[{ how:"killer", name:"Ilvy", role:r }] }); });
  Object.keys(MAF_SAVED).forEach(by => { news.push({ saved:true, savedBy:by }); news.push({ saved:true, savedBy:by, shot:"Wanda", shotRole:"Bürger" }); });
  Object.keys(MAF_MORE).forEach(how => { news.push({ more:[{ how, name:"Ilvy", role:"Bürger" }] }); news.push({ victim:"Xenia", victimRole:"Bürger", more:[{ how, name:"Ilvy", role:"Mafia" }] }); });
  news.push({ victim:"Xenia", victimRole:"Bürger", muted:"Zoltan" }); news.push({ muted:"Zoltan" });
  const hunts = [{ step:"aim", name:"Yusuf" }, { step:"shot", name:"Yusuf" }, ...ROLES.map(r => ({ step:"shot", name:"Yusuf", target:"Wanda", targetRole:r }))];
  const verdicts = [{ tie:true }, { tie:false }, ...ROLES.map(r => ({ out:"Quirin", outRole:r }))];
  const allSteps = [...new Set(["sleep", "mafia", "doc", "det", "vig", ...Object.keys(MAF_OPEN)])];
  for (const mafia of [1, 2]) for (const nightMode of ["eyes", "phone"]) for (const night of [1, 2, 3]) for (let seed = 0; seed < 3; seed++){
    const setup = { ...Object.fromEntries(Object.keys(MAF_EXPLAIN).map(k => [k, 1])), mafia }, S0 = { setup, nightMode, night, round:seed, steps:allSteps };
    say({ ...S0, phase:"roles" });
    allSteps.forEach(step => { say({ ...S0, phase:"night", step }); say({ ...S0, phase:"night", step, ghost:["doc", "det", "vig"] }); });
    news.forEach(n => { say({ ...S0, phase:"morning", news:n, step:null }); say({ ...S0, phase:"morning", news:n, step:null, ghost:["vig"] }); });
    say({ ...S0, phase:"day" }); say({ ...S0, phase:"vote" });
    verdicts.forEach(v => say({ ...S0, phase:"verdict", verdict:v }));
    hunts.forEach(hunt => { say({ ...S0, phase:"hunt", hunt }); say({ ...S0, phase:"over", winner:"town", ann:"hunt", hunt }); });
    [...new Set(["town", "mafia", "jester", ...Object.keys(MAF_WIN)])].forEach(winner => { say({ ...S0, phase:"over", winner, verdict:verdicts[3] }); say({ ...S0, phase:"over", winner, news:news[5] }); });
  }
  // feste Listen sicherheitshalber ganz
  [MAF_CLOSE, MAF_GHOST, MAF_SAVED, MAF_WIN, MAF_OPEN, MAF_STAND].forEach(o => Object.values(o).forEach(l => Array.isArray(l) && lists.push(l)));
  Object.values(MAF_REACT).forEach(m => Object.values(m).forEach(l => lists.push(l)));
  Object.values(MAF_EXPLAIN).forEach(t => lists.push([t])); [MAF_EXPLAIN_INTRO, MAF_EXPLAIN_OUTRO].forEach(l => lists.push(l));   // Rollenerklärung am Anfang
  window.pickV = orig;
  const out = new Map();
  for (const l of lists) for (const el of l) if (typeof el === "string" && el.trim())
    for (const local of [true, false]) for (const c of chunks(el, local)) if (!c.name){
      const t = c.t.replace(/\s*…$/, "");   // das „…“ des Schlusssatzes: Host sucht die Aufnahme auch ohne
      if (/[a-zäöüß]/i.test(t)) out.set(packId(t), t);
    }
  return [...out].map(([id, t]) => ({ id, t }));
};

(async () => {
  await sleep(1500);
  const t = await (await fetch(`http://localhost:${PORT}/json/new?about:blank`, { method:"PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const wait = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)){ wait.get(d.id)(d); wait.delete(d.id); } };
  const cmd = (method, params = {}) => new Promise(r => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cmd("Page.enable"); await cmd("Page.navigate", { url:B + "/host" }); await sleep(3000);
  const r = await cmd("Runtime.evaluate", { expression:"(" + COLLECT.toString() + ")()", returnByValue:true });
  if (r.result.exceptionDetails){ console.log("Fehler:", JSON.stringify(r.result.exceptionDetails).slice(0, 500)); return done(1); }
  const items = r.result.result.value;
  fs.writeFileSync(OUT, JSON.stringify(items, null, 1));
  console.log(items.length + " Stücke ohne Namen -> " + OUT);
  done(0);
})().catch(e => { console.log(e); done(1); });
