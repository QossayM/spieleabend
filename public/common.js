// Gemeinsame Helfer für Host und Handy
const $ = id => document.getElementById(id);
function el(tag, cls, txt){ const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
// Punkte einer Runde: „Kein Punkt“, „+1 Punkt“, „+3 Punkte“
const punkteText = n => !n ? "Kein Punkt" : "+" + n + (n === 1 ? " Punkt" : " Punkte");
// Namen aufzählen: „Ali“, „Ali & Bea“, „Ali, Bea & Cem“
const namenListe = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " & " + l[l.length - 1];
// Schätz-Duell: „ca.“ gehört vor die Lösung, nicht als einsames Wort darunter. note = was sonst noch zu sagen bleibt
const schNotiz = n => { const m = /^ca\.(?:$|,\s*)/.exec(n || ""); return { ca:!!m, note:m ? n.slice(m[0].length) : n || "" }; };
const TC = i => `var(--t${i})`;
const PC = ["#ff6f59","#43e5a6","#6fd3ff","#c6f04a","#ffc53d","#ff8fd6","#ffa94d","#b9f2e8"];
const fmt = n => Number(n).toLocaleString("de-AT", { maximumFractionDigits:3 });
const store = { get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } },
                set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} },
                del(k){ try { localStorage.removeItem(k); } catch(e){} } };

let clockOffset = 0;
// Verbindung zum Raum. Bricht sie ab, prüft ein Wächter alle 2 s, ob der Raum noch existiert:
// ja -> neu verbinden (WLAN-Aussetzer, Server-Neustart), nein -> onGone (Raum ist weg).
function connect(qs, onView, onStatus, onEvent, onGone){
  let es, timer = null, closed = false;
  const watch = () => {
    if (timer || closed) return;
    timer = setInterval(async () => {
      if (closed){ clearInterval(timer); timer = null; return; }
      if (es && es.readyState === 1){ clearInterval(timer); timer = null; return; }
      try {
        const r = await fetch("/exists?room=" + encodeURIComponent(qs.room), { cache:"no-store" });
        if (r.status === 404){ clearInterval(timer); timer = null; closed = true; if (es) es.close(); onGone && onGone(); }
        else if (r.ok && (!es || es.readyState === 2)) open();
      } catch(e){ /* Server gerade nicht erreichbar, weiter warten */ }
    }, 2000);
  };
  const open = () => {
    if (es) es.close();
    es = new EventSource("/events?" + new URLSearchParams(qs));
    es.onmessage = e => { const v = JSON.parse(e.data); clockOffset = v.now - Date.now(); onStatus && onStatus(true); onView(v); };
    es.onerror = () => { onStatus && onStatus(false); watch(); };
    ["draw", "drawsync", "seen"].forEach(t => es.addEventListener(t, e => onEvent && onEvent(t, JSON.parse(e.data))));
  };
  open(); watch();
  return { reopen:open, close(){ closed = true; es && es.close(); } };
}
async function post(path, data){
  const r = await fetch("/api/" + path, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(data) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok){ const e = new Error(j.error || "Fehler"); e.status = r.status; throw e; }
  return j;
}
const secsLeft = endAt => Math.max(0, Math.ceil((endAt - (Date.now() + clockOffset)) / 1000));
const mmss = s => Math.floor(s/60) + ":" + String(s % 60).padStart(2, "0");
// Countdown-Elemente: <span data-end="…" data-total="…">
setInterval(() => {
  document.querySelectorAll("[data-end]").forEach(x => {
    const s = secsLeft(+x.dataset.end);
    if (x.dataset.grundpose){
      const pose = fanusZeit(x.dataset.grundpose, s);
      if (x.dataset.pose !== pose) x.dataset.pose = pose;
      return;
    }
    if (x.classList.contains("bar")){ x.style.setProperty("--p", Math.max(0, s / (+x.dataset.total || 1))); return; }
    x.textContent = s > 0 ? mmss(s) : "Zeit!";
    x.classList.toggle("low", s <= 5);
  });
}, 200);
// Ohne Endzeit (z. B. solange der Mafia-Erzähler spricht): Uhr wartet, Balken bleibt voll
function countdown(endAt, cls){ if (!endAt) return el("span", "clock wait " + (cls || ""), "…");
  const s = el("span", "clock " + (cls || "")); s.dataset.end = endAt; s.textContent = mmss(secsLeft(endAt)); return s; }
