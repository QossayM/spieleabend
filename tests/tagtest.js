const B = "http://localhost:3012", K = "testkey";
const post = (p, b) => fetch(B + p, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(b) }).then(r => r.json());
let ok = 0, bad = 0; const check = (c, m) => { c ? ok++ : bad++; console.log((c ? "OK  " : "FAIL") + " " + m); };
let tag = "A", stop = false;
(async function worker(){ while (!stop){ const r = await fetch(`${B}/voice/next?key=${K}&n=6${tag === null ? "" : "&v=" + tag}`); if (r.status !== 200) continue;
  const { jobs } = await r.json(); const me = tag;
  for (const j of jobs) await fetch(`${B}/voice/done?key=${K}&id=${j.id}${me === null ? "" : "&v=" + me}`, { method:"POST", body:Buffer.from("RIFF" + (me || "alt") + "|" + j.text) }); } })();
const view = async (room, host) => { const r = await fetch(`${B}/events?room=${room}&host=${host}`); const rd = r.body.getReader(); let b = "";
  for (;;){ const { value } = await rd.read(); b += new TextDecoder().decode(value); const m = b.split("\n\n").find(x => x.startsWith("data:")); if (m){ rd.cancel(); return JSON.parse(m.slice(5)); } } };
(async () => {
  await new Promise(r => setTimeout(r, 300));
  const { room, hostToken } = await post("/api/create", {});
  const tts = t => fetch(`${B}/tts?` + new URLSearchParams({ room, host:hostToken, t, now:1 })).then(r => r.text());
  check((await view(room, hostToken)).voice === "A", "Host sieht Stimme A");
  check((await tts("Hallo")).startsWith("RIFFA"), "Satz kommt in Stimme A");
  tag = "B"; await tts("Zwischendurch");   // die offene Anfrage läuft noch mit A, die nächste meldet B
  await tts("Noch einer");
  check((await view(room, hostToken)).voice === "B", "Host sieht nach Wechsel Stimme B");
  check((await tts("Hallo")).startsWith("RIFFB"), "gleicher Satz kommt jetzt neu in Stimme B (alter Speicher verworfen)");
  tag = null; await tts("x1"); await tts("x2");
  check((await view(room, hostToken)).voice === true, "altes Mac-Programm ohne Kennung: Stimme gilt als verbunden");
  stop = true; console.log(`\n${ok} OK, ${bad} FEHLER`); process.exit(0);
})();
