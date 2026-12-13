// KI-Helfer über Google Gemini und/oder Groq (beide mit OpenAI-kompatibler Schnittstelle).
// Sind beide Schlüssel gesetzt (GEMINI_API_KEY, GROQ_API_KEY), prüft Gemini und Groq springt ein,
// sobald Gemini am Limit ist oder nicht antwortet. Mit nur einem Schlüssel läuft nur dieser.
// Ohne Schlüssel ist alles aus und die Spiele laufen mit ihren eigenen Regeln weiter.
// Gratis-Tarife: wenige Anfragen pro Minute und pro Tag, deshalb wird gebündelt und zwischengespeichert.
const MOCK = process.env.AI_MOCK === "1";          // für lokale Tests ohne Schlüssel

function provider(name, key, url, models, perMin, perDay){
  return { name, key:String(key || "").trim(), url, models, perMin, perDay,
           model:models[0], ok:0, fail:0, lastError:"", blockedUntil:0, minute:[], day:{ d:"", n:0 } };
}
// Reihenfolge = Vorrang: die erste ist die Haupt-KI, die nächste springt ein
const PROVIDERS = [
  provider("Gemini", process.env.GEMINI_API_KEY, "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    [process.env.GEMINI_MODEL || "gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"],
    Number(process.env.GEMINI_MAX_PER_MIN) || 12, Number(process.env.GEMINI_MAX_PER_DAY) || Number(process.env.AI_MAX_PER_DAY) || 900),
  provider("Groq", process.env.GROQ_API_KEY, "https://api.groq.com/openai/v1/chat/completions",
    [process.env.GROQ_MODEL || "openai/gpt-oss-120b", "openai/gpt-oss-20b", "llama-3.3-70b-versatile"],
    Number(process.env.GROQ_MAX_PER_MIN) || 24, Number(process.env.GROQ_MAX_PER_DAY) || Number(process.env.AI_MAX_PER_DAY) || 900),
].filter(p => p.key);

const free = p => Date.now() >= p.blockedUntil;
function room(p){                                   // noch Anfragen frei (pro Minute und pro Tag)?
  const now = Date.now(), d = new Date().toISOString().slice(0, 10);
  p.minute = p.minute.filter(t => now - t < 60000);
  if (p.day.d !== d) p.day = { d, n:0 };
  return p.minute.length < p.perMin && p.day.n < p.perDay;
}
const usable = p => free(p) && room(p);
const available = () => MOCK || PROVIDERS.some(free);
const budget = () => MOCK || PROVIDERS.some(usable);

function status(){
  if (MOCK) return { on:true, text:"KI-Testmodus" };
  if (!PROVIDERS.length) return { on:false, text:"Kein KI-Schlüssel hinterlegt (GEMINI_API_KEY und/oder GROQ_API_KEY)" };
  const names = PROVIDERS.map(p => p.name).join(" + ");
  if (!PROVIDERS.some(free)) return { on:false, text:"Limit erreicht, kurze Pause" };
  if (!budget()) return { on:false, text:PROVIDERS.every(p => p.day.n >= p.perDay) ? "Tageslimit erreicht" : "Minutenlimit erreicht, gleich geht's weiter" };
  const ok = PROVIDERS.reduce((s, p) => s + p.ok, 0), fail = PROVIDERS.reduce((s, p) => s + p.fail, 0);
  return { on:true, text:fail > ok && fail > 2 ? "KI antwortet gerade unzuverlässig" : "KI bereit (" + names + ")" };
}

// Antwort als JSON herauslösen, auch wenn das Modell Text drumherum schreibt
function parseJson(s){
  try { return JSON.parse(s); } catch(e){}
  const m = String(s || "").match(/\{[\s\S]*\}/); if (m){ try { return JSON.parse(m[0]); } catch(e){} }
  return null;
}

// Erst die Haupt-KI, bei Limit oder Fehler die nächste
async function chat(system, user, opts = {}){
  if (MOCK) return mock(system, user);
  const list = PROVIDERS.filter(usable);
  if (!list.length) throw new Error(PROVIDERS.length ? "KI-Limit erreicht" : "KI nicht verfügbar");
  let err;
  for (const p of list){
    try { return await ask(p, system, user, { ...opts, model:p.model }); }
    catch(e){ err = e; }
  }
  throw err;
}

