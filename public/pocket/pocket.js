// Pocket TTS (Kyutai, deutsch, ONNX) direkt im Browser: spricht mit der Stimme „h“, ohne Server und ohne Installation.
// Braucht window.ort (onnxruntime-web) und makeTokenizer (spm.js). Modelldateien kommen von Hugging Face und bleiben im Browser-Speicher.
const PocketTTS = (() => {
  const REV = "58a6d00cf13d239b6748cb0769f35c580a8f606c";
  const HF = `https://huggingface.co/KevinAHM/pocket-tts-onnx/resolve/${REV}/onnx/german/`;
  const CACHE = "spieleabend-pocket-" + REV.slice(0, 8);
  let base = { hf:HF, local:"/pocket/" };
  const MODELS = { main:"flow_lm_main_int8.onnx", flow:"flow_lm_flow_int8.onnx", dec:"mimi_decoder_int8.onnx", txt:"text_conditioner.onnx" };
  const SIZES = { main:76.3e6, flow:10.0e6, dec:22.7e6, txt:16.4e6 };   // für die Fortschrittsanzeige
  let S = null, B = null, encode = null, voice = null;

  async function fetchCached(url, onBytes){
    const c = await caches.open(CACHE);
    const hit = await c.match(url);
    if (hit){ const b = await hit.arrayBuffer(); onBytes && onBytes(b.byteLength); return b; }
    const r = await fetch(url); if (!r.ok) throw new Error("Download fehlgeschlagen: " + url.split("/").pop());
    const rd = r.body.getReader(), parts = []; let got = 0;
    for (;;){ const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onBytes && onBytes(value.length, true); }
    const buf = new Uint8Array(got); let o = 0; for (const p of parts){ buf.set(p, o); o += p.length; }
    await c.put(url, new Response(buf.slice().buffer));
    return buf.buffer;
  }
  // Ist alles schon im Browser? (dann ist Mafia ohne Download sofort spielbar)
  async function installed(){
    try { const c = await caches.open(CACHE); for (const f of Object.values(MODELS)) if (!await c.match(base.hf + f)) return false; return true; } catch(e){ return false; }
  }
  async function load(onProgress){
    if (S) return;
    const total = Object.values(SIZES).reduce((a, b) => a + b, 0); let done = 0;
    const tick = (n, fresh) => { done += n; onProgress && onProgress(Math.min(0.99, done / total), fresh); };
    const [bundle, vocab, vh] = await Promise.all([fetch(base.local + "bundle.json").then(r => r.json()), fetch(base.local + "vocab.json").then(r => r.json()),
                                                   fetch(base.local + "voice_h.f32?v=c09d3c82").then(r => r.arrayBuffer())]);
    B = bundle; encode = makeTokenizer(vocab);
    const bufs = {};
    for (const [k, f] of Object.entries(MODELS)) bufs[k] = await fetchCached(base.hf + f, tick);   // nacheinander: gleichmäßiger Fortschritt
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
    const opt = { executionProviders:["wasm"], graphOptimizationLevel:"all" };
    S = {}; for (const k of Object.keys(MODELS)) S[k] = await ort.InferenceSession.create(bufs[k], opt);
    voice = await prefill(new Float32Array(vh));
    onProgress && onProgress(1);
  }
  // Im Proxy-Modus wandern die Eingabepuffer in den Worker und sind danach leer: wiederverwendete Daten immer als Kopie übergeben
  const T = (type, data, dims) => new ort.Tensor(type, data, dims);
  function initState(man){
    const st = {};
    for (const e of man){
      const n = e.shape.reduce((a, b) => a * b, 1);
      if (e.dtype === "float32"){ const a = new Float32Array(n); if (e.fill === "nan") a.fill(NaN); else if (e.fill === "ones") a.fill(1); st[e.input_name] = T("float32", a, e.shape); }
      else if (e.dtype === "int64"){ const a = new BigInt64Array(n); if (e.fill === "ones") a.fill(1n); st[e.input_name] = T("int64", a, e.shape); }
      else { const a = new Uint8Array(n); if (e.fill === "ones") a.fill(1); st[e.input_name] = T("bool", a, e.shape); }
    }
    return st;
  }
  async function step(sess, man, st, feeds){
    const r = await sess.run({ ...feeds, ...st }), next = {};
    for (const e of man) next[e.input_name] = r[e.output_name];
    return [r, next];
  }
  const EMPTY_SEQ = () => T("float32", new Float32Array(0), [1, 0, 32]), EMPTY_TXT = () => T("float32", new Float32Array(0), [1, 0, 1024]);
  async function prefill(cond){
    const [, st] = await step(S.main, B.flow_lm_state_manifest, initState(B.flow_lm_state_manifest),
                              { sequence:EMPTY_SEQ(), text_embeddings:T("float32", cond, [1, cond.length / 1024, 1024]) });
    return st;
  }
  const copyState = st => { const o = {}; for (const [k, v] of Object.entries(st)) o[k] = T(v.type, v.data.slice(), v.dims); return o; };
  // Kunstpausen („war … Bürgerin“) als Komma: bei „…“ mitten im Satz hört das Modell sonst einfach auf
  const clean = text => text.replace(/(\p{L})\1{2,}/gu, "$1").replace(/\s*(…|\.\.\.)\s*$/, "").replace(/\s*(…|\.\.\.)\s*/g, ", ").replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
  function prep(text){
    text = text.replace(/\s+/g, " ").trim();
    const fae = (text.split(" ").length <= 4 ? 3 : 1) + 2;
    text = text[0].toUpperCase() + text.slice(1);
    if (!/[.!?]$/.test(text)) text += ".";
    return [text, fae];
  }
  let spare = null;
  const gauss = () => { if (spare !== null){ const v = spare; spare = null; return v; }
    let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); const m = Math.sqrt(-2 * Math.log(u)); spare = m * Math.sin(2 * Math.PI * v); return m * Math.cos(2 * Math.PI * v); };
  // Ein Stück: erst die Latents (schnell), dann prüfen, dann erst zu Audio machen. Das Modell würfelt; geht es mal
  // daneben (kein Satzende, viel zu lang), wird ruhiger neu gewürfelt.
  async function latents(text, temp){
    const [t, fae] = prep(text);
    let st = copyState(voice);
    const ids = encode(t);
    const emb = (await S.txt.run({ token_ids:T("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]) })).embeddings;
    [, st] = await step(S.main, B.flow_lm_state_manifest, st, { sequence:EMPTY_SEQ(), text_embeddings:emb });
    let seq = new Float32Array(32).fill(NaN), eos = null;
    const lat = [], max = Math.round((t.split(" ").length + 2) * 12.5), sd = Math.sqrt(temp);
    for (let i = 0; i < max; i++){
      let r; [r, st] = await step(S.main, B.flow_lm_state_manifest, st, { sequence:T("float32", seq.slice(), [1, 1, 32]), text_embeddings:EMPTY_TXT() });
      if (eos === null && r.eos_logit.data[0] > -4) eos = i;
      if (eos !== null && i >= eos + fae) break;
      const x = new Float32Array(32); for (let j = 0; j < 32; j++) x[j] = gauss() * sd;
      const f = (await S.flow.run({ c:r.conditioning, s:T("float32", new Float32Array([0]), [1, 1]), t:T("float32", new Float32Array([1]), [1, 1]), x:T("float32", x.slice(), [1, 32]) })).flow_dir.data;
      for (let j = 0; j < 32; j++) x[j] += f[j];
      lat.push(x); seq = x;
    }
    return { lat, eos };
  }
  async function decode(lat){
    let ms = initState(B.mimi_state_manifest); const out = [];
    for (const x of lat){ let d; [d, ms] = await step(S.dec, B.mimi_state_manifest, ms, { latent:T("float32", x.slice(), [1, 1, 32]) }); out.push(d.audio_frame.data.slice()); }
    const n = out.reduce((a, b) => a + b.length, 0), audio = new Float32Array(n); let o = 0; for (const p of out){ audio.set(p, o); o += p.length; }
    return audio;
  }
  async function sentence(text, temp){
    const expect = text.length / 13 + 1;                      // Sekunden, grob: 13 Zeichen pro Sekunde
    let r = null;
    for (let a = 0; a < 3; a++){
      r = await latents(text, a ? Math.max(0.3, temp - 0.15 * a) : temp);
      if (r.eos !== null && r.lat.length / 12.5 < expect * 1.8) break;
    }
    return decode(r.lat);
  }
  // Ganzer Spruch: Sätze zu Stücken bis 50 Token bündeln (wie das Original; einzelne Mini-Sätze spricht das Modell schlecht),
  // mit kurzer Pause dazwischen. Ergebnis: 24 kHz mono
  function groups(text){
    const sents = (clean(text).match(/[^.!?]+[.!?]*/g) || []).map(s => s.trim()).filter(s => /[\p{L}\d]/u.test(s)), out = [];
    let cur = "", n = 0;
    for (const s of sents){ const k = encode(s).length;
      if (cur && n + k > 50){ out.push(cur); cur = s; n = k; } else { cur = cur ? cur + " " + s : s; n += k; } }
    if (cur) out.push(cur);
    return out;
  }
  // Warteschlange: eins nach dem anderen. Dringendes (wird gerade gebraucht) kommt vor Vorbestelltes.
  const queue = [], jobs = new Map(); let running = false;
  async function pump(){
    if (running) return; running = true;
    while (queue.length){
      const j = queue.shift();
      try {
        const gap = new Float32Array(Math.round(0.22 * 24000)), pieces = [];
        for (const p of groups(j.text)){ if (pieces.length) pieces.push(gap); pieces.push(await sentence(p, j.temp)); }
        const n = pieces.reduce((a, b) => a + b.length, 0), audio = new Float32Array(n); let o = 0; for (const p of pieces){ audio.set(p, o); o += p.length; }
        j.ok(audio);
      } catch(e){ j.no(e); }
      jobs.delete(j.text);
    }
    running = false;
  }
  function speak(text, urgent = false, temp = 0.6){
    let j = jobs.get(text);
    if (!j){ j = { text, temp }; j.p = new Promise((ok, no) => { j.ok = ok; j.no = no; }); jobs.set(text, j); queue.push(j); }
    if (urgent){ const i = queue.indexOf(j); if (i > 0){ queue.splice(i, 1); queue.unshift(j); } }
    pump();
    return j.p;
  }
  // schon vorbestellt, aber jetzt dringend: nach vorn
  const hurry = text => { const j = jobs.get(text), i = j ? queue.indexOf(j) : -1; if (i > 0){ queue.splice(i, 1); queue.unshift(j); } };
  // Wartende Sätze verwerfen (Spiel vorbei): der gerade laufende Satz wird noch fertig
  const drop = () => { for (const j of queue.splice(0)){ jobs.delete(j.text); j.no(new Error("abgebrochen")); } };
  return { load, installed, speak, hurry, drop, groups, ready:() => !!S, setBase:b => base = { ...base, ...b }, SAMPLE_RATE:24000 };
})();