function timebar(endAt, totalSec){ const b = el("div", "bar"); if (!endAt){ b.style.setProperty("--p", 1); return b; }
  b.dataset.end = endAt; b.dataset.total = totalSec; b.style.setProperty("--p", secsLeft(endAt)/totalSec); return b; }

/* „2.850“, „3,05“, „1,8 Mio“ */
function parseNum(s){
  s = String(s).trim().toLowerCase().replace(/\s+/g, " ");
  let mult = 1;
  const m = s.match(/(mrd|milliarde\w*|mio|million\w*|tsd|tausend)\.?$/);
  if (m){ mult = /^m(rd|illiard)/.test(m[1]) ? 1e9 : /^(mio|million)/.test(m[1]) ? 1e6 : 1e3; s = s.slice(0, m.index).trim(); }
  s = s.replace(/\s/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s);
  return isFinite(n) && /^-?[\d.]+$/.test(s) ? Math.round(n * mult * 1000) / 1000 : NaN;
}
const pct = (g, a) => { const r = Math.abs(g - a) / Math.max(Math.abs(a), 1e-9) * 100; return (r < 10 ? r.toFixed(1).replace(".", ",") : Math.round(r).toLocaleString("de-AT")) + " %"; };

/* Maßband für die Schätz-Auflösung */
function tape(answer, year, marks){
  const vals = [answer, ...marks.map(m => m.value)];
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (!year) lo = Math.min(0, lo);
  let span = hi - lo || Math.abs(answer) || 1; lo -= span * .06; hi += span * .06; span = hi - lo;
  const pos = v => (v - lo) / span * 100;
  const wrap = el("div", "tapewrap"), t = el("div", "tape");
  const put = (v, color, txt, cls, lv) => {
    const k = el("div", "mk " + cls); k.style.setProperty("--c", color); k.style.setProperty("--lv", lv);
    const p = pos(v); k.style.left = p + "%"; if (p < 12) k.classList.add("edgeL"); if (p > 88) k.classList.add("edgeR");
    k.appendChild(el("span", null, txt)); t.appendChild(k);
  };
  const lastAt = []; let maxLv = 0;
  marks.map(m => ({ m, x:pos(m.value) })).sort((a, b) => a.x - b.x).forEach(it => {
    let lv = 0; while (lastAt[lv] !== undefined && it.x - lastAt[lv] < 20) lv++;
    lastAt[lv] = it.x; maxLv = Math.max(maxLv, lv); put(it.m.value, it.m.color, it.m.name, "up", lv);
  });
  put(answer, "var(--fg)", "Lösung", "truth dn", 0);
  wrap.style.paddingTop = (36 + maxLv * 20) + "px";
  wrap.appendChild(t); return wrap;
}

/* Zeichenfläche (4:3). Koordinaten sind 0..1, damit Handy und Fernseher dasselbe Bild zeigen.
   Das Element bleibt über Neuzeichnungen hinweg erhalten, die Striche liegen im Speicher. */
const INK = ["#1a0820", "#e8432f", "#2f6fe8", "#1f9d5c", "#f5f0e6"];   // letzte Farbe = Radierer (Papier)
const PEN = [0.006, 0.013, 0.045];
function makeBoard(){
  const cv = el("canvas", "board-canvas"), ctx = cv.getContext("2d");
  const B = { cv, ctx, n:-1, strokes:[] };
  const lw = s => PEN[s.w] * cv.width;
  const seg = (s, from) => {
    const P = s.p, W = cv.width, H = cv.height;
    ctx.strokeStyle = INK[s.c]; ctx.fillStyle = INK[s.c]; ctx.lineWidth = lw(s); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (P.length === 1 || (from === 0 && P.length === 1)){ ctx.beginPath(); ctx.arc(P[0][0]*W, P[0][1]*H, lw(s)/2, 0, Math.PI*2); ctx.fill(); return; }
    ctx.beginPath(); const a = Math.max(0, from - 1); ctx.moveTo(P[a][0]*W, P[a][1]*H);
    for (let i = a + 1; i < P.length; i++) ctx.lineTo(P[i][0]*W, P[i][1]*H);
    ctx.stroke();
  };
  B.redraw = () => { ctx.fillStyle = INK[4]; ctx.fillRect(0, 0, cv.width, cv.height); B.strokes.forEach(s => seg(s, 0)); };
  B.fit = () => {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(r.width * 0.75 * dpr);
    if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
    B.redraw();
  };
  B.reset = n => { B.n = n; B.strokes = []; B.redraw(); };
  B.sync = d => { B.n = d.n; B.strokes = d.strokes.map(s => ({ ...s, p:s.p.slice() })); B.redraw(); };
  B.add = d => {
    if (d.n !== B.n) B.reset(d.n);
    for (const x of d.segs){
      let s = B.strokes.find(q => q.id === x.id);
      if (!s){ s = { id:x.id, c:x.c, w:x.w, p:[] }; B.strokes.push(s); }
      const from = s.p.length; s.p.push(...x.p); seg(s, from);
    }
  };
  B.seg = seg;
  window.addEventListener("resize", () => { if (cv.isConnected) B.fit(); });
  return B;
}