async function ask(p, system, user, { maxTokens = 700, temperature = 0.2, model }){
  p.minute.push(Date.now()); p.day.n++;
  const body = { model, temperature, max_tokens:maxTokens, response_format:{ type:"json_object" },
    messages:[{ role:"system", content:system }, { role:"user", content:user }] };
  if (/gpt-oss|gemini/.test(model)) body.reasoning_effort = "low";
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
  try {
    const res = await fetch(p.url, { method:"POST", signal:ctl.signal,
      headers:{ "Authorization":"Bearer " + p.key, "Content-Type":"application/json" }, body:JSON.stringify(body) });
    const next = p.models[p.models.indexOf(model) + 1];
    if (res.status === 429){
      if (next && room(p)) return ask(p, system, user, { maxTokens, temperature, model:next });   // anderes Modell hat eigenes Limit
      const wait = Number(res.headers.get("retry-after")) || 20;
      p.blockedUntil = Date.now() + Math.min(120, wait) * 1000;
      throw new Error(p.name + "-Limit (429)");
    }
    if (!res.ok){
      const t = await res.text().catch(() => "");
      // Modell überlastet (503) oder nicht (mehr) verfügbar: nächstes Modell probieren, beim Wegfall dauerhaft wechseln
      if (next && room(p) && (res.status === 503 || res.status === 500 || res.status === 404 || res.status === 403 || /model/i.test(t))){
        if (res.status === 404) p.model = next; return ask(p, system, user, { maxTokens, temperature, model:next }); }
      throw new Error(p.name + " " + res.status + " " + t.slice(0, 120));
    }
    const j = await res.json();
    const out = parseJson(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content);
    if (!out) throw new Error("Antwort war kein JSON");
    p.ok++; return out;
  } catch(e){
    p.fail++; p.lastError = String(e.message || e); throw e;
  } finally { clearTimeout(to); }
}

/* ---------- Bündelnde Prüfwarteschlange ----------
   Viele kleine Prüfungen (z. B. Stadt-Land-Fluss-Antworten aller Spieler) werden gesammelt
   und alle ~1,5 s in EINER Anfrage geprüft. Gleiche Fragen landen im Zwischenspeicher. */
function makeChecker({ system, render, maxBatch = 25, interval = 1500, temperature = 0.2, judge = null }){
  const cache = new Map(), queue = new Map();   // key -> { item, cbs:[] }
  let busy = false;
  async function tick(){
    if (busy || !queue.size) return;
    // Limit erreicht: nicht ewig warten (sonst hängt „KI prüft …“), sondern ohne KI weitermachen
    if (!available() || !budget()){ const all = [...queue.values()]; queue.clear(); all.forEach(v => v.cbs.forEach(cb => cb(null))); return; }
    busy = true;
    const batch = [...queue.entries()].slice(0, maxBatch);
    batch.forEach(([k]) => queue.delete(k));
    try {
      const out = await chat(system, render(batch.map(([, v]) => v.item)), { maxTokens:1500, temperature });
      const res = (Array.isArray(out.results) ? out.results : []).filter(x => x && typeof x === "object");
      // Nach Nummer zuordnen. Nur wenn die KI gar keine Nummern schickt, nach Reihenfolge (sonst bekäme ein Item das Urteil eines anderen)
      const numbered = res.some(x => x.i != null);
      batch.forEach(([k, v], i) => {
        const r = numbered ? res.find(x => +x.i === i) : res.length === batch.length ? res[i] : null;
        const val = !r ? null : judge ? judge(r) : { ok:r.ok === true || r.ok === "true", hint:String(r.hint || "").slice(0, 80), info:String(r.was || "").slice(0, 80) };
        if (val){ if (cache.size >= 5000) cache.delete(cache.keys().next().value); cache.set(k, val); }
        v.cbs.forEach(cb => cb(val));
      });
    } catch(e){
      batch.forEach(([, v]) => v.cbs.forEach(cb => cb(null)));   // null = KI konnte nicht prüfen
    } finally { busy = false; }
  }
  setInterval(tick, interval).unref();
  return {
    check(key, item, cb){
      if (cache.has(key)) return cb(cache.get(key));
      if (!available() || !budget()) return cb(null);
      const q = queue.get(key); if (q) q.cbs.push(cb); else queue.set(key, { item, cbs:[cb] });
    },
    pending: () => queue.size,
  };
}


/* ---------- Testmodus ohne Schlüssel (AI_MOCK=1) ---------- */
function mock(system, user){
  const u = String(user);
  if (/"items"/.test(u)){
    const items = (parseJson(u) || {}).items || [];
    return { results:items.map((it, i) => {
      const t = String(it.antwort || it.eingabe || "").toLowerCase();
      const bad = /xxx|quatsch|asdf/.test(t);
      return { i, ok:!bad, hint:bad ? "Passt nicht zur Kategorie" : "", was:bad ? "" : "Testmodus", buchstabe:true, echt:!bad, kategorie:!bad };
    }) };
  }
  return { text:"KI-Moderator (Test): Starke Runde, alle!" };
}

module.exports = { chat, makeChecker, status, available, parseJson };
