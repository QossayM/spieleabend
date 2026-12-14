// 30 Spielfiguren, selbst gezeichnet (SVG 100×100). Host und Handy nutzen dieselbe Liste, der Server merkt sich nur die Nummer.
const AVATARS = (() => {
  const INK = "#1a0820", S = ["#f6d2b8", "#e8b48e", "#c68a5e", "#8d5a3b", "#5c3a26"];
  const eyes = { dot:'<circle cx="41" cy="55" r="3.3"/><circle cx="59" cy="55" r="3.3"/>',
                 happy:'<path d="M37 56 Q41 51 45 56 M55 56 Q59 51 63 56" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>',
                 sleepy:'<path d="M37 55 H45 M55 55 H63" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/>',
                 wink:'<circle cx="41" cy="55" r="3.3"/><path d="M55 56 Q59 52 63 56" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' };
  const mouth = { smile:'<path d="M43 66 Q50 72 57 66" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>',
                  grin:'<path d="M41 65 Q50 76 59 65 Z" fill="' + INK + '"/><path d="M43 66 H57" stroke="#fff" stroke-width="2.4"/>',
                  smirk:'<path d="M44 68 Q52 70 58 65" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>',
                  o:'<ellipse cx="50" cy="68" rx="3.4" ry="4.2" fill="' + INK + '"/>',
                  flat:'<path d="M44 68 H56" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' };
  // Grundfigur: Hintergrund, Oberteil, (Haare hinten), Kopf, Gesicht, (Hut/Brille/… vorne)
  const fig = ({ bg, skin = S[1], shirt = "#6e3176", back = "", e = "dot", m = "smile", front = "", ears = true, head }) =>
    `<rect width="100" height="100" fill="${bg}"/><path d="M8 100 Q10 82 50 81 Q90 82 92 100Z" fill="${shirt}"/>` +
    `<rect x="43" y="72" width="14" height="12" fill="${skin}"/>${back}` +
    (ears ? `<circle cx="25" cy="58" r="5" fill="${skin}"/><circle cx="75" cy="58" r="5" fill="${skin}"/>` : "") +
    (head || `<ellipse cx="50" cy="56" rx="25" ry="27" fill="${skin}"/>`) +
    `<g fill="${INK}">${eyes[e] || e}</g>${mouth[m] || m}${front}`;
  const glasses = (c = INK, round) => round
    ? `<g fill="none" stroke="${c}" stroke-width="2.4"><circle cx="41" cy="55" r="7"/><circle cx="59" cy="55" r="7"/><path d="M48 55 H52"/></g>`
    : `<g fill="none" stroke="${c}" stroke-width="3"><rect x="32" y="49" width="15" height="11" rx="3"/><rect x="53" y="49" width="15" height="11" rx="3"/><path d="M47 54 H53"/></g>`;
  const L = [
    ["Boss", fig({ bg:"#ffc53d", skin:S[1], shirt:INK, m:"smirk",
      front:`<path d="M40 82 L50 94 L60 82" fill="#fbf3fb"/><path d="M30 50 H70 V58 Q70 62 66 62 H54 Q51 62 50 57 Q49 62 46 62 H34 Q30 62 30 58Z" fill="${INK}"/>` +
            `<path d="M14 38 Q50 30 86 38 L80 42 H20Z" fill="${INK}"/><path d="M27 38 Q28 16 50 16 Q72 16 73 38Z" fill="${INK}"/><rect x="27" y="31" width="46" height="5" fill="#ffc53d"/>` })],
    ["Oma", fig({ bg:"#ff8fd6", skin:S[0], shirt:"#c35d9b", e:"happy",
      back:`<circle cx="50" cy="22" r="11" fill="#d9d4dc"/>`,
      front:`<path d="M25 52 Q24 28 50 28 Q76 28 75 52 Q68 38 50 37 Q32 38 25 52Z" fill="#d9d4dc"/>${glasses("#6e3176", true)}<circle cx="35" cy="65" r="4" fill="#ff8fd6" opacity=".5"/><circle cx="65" cy="65" r="4" fill="#ff8fd6" opacity=".5"/>` })],
    ["DJ", fig({ bg:"#6fd3ff", skin:S[3], shirt:"#5e2266", m:"grin",
      front:`<path d="M27 46 Q27 26 50 26 Q73 26 73 46" fill="${INK}"/><path d="M22 56 Q20 22 50 22 Q80 22 78 56" fill="none" stroke="#2a0f2e" stroke-width="5"/>` +
            `<rect x="16" y="50" width="12" height="18" rx="5" fill="#ff6f59"/><rect x="72" y="50" width="12" height="18" rx="5" fill="#ff6f59"/>` })],
    ["Gamerin", fig({ bg:"#c6f04a", skin:S[0], shirt:"#43e5a6", e:"sleepy", m:"smirk",
      back:`<path d="M18 80 Q14 24 50 22 Q86 24 82 80Z" fill="#2fbf87"/>`,
      front:`<path d="M27 50 Q28 32 50 31 Q72 32 73 50 Q62 40 50 40 Q38 40 27 50Z" fill="#7a3e1d"/><path d="M27 62 Q30 74 40 72" fill="none" stroke="${INK}" stroke-width="2.4"/><circle cx="41" cy="72" r="2.6" fill="${INK}"/>` })],
    ["Koch", fig({ bg:"#fbf3fb", skin:S[1], shirt:"#fbf3fb", m:"grin",
      front:`<path d="M38 66 Q44 61 50 64 Q56 61 62 66 Q56 64 50 67 Q44 64 38 66Z" fill="#5c3a26"/>` +
            `<rect x="30" y="26" width="40" height="12" fill="#ffffff" stroke="#e5d9e8" stroke-width="2"/><circle cx="34" cy="20" r="10" fill="#fff"/><circle cx="50" cy="14" r="12" fill="#fff"/><circle cx="66" cy="20" r="10" fill="#fff"/>` +
            `<path d="M44 84 V100 M56 84 V100" stroke="#dcbfe0" stroke-width="3"/>` })],
    ["Astronautin", fig({ bg:"#3a1d8a", skin:S[2], shirt:"#e8e2ec", m:"o",
      back:`<circle cx="50" cy="54" r="36" fill="#e8e2ec"/>`,
      front:`<path d="M25 48 Q26 30 50 30 Q74 30 75 48 Q64 38 50 39 Q36 38 25 48Z" fill="${INK}"/><circle cx="50" cy="54" r="36" fill="#6fd3ff" opacity=".18"/><circle cx="50" cy="54" r="36" fill="none" stroke="#c9bed0" stroke-width="5"/><path d="M28 34 Q36 26 46 24" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="20" cy="15" r="1.6" fill="#fff"/><circle cx="84" cy="22" r="1.2" fill="#fff"/><circle cx="88" cy="70" r="1.4" fill="#fff"/>` })],
    ["Detektiv", fig({ bg:"#b9f2e8", skin:S[1], shirt:"#9a6a3a", e:"wink", m:"smirk",
      front:`<path d="M8 100 L26 80 L40 92 Z M92 100 L74 80 L60 92Z" fill="#7a5028"/><path d="M12 40 Q50 32 88 40 L82 44 H18Z" fill="#7a5028"/><path d="M26 40 Q27 18 50 18 Q73 18 74 40Z" fill="#7a5028"/><rect x="26" y="33" width="48" height="5" fill="${INK}"/>` })],
    ["Rockerin", fig({ bg:"#ff5a5f", skin:S[0], shirt:INK, m:"smirk",
      front:`<path d="M40 34 L44 8 L48 30 L52 4 L56 30 L60 10 L62 36 Q50 30 40 34Z" fill="#b14dff"/><path d="M26 50 Q28 34 42 33 L58 33 Q72 34 74 50 Q64 40 50 40 Q36 40 26 50Z" fill="#7d2fbf"/><circle cx="75" cy="66" r="3" fill="none" stroke="#ffc53d" stroke-width="2"/><path d="M30 86 L40 100 M70 86 L60 100" stroke="#6e3176" stroke-width="3"/>` })],
    ["Professor", fig({ bg:"#6fd3ff", skin:S[0], shirt:"#4f1f56", m:"flat",
      front:`<path d="M24 50 Q22 36 32 34 Q28 44 30 52Z M76 50 Q78 36 68 34 Q72 44 70 52Z" fill="#e8e2ec"/><path d="M34 64 Q36 82 50 84 Q64 82 66 64 Q58 70 50 69 Q42 70 34 64Z" fill="#e8e2ec"/>${glasses(INK, true)}<path d="M42 88 L50 92 L58 88 L58 96 L50 92 L42 96Z" fill="#ff5a5f"/>` })],
    ["Pirat", fig({ bg:"#43e5a6", skin:S[2], shirt:"#fbf3fb", m:"grin",
      front:`<path d="M24 46 Q26 24 50 24 Q74 24 76 46 Z" fill="#ff5a5f"/><circle cx="34" cy="38" r="2" fill="#fff"/><circle cx="50" cy="32" r="2" fill="#fff"/><circle cx="64" cy="38" r="2" fill="#fff"/><path d="M76 40 L88 46 L82 52Z" fill="#ff5a5f"/>` +
            `<path d="M26 44 L72 62" stroke="${INK}" stroke-width="2"/><ellipse cx="59" cy="56" rx="7" ry="6" fill="${INK}"/><circle cx="25" cy="66" r="3" fill="none" stroke="#ffc53d" stroke-width="2.2"/><path d="M8 100 L20 84 H80 L92 100" fill="none" stroke="#ff5a5f" stroke-width="5"/>` })],
    ["Königin", fig({ bg:"#b14dff", skin:S[3], shirt:"#ffc53d", e:"happy",
      back:`<path d="M20 86 Q14 40 50 32 Q86 40 80 86Z" fill="${INK}"/>`,
      front:`<path d="M26 50 Q28 34 50 33 Q72 34 74 50 Q60 42 50 42 Q40 42 26 50Z" fill="${INK}"/><path d="M30 34 L32 14 L41 24 L50 10 L59 24 L68 14 L70 34Z" fill="#ffc53d"/><circle cx="50" cy="26" r="3" fill="#ff5a5f"/><circle cx="36" cy="28" r="2" fill="#43e5a6"/><circle cx="64" cy="28" r="2" fill="#43e5a6"/>` })],
    ["Cowboy", fig({ bg:"#ffa94d", skin:S[1], shirt:"#6fd3ff", m:"grin",
      front:`<path d="M6 40 Q10 46 22 42 Q50 36 78 42 Q90 46 94 40 Q88 48 76 48 H24 Q12 48 6 40Z" fill="#7a4a24"/><path d="M26 42 Q24 16 38 18 Q50 24 62 18 Q76 16 74 42Z" fill="#9a6232"/><rect x="26" y="36" width="48" height="4" fill="#5c3a26"/><path d="M30 82 L50 96 L70 82 L60 80 L50 88 L40 80Z" fill="#ff5a5f"/>` })],
    ["Sportlerin", fig({ bg:"#43e5a6", skin:S[2], shirt:"#ff5a5f", m:"grin",
      back:`<path d="M70 34 Q92 40 86 70 Q80 54 70 50Z" fill="#3b2216"/>`,
      front:`<path d="M26 50 Q27 30 50 30 Q73 30 74 50 Q64 38 50 38 Q36 38 26 50Z" fill="#3b2216"/><rect x="25" y="40" width="50" height="7" rx="3" fill="#fbf3fb"/><text x="50" y="98" text-anchor="middle" font-family="Arial Black,sans-serif" font-size="13" fill="#fbf3fb">7</text>` })],
    ["Rapper", fig({ bg:"#b14dff", skin:S[4], shirt:"#ffc53d", m:"grin",
      front:`<path d="M24 46 Q24 24 50 24 Q76 24 76 46Z" fill="#ff6f59"/><path d="M76 42 Q92 42 94 48 L74 48Z" fill="#ff6f59"/><rect x="24" y="42" width="52" height="5" fill="#c94e3d"/><path d="M34 84 Q50 100 66 84" fill="none" stroke="#fff3b0" stroke-width="3.5" stroke-dasharray="3 2"/><circle cx="50" cy="93" r="4" fill="#fff3b0"/>` })],
    ["Künstlerin", fig({ bg:"#fbf3fb", skin:S[0], shirt:"#6fd3ff", e:"happy",
      back:`<path d="M22 74 Q16 40 50 32 Q84 40 78 74 H70 V50 H30 V74Z" fill="#ff8a3d"/>`,
      front:`<path d="M24 46 Q30 22 54 24 Q78 26 76 42 Q60 34 40 40Z" fill="#ff5a5f"/><circle cx="54" cy="22" r="3" fill="#ff5a5f"/><circle cx="36" cy="68" r="3.5" fill="#43e5a6"/><circle cx="66" cy="44" r="2.6" fill="#ffc53d"/>` })],
    ["Bauarbeiter", fig({ bg:"#ff8a3d", skin:S[2], shirt:"#ffa94d", m:"smile",
      front:`<path d="M22 46 Q22 18 50 18 Q78 18 78 46Z" fill="#ffc53d"/><rect x="18" y="42" width="64" height="7" rx="3" fill="#e8a91f"/><rect x="46" y="18" width="8" height="26" fill="#e8a91f"/><path d="M26 88 H74 M30 96 H70" stroke="#e8e2ec" stroke-width="4"/>` })],
    ["Ninja", fig({ bg:"#ff5a5f", skin:S[1], shirt:INK, ears:false,
      head:`<ellipse cx="50" cy="56" rx="27" ry="29" fill="${INK}"/><rect x="31" y="48" width="38" height="15" rx="7" fill="${S[1]}"/>`,
      m:"", front:`<rect x="23" y="40" width="54" height="6" fill="#ff5a5f"/><path d="M76 42 Q90 40 94 30 M76 44 Q92 48 96 42" stroke="#ff5a5f" stroke-width="4" fill="none" stroke-linecap="round"/>` })],
    ["Zauberer", fig({ bg:"#5e2266", skin:S[0], shirt:"#7d2fbf", e:"happy", m:"",
      front:`<path d="M30 64 Q28 96 50 98 Q72 96 70 64 Q60 70 50 69 Q40 70 30 64Z" fill="#fbf3fb"/><path d="M40 66 Q50 62 60 66" stroke="#dcbfe0" stroke-width="2.4" fill="none"/>` +
            `<path d="M18 40 Q50 34 82 40 L74 44 H26Z" fill="#3a1d8a"/><path d="M28 40 L50 0 L72 40Z" fill="#3a1d8a"/><path d="M45 20 l2 4 l4 1 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -1z" fill="#ffc53d"/><circle cx="58" cy="32" r="2" fill="#ffc53d"/>` })],
    ["Hipster", fig({ bg:"#c6f04a", skin:S[1], shirt:"#4f8a5f", m:"",
      back:`<circle cx="50" cy="20" r="9" fill="#6b3b1f"/>`,
      front:`<path d="M25 50 Q24 28 50 28 Q76 28 75 50 Q66 36 50 36 Q34 36 25 50Z" fill="#6b3b1f"/><path d="M26 58 Q26 90 50 92 Q74 90 74 58 Q66 72 50 70 Q34 72 26 58Z" fill="#6b3b1f"/><path d="M44 74 Q50 78 56 74" stroke="#f6d2b8" stroke-width="2.4" fill="none"/>${glasses(INK)}` })],
    ["Surferin", fig({ bg:"#6fd3ff", skin:S[2], shirt:"#43e5a6", e:"happy", m:"grin",
      back:`<path d="M18 92 Q10 40 50 28 Q90 40 82 92 Q76 70 74 50 H26 Q24 70 18 92Z" fill="#ffd36b"/>`,
      front:`<path d="M25 52 Q26 28 50 28 Q74 28 75 52 Q70 38 56 36 Q44 44 25 52Z" fill="#ffd36b"/><g transform="translate(70 36)"><circle r="5" fill="#ff8fd6" cx="0" cy="-6"/><circle r="5" fill="#ff8fd6" cx="6" cy="0"/><circle r="5" fill="#ff8fd6" cx="0" cy="6"/><circle r="5" fill="#ff8fd6" cx="-6" cy="0"/><circle r="3.5" fill="#ffc53d"/></g>` })],
    ["Opa", fig({ bg:"#dcbfe0", skin:S[0], shirt:"#7a8a5f", m:"",
      front:`<path d="M34 66 Q42 58 50 64 Q58 58 66 66 Q62 72 50 68 Q38 72 34 66Z" fill="#f4f0f6"/><path d="M22 44 Q24 24 50 24 Q76 24 78 44 Z" fill="#6e6a78"/><path d="M22 44 Q50 38 86 46 L80 48 H22Z" fill="#57535f"/>${glasses(INK, true)}` })],
    ["Kopftuch", fig({ bg:"#ffc53d", skin:S[2], shirt:"#1f8a7a", e:"happy", m:"smile", ears:false,
      back:`<path d="M16 100 Q12 50 22 40 Q30 20 50 20 Q70 20 78 40 Q88 50 84 100Z" fill="#2fb3a0"/>`,
      head:`<ellipse cx="50" cy="57" rx="22" ry="25" fill="${S[2]}"/>`,
      front:`<path d="M28 50 Q30 32 50 32 Q70 32 72 50 Q70 38 50 37 Q30 38 28 50Z" fill="#2fb3a0"/><circle cx="36" cy="64" r="3.5" fill="#ff8fd6" opacity=".45"/><circle cx="64" cy="64" r="3.5" fill="#ff8fd6" opacity=".45"/>` })],
    ["Punk", fig({ bg:"#c6f04a", skin:S[0], shirt:"#2a0f2e", m:"smirk",
      front:`<path d="M24 48 L18 22 L32 34 L34 10 L44 30 L52 6 L58 30 L68 12 L68 34 L82 24 L76 48 Q64 38 50 38 Q36 38 24 48Z" fill="#ff8fd6"/><circle cx="56" cy="62" r="2.4" fill="none" stroke="#c9bed0" stroke-width="1.8"/><g fill="#c9bed0"><circle cx="30" cy="90" r="2.4"/><circle cx="40" cy="88" r="2.4"/><circle cx="60" cy="88" r="2.4"/><circle cx="70" cy="90" r="2.4"/></g>` })],
    ["Ärztin", fig({ bg:"#43e5a6", skin:S[3], shirt:"#fbf3fb", m:"smile",
      back:`<g fill="#2a1408"><circle cx="28" cy="40" r="10"/><circle cx="40" cy="30" r="11"/><circle cx="56" cy="28" r="11"/><circle cx="70" cy="36" r="10"/><circle cx="76" cy="50" r="8"/><circle cx="24" cy="52" r="8"/></g>`,
      front:`<circle cx="50" cy="38" r="7" fill="#e8e2ec" stroke="#9aa" stroke-width="2"/><circle cx="50" cy="38" r="3" fill="#6fd3ff"/><path d="M38 84 Q36 96 46 96 M62 84 Q66 96 56 96" stroke="#5e2266" stroke-width="3" fill="none"/><circle cx="51" cy="96" r="3" fill="#5e2266"/>` })],
    ["Feuerwehrfrau", fig({ bg:"#ffa94d", skin:S[1], shirt:"#3a2a1a", m:"grin",
      front:`<path d="M20 48 Q20 18 50 18 Q80 18 80 48Z" fill="#ff3b30"/><path d="M14 48 Q50 40 86 48 L84 54 Q50 46 16 54Z" fill="#d12a22"/><path d="M50 18 V40" stroke="#d12a22" stroke-width="5"/><path d="M50 28 l5 4 v6 h-10 v-6z" fill="#ffc53d"/><path d="M14 92 H86" stroke="#ffc53d" stroke-width="4"/>` })],
    ["Polizist", fig({ bg:"#6fd3ff", skin:S[4], shirt:"#22306b", m:"",
      front:`<path d="M36 66 Q43 60 50 64 Q57 60 64 66 Q57 68 50 67 Q43 68 36 66Z" fill="${INK}"/><path d="M24 40 Q22 24 50 22 Q78 24 76 40Z" fill="#22306b"/><path d="M22 40 H78 L74 48 H26Z" fill="${INK}"/><circle cx="50" cy="32" r="5" fill="#ffc53d"/><path d="M40 84 L50 92 L60 84" fill="none" stroke="#6fd3ff" stroke-width="3"/>` })],
    ["Clown", fig({ bg:"#fbf3fb", skin:"#fff4f0", shirt:"#ffc53d", e:"happy", m:"grin",
      back:`<g fill="#ff8a3d"><circle cx="20" cy="44" r="10"/><circle cx="16" cy="58" r="9"/><circle cx="80" cy="44" r="10"/><circle cx="84" cy="58" r="9"/></g>`,
      front:`<circle cx="50" cy="61" r="5.5" fill="#ff3b30"/><path d="M37 48 l4 -6 l4 6 M55 48 l4 -6 l4 6" stroke="#6fd3ff" stroke-width="2" fill="none"/><g fill="#ff5a5f"><circle cx="34" cy="92" r="4"/><circle cx="50" cy="94" r="4"/><circle cx="66" cy="92" r="4"/></g>` })],
    ["Vampir", fig({ bg:"#5e2266", skin:"#e6dff0", shirt:INK, m:`<path d="M42 66 Q50 70 58 66" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M44 67 L46 73 L48 68 M52 68 L54 73 L56 67" fill="#fff"/>`,
      e:'<circle cx="41" cy="55" r="3.3" fill="#ff3b30"/><circle cx="59" cy="55" r="3.3" fill="#ff3b30"/>',
      back:`<path d="M10 100 L18 70 L34 84 Z M90 100 L82 70 L66 84Z" fill="#b0122a"/>`,
      front:`<path d="M24 50 Q24 26 50 26 Q76 26 76 50 Q68 38 58 38 L50 48 L42 38 Q32 38 24 50Z" fill="${INK}"/>` })],
    ["Roboter", fig({ bg:"#43e5a6", skin:"#c9bed0", shirt:"#8a8094", ears:false,
      head:`<rect x="24" y="32" width="52" height="48" rx="8" fill="#c9bed0"/><rect x="18" y="48" width="7" height="16" rx="2" fill="#8a8094"/><rect x="75" y="48" width="7" height="16" rx="2" fill="#8a8094"/><path d="M50 32 V18" stroke="#8a8094" stroke-width="3"/><circle cx="50" cy="16" r="5" fill="#ff5a5f"/>`,
      e:'<rect x="34" y="47" width="12" height="10" rx="2" fill="#6fd3ff"/><rect x="54" y="47" width="12" height="10" rx="2" fill="#6fd3ff"/>',
      m:`<rect x="38" y="65" width="24" height="7" rx="2" fill="${INK}"/><path d="M44 65 V72 M50 65 V72 M56 65 V72" stroke="#c9bed0" stroke-width="1.6"/>` })],
    ["Alien", fig({ bg:"#ff8fd6", skin:"#8ee86b", shirt:"#6e3176", ears:false, m:"smile",
      head:`<path d="M50 24 Q80 24 78 54 Q76 80 50 84 Q24 80 22 54 Q20 24 50 24Z" fill="#8ee86b"/><path d="M38 28 L30 12 M62 28 L70 12" stroke="#8ee86b" stroke-width="3"/><circle cx="30" cy="11" r="4" fill="#ffc53d"/><circle cx="70" cy="11" r="4" fill="#ffc53d"/>`,
      e:'<ellipse cx="40" cy="54" rx="7" ry="9" transform="rotate(-20 40 54)"/><ellipse cx="60" cy="54" rx="7" ry="9" transform="rotate(20 60 54)"/><circle cx="42" cy="51" r="2" fill="#fff"/><circle cx="62" cy="51" r="2" fill="#fff"/>' })]
  ];
  return L.map(([name, svg], i) => ({ id:i, name, svg:`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name}">${svg}</svg>` }));
})();
// Rundes Bild einer Figur als Element (ohne Nummer: Platzhalter mit Fragezeichen)
function avatarEl(id, cls){
  const a = AVATARS[id], d = document.createElement("span"); d.className = "avatar" + (cls ? " " + cls : "");
  d.innerHTML = a ? a.svg : '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#4f1f56"/><text x="50" y="66" text-anchor="middle" font-size="46" font-weight="900" fill="#dcbfe0">?</text></svg>';
  return d;
}
// Figur eines Mitspielers (per id oder Name, aus V.teams) als kleines Bild; leer, wenn unbekannt.
// Gibt ein Array zurück, damit man es direkt in append(...avs(p), …) setzen kann.
function avs(x, cls){
  if (typeof V === "undefined" || !V || !V.teams || !x) return [];
  const k = typeof x === "string" ? { name:x } : x;
  for (const t of V.teams) for (const m of t.members) if (k.id ? m.id === k.id : m.name === k.name) return m.av == null ? [] : [avatarEl(m.av, cls || "mini")];
  return [];
}
function withAv(node, x, cls){ node.prepend(...avs(x, cls)); return node; }