/* Ansicht aktualisieren statt neu bauen: build() füllt eine leere Kopie von live, danach werden nur die
   Unterschiede übernommen. So bleiben Eingabefelder (Fokus, Tastatur, Autokorrektur), gedrückte Knöpfe
   und die Zeichenfläche erhalten, auch wenn ständig Updates vom Server kommen.
   Handler bitte als on…-Eigenschaft setzen und Elemente darin über die id holen, nicht über die Closure. */
const ON_PROPS = ["onclick","onsubmit","onchange","oninput","onblur","onfocus","onkeydown","onpointerdown","onpointerup","onpointerleave","onpointercancel","oncontextmenu"];
function sameNode(a, b){
  if (a.nodeType !== b.nodeType) return false;
  if (a.nodeType !== 1) return true;
  return a.tagName === b.tagName && a.id === b.id && (a.tagName !== "CANVAS" || a === b) && (a.tagName !== "INPUT" || a.type === b.type);
}
function syncAttrs(a, b){
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
}
function patchNode(a, b){
  if (a.nodeType !== 1){ if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  syncAttrs(a, b);
  for (const p of ON_PROPS) if (a[p] !== b[p]) a[p] = b[p];
  if (a.tagName === "INPUT"){ if (a !== document.activeElement && !a.value && b.value) a.value = b.value; return; }   // getippter Text gehört dem Nutzer
  if (a.hasAttribute("data-keep")) return;
  morphChildren(a, b);
}
function morphChildren(live, next){
  const nc = [...next.childNodes];
  let i = 0;
  for (const n of nc){
    let l = live.childNodes[i];
    if (l && !sameNode(l, n) && n.nodeType === 1 && n.id){
      // Element mit derselben id weiter hinten? Dann die Elemente dazwischen entfernen statt es zu verschieben (Verschieben kostet den Fokus)
      let j = l; while (j && !(j.nodeType === 1 && j.id === n.id)) j = j.nextSibling;
      if (j && sameNode(j, n)){ while (live.childNodes[i] !== j) live.removeChild(live.childNodes[i]); l = j; }
    }
    if (!l) live.appendChild(n); else if (sameNode(l, n)) patchNode(l, n); else live.replaceChild(n, l);
    i++;
  }
  while (live.childNodes.length > i) live.removeChild(live.lastChild);
}
function patchInto(live, build){
  const tmp = live.cloneNode(false), anim = live.classList.contains("enter");
  build(tmp);
  syncAttrs(live, tmp); if (anim) live.classList.add("enter");
  for (const p of ON_PROPS) if (live[p] !== tmp[p]) live[p] = tmp[p];
  morphChildren(live, tmp);
}
// Zeichenfläche in ihren Platzhalter hängen (nur wenn sie dort noch nicht ist, sonst reißt der Strich ab)
function mountCanvas(slotId, B){
  const w = $(slotId); if (!w || B.cv.parentNode === w) return;
  w.appendChild(B.cv); requestAnimationFrame(B.fit);
}

// Spiele, in denen jeder für sich spielt (Punkte pro Person statt pro Team)
const isSolo = v => (v.game === "sch" && v.mode === "solo") || ["slf", "bluff", "who", "spy", "mafia", "stn"].includes(v.game);
const WHO_CAT = { Person:"eine Person", Land:"ein Land", Stadt:"eine Stadt", Tier:"ein Tier", Ding:"ein Ding", Essen:"etwas zum Essen oder Trinken", Bauwerk:"ein Bauwerk", Figur:"eine erfundene Figur" };
const LETTER = i => String.fromCharCode(65 + i);


// Nur sichtbare Ereignisse auswerten. Keine Zufallswechsel bei Verbindungsupdates.
const fanusSpiel = {
  sch:"frage", leo:"sterne", act:"lachen", slf:"start",
  bluff:"psst", who:"frage", stn:"lupe", spy:"lupe", mafia:"psst", wb:"nervoes"
};
// Wortbombe: Aufgabe als [davor, hervorgehoben, danach]
function wbTopicParts(t){
  if (!t) return ["", "", ""];
  if (t.k === "anfang") return ["Wort, das mit ", t.t, " beginnt"];
  if (t.k === "ende") return ["Wort, das auf ", "\u2011" + t.t, " endet"];
  if (t.k === "mit") return ["Wort mit ", t.t, ""];
  return ["", t.t, ""];
}
function fanusFortschritt(liste, feld, anfang, erste, halb){
  const n = liste.filter(p => p[feld]).length;
  return !n ? anfang : n * 2 >= liste.length ? halb : erste;
}
function fanusReaktion(v, auswahl, freigabe = 9){
  if (auswahl) return fanusSpiel[auswahl];
  const {game, phase, mine, you, prog = [], cur} = v;
  if (!game || phase === "end") return null;
  const ich = you && prog.find(p => p.id === you.id);
  const punkte = you && v.roundPts?.[you.id];
  switch (game){
    case "sch": {
      const tipp = you && v.guesses.find(p => p.id === you.id);
      if (phase === "reveal"){
        if (tipp) return tipp.pts ? "lob" : "traurig";
        return v.closest?.length ? "lob" : "staunen";
      }
      if (tipp?.submitted) return "lob";
      return fanusFortschritt(v.guesses,"submitted","frage","lupe","sterne");
    }
    case "leo": {
      if (phase === "board") return "sterne";
      const team = you && cur?.ans?.find(a => a.team === you.team);
      if (phase === "result"){
        const richtig = team?.done ? team.ok : cur.ans ? cur.ans.some(a => a.ok) : cur.ok;
        return richtig ? "lob" : "traurig";
      }
      if (phase === "buzz") return cur.wrongs.length ? "staunen" : "start";
      if (phase === "answer") return cur.checking ? "lupe" : "frage";
      if (phase === "all" && cur.stage === "steal" && !team?.done) return "staunen";
      if (phase === "all") return team?.done ? "lob" : cur.ans.some(a => a.done) ? "sterne" : "lupe";
      break;
    }
    case "act":
      if (phase === "who") return "winken";
      if (phase === "choose") return "frage";
      if (phase === "ready") return "psst";
      if (phase === "run"){
        if (v.wn && v.guessed === v.wn) return "lob";
        if (v.wn) return "start";
        return {draw:"lupe", mime:"lachen", say:"sterne"}[v.mode];
      }
      if (phase === "result") return v.guessed ? "sieg" : "traurig";
      break;
    case "slf": {
      if (phase === "review"){
        if (you) return punkte ? "lob" : "traurig";
        return v.stopBy ? "staunen" : "lupe";
      }
      if (mine?.some(e => e?.st === "bad")) return "frage";
      const fortschritt = ich ? ich.ok : Math.max(0,...prog.map(p => p.ok));
      if (fortschritt >= v.cats.length - 1) return "sterne";
      if (fortschritt) return "lob";
      return (ich ? ich.filled : prog.some(p => p.filled)) ? "lupe" : "start";
    }
    case "bluff":
      if (phase === "write") return ich?.wrote ? "lob" : fanusFortschritt(prog,"wrote","psst","frage","sterne");
      if (phase === "vote") return ich?.voted ? "psst" : fanusFortschritt(prog,"voted","lupe","staunen","nervoes");
      if (phase === "reveal") return punkte ? "lob" : "lachen";
      break;
    case "who":
      if (mine?.solved) return "lob";
      if (mine?.locked) return "traurig";
      if (phase === "reveal") return you ? "traurig" : prog.some(p => p.solved) ? "sieg" : "staunen";
      if (!you && prog.some(p => p.solved)) return "lob";
      return ["frage","lupe","staunen","lupe","nervoes"][v.hint] || "frage";
    case "wb":
      if (phase === "boom") return you ? (v.boom?.team === you.team ? "traurig" : "lachen") : "staunen";
      if (phase === "ready") return v.isHolder ? "start" : "psst";
      if (v.prev?.obj) return "staunen";
      return v.isHolder ? "nervoes" : v.passes > 6 ? "lachen" : "lupe";
    case "stn":
      if (mine?.solved) return "lob";
      if (phase === "write") return mine?.wrote ? "lob" : fanusFortschritt(prog,"wrote","psst","frage","sterne");
      if (phase === "reveal") return you ? "traurig" : prog.some(p => p.solved) ? "sieg" : "staunen";
      if (v.lastGuess?.fresh) return v.lastGuess.ok ? "lob" : "traurig";
      return you?.id === v.turn ? "frage" : "lupe";
    case "spy":
      if (phase === "talk") return prog.some(p => p.ready) ? "staunen" : "lupe";
      if (phase === "vote") return fanusFortschritt(prog,"voted","frage","psst","nervoes");
      if (phase === "last") return "nervoes";
      if (phase === "reveal"){
        if (you) return punkte ? "lob" : "traurig";
        return {caught:"lob", escaped:"lachen", guessOk:"sterne", guessBad:"staunen", lastOk:"sieg"}[v.outcome];
      }
      break;
    case "mafia":
      // Vor der Ansage weder Ausgang noch geheime Rollen andeuten.
      if (phase === "roles") return "psst";
      if (phase === "night") return "schlaf";
      if (phase === "day") return prog.some(p => p.ready) ? "frage" : "lupe";
      if (phase === "vote") return prog.some(p => p.voted) ? "nervoes" : "psst";
      if (v.hold || freigabe < 1) return "psst";
      if (phase === "morning") return v.news?.victim ? "traurig" : v.news?.saved ? "lob" : "staunen";
      if (phase === "verdict") return v.verdict?.out ? "staunen" : "frage";
      if (phase === "over") return freigabe < 3 ? "nervoes" : v.winner === "jester" ? "lachen" : "sieg";
      break;
  }
  return fanusSpiel[game];
}
// Nur echte Spieluhren, keine automatischen Weiterleitungen nach einem Ergebnis.
function fanusZeit(pose, sekunden){
  if (["lob","traurig","sieg","schlaf","nervoes"].includes(pose)) return pose;
  if (sekunden <= 5) return "nervoes";
  return sekunden <= 10 ? "staunen" : pose;
}
function fanusFigur(pose, uhr){
  const figur = el("span","fanus-figur");
  if (uhr?.dataset.end){
    figur.dataset.end = uhr.dataset.end;
    figur.dataset.grundpose = pose;
    pose = fanusZeit(pose, secsLeft(+uhr.dataset.end));
  }
  figur.dataset.pose = pose;
  figur.setAttribute("aria-hidden","true");
  return figur;
}

// Bilder schon in der Lobby holen, nacheinander und erst nach dem Seitenaufbau. Die Verweise bleiben, damit der Browser sie behält.
// SVG-Vorlagen hängen zusätzlich unsichtbar in der Seite, sonst fehlt ein neu gezeichnetes Symbol kurz.
const vorrat = [];
function vorladen(bilder){
  const los = async () => {
    const ns = "http://www.w3.org/2000/svg", halter = document.createElementNS(ns, "svg");
    halter.setAttribute("aria-hidden", "true");
    halter.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    for (const u of bilder.filter(u => u.includes("#"))){
      const use = document.createElementNS(ns, "use"); use.setAttribute("href", u); halter.append(use);
    }
    document.body.append(halter);
    for (const u of bilder.filter(u => !u.includes("#"))){
      const i = new Image(); i.src = u; vorrat.push(i);
      await i.decode().catch(() => {});
    }
  };
  if (document.readyState === "complete") los(); else addEventListener("load", los, { once:true });
}

// Handy: Die Mitte darf scrollen, Kopf und Hauptaktion bleiben sichtbar.
function handySymbol(id){
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"), use = document.createElementNS(ns, "use");
  svg.setAttribute("class", "handy-symbol");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", "/img/handy.svg#" + id);
  svg.append(use);
  return svg;
}
// Mafia (Visuell 20): Stadt, Mond und Sonne aus einer Datei, für TV und Handy. sicht = Ausschnitt der Stadt.
function mafBild(id, klasse, sicht){
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), use = document.createElementNS(ns, "use"), [w, h] = id === "stadt" ? [1920, 410] : [270, 270];
  svg.setAttribute("class", klasse);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", sicht || "0 0 " + w + " " + h);
  use.setAttribute("href", "/img/mafia.svg#" + id);
  use.setAttribute("width", w);
  use.setAttribute("height", h);
  svg.append(use);
  return svg;
}
function handyKopf(spiel, ich, online){
  const kopf = el("header", "handy-kopf"), titel = el("h1", "spiel"), person = el("div", "ich");
  titel.append(handySymbol(spiel.id), spiel.name);
  kopf.append(titel);
  if (ich){
    person.append(el("span", "name", ich.name), spielerAvatar(ich));
    kopf.append(el("span", "conn", online ? "" : "offline"), dranKnopf(), person);
  }
  return kopf;
}
function handyRahmen(c, spiel, ich, online = true){
  c.className = "handy";
  c.style.setProperty("--spiel", "var(--" + spiel.id + ")");
  const mitte = el("div", "handy-mitte"), fuss = el("footer", "handy-fuss");
  fuss.setAttribute("aria-live", "polite");
  c.append(handyKopf(spiel, ich, online), mitte, fuss);
  return { mitte, fuss };
}
// Sternenpodest. Die Teilnehmer kommen nur aus der öffentlichen Teamliste.
const siegKrone=`<svg aria-hidden="true" class="siegKrone" viewBox="0 0 110 72" fill="var(--gold)" stroke="var(--ink)" stroke-width="5" stroke-linejoin="round"><path d="M17 61 7 20l28 15L55 7l20 28 28-15-10 41Z"/><rect x="17" y="54" width="76" height="13" rx="6"/><circle cx="8" cy="19" r="6"/><circle cx="55" cy="8" r="6"/><circle cx="102" cy="19" r="6"/><path stroke="none" fill="var(--paper)" d="m55 23 8 12-8 12-8-12Z"/></svg>`;
const siegZweig=`<path d="M104 162Q24 133 31 52" stroke="currentColor" stroke-width="3" fill="none"/>
 <path d="M31 70Q12 48 36 23Q44 41 31 70M35 92Q8 86 5 54Q26 57 35 92M46 118Q14 120 3 92Q27 90 46 118M65 141Q31 153 15 128Q45 120 65 141M99 160Q69 179 41 158Q67 144 99 160M36 97Q36 68 56 54Q62 80 36 97M49 123Q41 103 64 84Q66 104 49 123M69 142Q56 123 75 107Q81 126 69 142"/>
 <path fill="var(--paper)" d="M4 20Q16 19 16 6Q18 19 28 20Q18 22 16 34Q14 22 4 20M55 38Q62 37 63 29Q64 37 71 38Q64 39 63 47Q62 39 55 38"/>`;
