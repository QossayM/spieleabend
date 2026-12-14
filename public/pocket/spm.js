// SentencePiece (Unigram, ohne Normalisierung, mit Byte-Ersatz) – genug für das Pocket-TTS-Wörterbuch
function makeTokenizer(vocab){
  const map = new Map(); let maxLen = 1, minScore = Infinity; const bytes = new Array(256);
  vocab.forEach(([p, s, t], id) => {
    if (t === 1){ map.set(p, { id, s }); maxLen = Math.max(maxLen, [...p].length); minScore = Math.min(minScore, s); }
    else if (t === 6){ const m = /^<0x([0-9A-F]{2})>$/.exec(p); if (m) bytes[parseInt(m[1], 16)] = id; }
  });
  const unkScore = minScore - 10;
  return function encode(text){
    const chars = [..."▁" + text.replace(/ /g, "▁")], n = chars.length;
    const best = new Array(n + 1).fill(-Infinity), from = new Array(n + 1), tok = new Array(n + 1);
    best[0] = 0;
    for (let i = 0; i < n; i++){
      if (best[i] === -Infinity) continue;
      let piece = "", single = false;
      for (let l = 1; l <= maxLen && i + l <= n; l++){
        piece += chars[i + l - 1];
        const e = map.get(piece);
        if (e){ if (l === 1) single = true; const sc = best[i] + e.s; if (sc > best[i + l]){ best[i + l] = sc; from[i + l] = i; tok[i + l] = e.id; } }
      }
      if (!single){ const sc = best[i] + unkScore; if (sc > best[i + 1]){ best[i + 1] = sc; from[i + 1] = i; tok[i + 1] = -1; } }
    }
    const out = [];
    for (let j = n; j > 0; j = from[j]){
      if (tok[j] === -1){ const b = new TextEncoder().encode(chars[j - 1]); for (let k = b.length - 1; k >= 0; k--) out.push(bytes[b[k]]); }
      else out.push(tok[j]);
    }
    return out.reverse();
  };
}
if (typeof module !== "undefined") module.exports = { makeTokenizer };