const siegKranz='<svg aria-hidden="true" class="siegKranz" viewBox="0 0 300 180" fill="currentColor">'+siegZweig+'<g transform="translate(300 0) scale(-1 1)">'+siegZweig+'</g></svg>';
const endPunkte = n => n + (n === 1 ? " Punkt" : " Punkte");
function endFiguren(x){
  const leute = V.teams[x.team]?.members || [];
  return isSolo(V) ? leute.filter(m => m.id === x.id) : leute;
}
function endPortrait(figuren, sieg, team = false){
  const bild = el("div", "end-bild");
  if (sieg) bild.innerHTML = (team ? "" : siegKranz) + siegKrone;
  bild.append(...figuren);
  return bild;
}

function handyAufgabe(text){ return el("p", "aufgabe", text); }
function handyWert(zahl, einheit, tag = "div"){
  const wert = el(tag, "wert"), text = String(zahl).replace("-", "−");
  wert.append(el("span", "zahl", text));
  if (einheit) wert.append(el("small", null, einheit));
  // Lange Einheiten wie „Mio. Lichtjahre“ brauchen Platz neben der Zahl.
  wert.style.setProperty("--ziffern", 96 / (text.length + 1 + (einheit || "").length * .45) + "cqw");
  return wert;
}
function handyTaste(text, aktion, klasse = "haupttaste"){
  const b = el("button", klasse, text);
  b.type = "button";
  if (klasse === "haupttaste") b.append(handySymbol("pfeil"));
  b.onclick = e => {
    const taste = e.currentTarget;
    if (taste.disabled) return;
    if (klasse === "haupttaste") taste.disabled = true;
    dranVibe(10);
    aktion();
  };
  return b;
}
// Wortbombe (Visuell 19): dieselbe Bombe auf TV und Handy, Farben aus style.css. live = Zündschnur brennt, aus = geplatzt.
function wbBombe(live, aus){
  const d = el("div", "wb-bombe" + (live ? " live" : "") + (aus ? " aus" : ""));
  d.setAttribute("aria-hidden", "true");
  d.innerHTML = '<svg viewBox="0 0 120 120"><path class="wb-lunte" d="M70 32Q80 12 98 16"/>' +
    '<g class="wb-funke"><circle cx="98" cy="16" r="7"/><path d="M98 2V7M98 25V30M84 16H89M107 16H112M88 6l3 3M105 23l3 3M108 6l-3 3M91 23l-3 3"/></g>' +
    '<rect class="wb-kappe" x="56" y="26" width="22" height="14" rx="4" transform="rotate(35 67 33)"/>' +
    '<circle class="wb-kugel" cx="54" cy="70" r="40"/><circle class="wb-ring" cx="54" cy="70" r="31"/>' +
    '<path class="wb-glanz" d="M31 66a24 24 0 0 1 14-21"/><path class="wb-blitz" d="M60 47 43 74h11l-5 21 18-29H56z"/></svg>';
  return d;
}
function handyBestaetigt(weiter, titel = "Abgegeben", zeichen = "haken"){
  const info = el("div", "bestaetigt"), meldung = el("div", "meldung");
  meldung.append(handySymbol(zeichen), titel);
  info.append(meldung, el("p", null, weiter));
  return info;
}

// Vor dem DOM-Abgleich vergleichen, erst nach fitStage bzw. dem Handy-Aufbau messen.
let lichtStand, lichtBlende;
function rundenwechsel(v, tv){
  const { game, phase, round } = v;
  const vorher = lichtStand;
  const nichts = () => {};
  if (vorher && vorher.game === game && vorher.phase === phase && vorher.round === round) return nichts;
  lichtStand = { game, phase, round };
  if (lichtBlende){ lichtBlende(); return nichts; }
  if (phase === "end" || document.documentElement.dataset.aufl) return nichts;   // Podest und Auflösung haben ihr eigenes Licht
  if (!vorher || !game || phase === "einstieg" || phase === "probeEnde" || (!tv && !v.you) || matchMedia("(prefers-reduced-motion: reduce)").matches) return nichts;

  // Nur öffentliche Ansichten ausblenden. Keine Eingaben, Rollen oder verdeckten Karten kopieren.
  let alt;
  if (vorher.game === game && !["spy","mafia"].includes(game)){
    const quelle = tv ? $("stage") : game === "sch" && vorher.phase === "reveal" && document.querySelector("#card.warteseite");
    if (quelle && !quelle.querySelector("input,textarea,canvas")){
      alt = quelle.cloneNode(true);
      alt.removeAttribute("id");
      alt.querySelectorAll("[id], [onclick]").forEach(e => { e.removeAttribute("id"); e.removeAttribute("onclick"); });
      alt.querySelectorAll(".handy-kopf,.handy-fuss").forEach(e => e.remove());
      alt.inert = true;
    }
  }
  return () => {
    const ziel = tv ? $("stage") : document.querySelector("#card .handy-mitte") || $("card");
    const rect = ziel.getBoundingClientRect();
    const oben = Math.max(0, rect.top), unten = Math.min(innerHeight, rect.bottom);
    if (unten <= oben) return;
    const rahmen = el("div", "rundenlicht" + (tv ? "" : " mobil"));
    rahmen.setAttribute("aria-hidden", "true");
    Object.assign(rahmen.style, { top:oben+"px", height:(unten-oben)+"px", left:rect.left+"px", width:rect.width+"px" });
    if (alt) rahmen.append(alt);
    const id = ({ bluff:"blf", mafia:"maf" })[game] || game;
    const name = { sch:"Schätz-Duell", leo:"Leopardy", act:MODE_N[v.mode] || "Erklären / Pantomime / Zeichnen",
      slf:"Stadt-Land-Fluss", blf:"Bluff", who:"Wer bin ich?", spy:"Spion", stn:"Stirnraten", wb:"Wortbombe", maf:"Mafia" };
    rahmen.style.setProperty("--spiel", "var(--" + id + ")");
    const motiv = el("div","licht-motiv"), titel = el("div","licht-spiel");
    titel.append(handySymbol(id), name[id]);
    const text = Number.isInteger(round) ? (game === "mafia" ? "Partie " : "Runde ") + (round + (game === "wb" ? 0 : 1))
      : ({ board:"Spielbrett", all:"Frage", result:"Auflösung", reveal:"Auflösung", write:"Personen ausdenken", play:"Los geht’s!",
           who:"Wer ist dran?", choose:"Auswahl", ready:"Bereit?", run:"Los!" })[phase] || "Weiter geht’s";
    const zier = el("div","licht-zier");
    zier.innerHTML = '<svg viewBox="0 0 32 32"><path d="M16 0Q18 14 32 16Q18 18 16 32Q14 18 0 16Q14 14 16 0"/></svg>';
    motiv.append(titel, text, zier);
    rahmen.append(motiv);
    const ende = () => {
      if (lichtBlende !== ende) return;
      rahmen.remove();
      document.body.classList.remove("licht-an");
      lichtBlende = null;
    };
    lichtBlende = ende;
    document.body.classList.add("licht-an");
    document.body.append(rahmen);
    const animation = motiv.getAnimations()[0];
    if (animation) animation.finished.then(ende, ende);
    else ende();
  };
}

// Auflösungs-Moment (Visuell 8, Klang 15): kurze Stille, dann Enthüllung, dann springen die Punkte.
// TV und Handy halten den neuen Stand ab Eingang gleich lang zurück, ohne Vorlauf vom Server. Bis dahin sehen alle Handys dasselbe (Spion).
// Die Phase steht in <html data-aufl="spannung|enthuellung|punkte">, das Aussehen regelt style.css. Spiele 11–19 nutzen nur das.
const AUFL = { sch:"reveal", leo:"result", act:"result", bluff:"reveal", who:"reveal", spy:"reveal", stn:"reveal", slf:"review", wb:"boom" };
const AUFL_STILLE = 450, AUFL_PUNKTE = 1500, AUFL_AUS = 3200;   // ms: Stille ab Eingang; Punkte und Ende ab Enthüllung (TV zählt in klang.js mit)
const istAufl = (a, b) => !!a && !!b && !!b.game && a.game === b.game && a.phase !== b.phase && a.phase !== "end" &&
  (b.phase === AUFL[b.game] || (b.game === "spy" && b.phase === "last"));
let auflWarte = null, auflNeu = null, auflUhr = [];
function auflPhase(p){
  if (typeof document === "undefined") return;
  const h = document.documentElement; if (p) h.dataset.aufl = p; else delete h.dataset.aufl;
}
// vorher: läuft beim Beginn der Stille (TV: Musik runter). Folgestände während der Stille ersetzen nur den wartenden Stand.
function auflEmpfang(alt, v, zeigen, vorher){
  auflNeu = v; if (auflWarte) return;
  if (!istAufl(alt, v)){
    if (alt && v && (alt.game !== v.game || alt.phase !== v.phase) && auflUhr.length){ auflUhr.forEach(clearTimeout); auflUhr = []; auflPhase(null); }
    return zeigen(v);
  }
  auflUhr.forEach(clearTimeout); auflUhr = [];
  auflPhase("spannung"); if (vorher) vorher();
  auflWarte = setTimeout(() => {
    auflWarte = null; const n = auflNeu;
    if (n.game !== v.game || n.phase !== v.phase){ auflPhase(null); return zeigen(n); }   // Host war schneller: einfach weiter
    auflPhase("enthuellung"); zeigen(n);
    auflUhr = [setTimeout(() => auflPhase("punkte"), AUFL_PUNKTE), setTimeout(() => { auflUhr = []; auflPhase(null); }, AUFL_AUS)];
  }, AUFL_STILLE);
}
// Mafia: Den Moment gibt der Erzähler vor (Freigabe am TV, hold am Handy), nie die feste Stille von auflEmpfang.
// stufe 0 = verdeckt, 1 = Nachricht genannt, 2 = Sieger genannt. Nur ein Sprung nach oben im selben Abschnitt bewegt etwas.
let mafAuflStand = null;
function mafAufl(v, stufe){
  const offen = v.game === "mafia" && (["morning", "verdict", "over"].includes(v.phase) || v.step === "shot");
  const key = offen ? [v.code, v.round, v.night, v.phase, v.step].join("|") : "", alt = mafAuflStand;
  mafAuflStand = { key, stufe };
  if (!alt || alt.key !== key){
    if (alt && alt.key && auflUhr.length){ auflUhr.forEach(clearTimeout); auflUhr = []; auflPhase(null); }
    return;
  }
  if (!key || stufe <= alt.stufe) return;
  auflUhr.forEach(clearTimeout);
  auflPhase("enthuellung");
  auflUhr = [setTimeout(() => auflPhase("punkte"), AUFL_PUNKTE), setTimeout(() => { auflUhr = []; auflPhase(null); }, AUFL_AUS)];
}
