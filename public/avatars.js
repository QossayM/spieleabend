// Die ersten 30 IDs bleiben Vorlagen. Eigene Kombinationen werden als eine Zahl übertragen.
const Figuren = (() => {
  const parts = [
    ["Stil","Hijab","Kufi","Turban","Kufiya","Fes","Locken"],
    ["Stoff","Jade","Safran","Saphir","Himbeere","Flieder"],
    ["Hautton","Porzellan","Sand","Honig","Karamell","Kakao"],
    ["Augen","Offen","Fröhlich","Zwinkern","Staunen","Gelassen"],
    ["Mund","Lächeln","Lachen","Grinsen","Staunen","Schmunzeln"],
    ["Brille","Ohne","Rund","Sonnenbrille","Eckig","Goldrand"],
    ["Bart","Ohne","Vollbart","Kurz","Kinnbart"],
    ["Wangen","Rosig","Sommersprossen","Natur","Funkeln"]
  ];
  const presets = Array.from({length:30}, (_,i) => {
    const h = i % 6, k = Math.floor(i/6);
    return [h,(h+k)%5,(2*h+k)%5,(h+2*k)%5,(3*h+k)%5,h===0 || h===5 ? [0,3,1,4,0][k] : (h+3*k)%5];
  });
  const names = "Yasmin Sami Rayan Omar Selim Nour Layla Idris Jamal Zaid Amin Hala Sara Bilal Nabil Faris Ali Lina Hana Karim Anas Amir Malik Dalia Amal Yusuf Tariq Khalil Adam Salma".split(" ");
  // Die ersten fünf Kombinationen entsprechen den früheren Extra-Nummern.
  // Neue Kombinationen bekommen eigene Nummern hinter dem bisherigen Bereich.
  const extras = [[0,0,0],[1,0,0],[0,1,0],[0,0,1],[2,0,0]];
  for(let glasses=0;glasses<parts[5].length-1;glasses++)
    for(let beard=0;beard<parts[6].length-1;beard++)
      for(let cheeks=0;cheeks<parts[7].length-1;cheeks++)
        if(!extras.some(([g,b,c])=>g===glasses && b===beard && c===cheeks))
          extras.push([glasses,beard,cheeks]);
  const faces = parts.slice(0,5).reduce((n,list)=>n*(list.length-1),1);
  function pack(p){
    if(p.length!==6 && p.length!==parts.length) throw new RangeError("Unvollständige Figur");
    const face=p.slice(0,5).reduce((n,x,i)=>n*(parts[i].length-1)+x,0);
    const extra=p.length===6 ? p[5] : extras.findIndex(([g,b,c])=>g===p[5] && b===p[6] && c===p[7]);
    if(extra<0 || (p.length===6 && extra>=5)) throw new RangeError("Ungültiges Zubehör");
    return extra<5 ? face*5+extra : extra*faces+face;
  }
  const codes=presets.map(pack);
  function encode(p){
    const n=pack(p), i=codes.indexOf(n);
    return i<0 ? 1000+n : i;
  }
  function decode(id){
    if(!Number.isInteger(id) || id<0) return null;
    const n=id<presets.length ? codes[id] : id-1000;
    if(n<0 || n>=faces*extras.length || (id>=1000 && codes.includes(n))) return null;
    const legacy=n<5*faces;
    const extra=legacy ? n%5 : Math.floor(n/faces);
    let face=legacy ? Math.floor(n/5) : n%faces;
    const p=[];
    for(let i=4;i>=0;i--){
      const base=parts[i].length-1;
      p[i]=face%base;
      face=Math.floor(face/base);
    }
    return p.concat(extras[extra]);
  }
  function draw([h,c,s,e,m,glasses,beard,cheeks],pose){
    const ausdruck={lob:[1,1],traurig:[4,0],staunen:[3,3],lupe:[0,0],psst:[0,3],schlaf:[4,3]}[pose];
    if(ausdruck) [e,m]=ausdruck;
    const [cloth,shade,bg] = [
      ["#12b8a2","#086269","#ffdb83"],["#ffac29","#bb501f","#93e3df"],
      ["#4873eb","#282d83","#ffb5a4"],["#e74367","#942149","#a9e5ff"],["#aa79ef","#603499","#ffe198"]
    ][c];
    const skin = ["#ffe0bd","#f5b784","#d88c54","#aa613e","#78402e"][s];
    const ink="#28172e", gold="#ffda76", white="#fff8e4";
    const path=(d,f="none",stroke=ink,w=2.3)=>`<path d="${d}" fill="${f}" stroke="${stroke}" stroke-width="${w}"/>`;
    const dot=(x,y,r,f,stroke="none",w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${stroke}" stroke-width="${w}"/>`;
    const pair=shape=>shape+`<g transform="translate(100 0) scale(-1 1)">${shape}</g>`;
    const star=(x,y,r,f)=>`<g transform="translate(${x} ${y}) scale(${r/5})">${path("M0 -5 2 -2 5 -2 4 1 5 4 1 4 0 6 -2 4 -5 4 -4 1 -5 -2 -2 -2Z",f,"none")}</g>`;
    const sparkle=(x,y,r,f=white)=>`<g transform="translate(${x} ${y}) scale(${r/6})">${path("M0 -7 Q1 -1 6 0 Q1 1 0 7 Q-1 1 -6 0 Q-1 -1 0 -7",f,"none")}</g>`;
    const tilt=pose==="traurig"?10:pose==="schlaf"?16:pose==="psst"?0:[-4,5,-7,3,6][e];
    let art=dot(50,50,73,bg)+dot(50,59,46,"#ffffff55")
      +pair(path("M9 29 15 34 M16 20 20 27","none",shade,3))
      +dot(9,65,2.4,cloth)+dot(91,38,2.4,cloth);

    art+=path("M9 104 Q10 79 50 78 Q90 79 91 104",cloth)+path("M31 81 50 99 69 81",shade,gold,3)+dot(50,91,2,gold);
    art+=`<g transform="rotate(${tilt} 50 54)">`;
    if(h===0 || h===3){
      art+=path("M9 87 Q17 71 16 46 C16 -3 84 -3 84 46 Q83 68 91 87 L68 94 50 86 31 94Z",h===0?shade:white);
    }else art+=pair(dot(21,57,7,skin,ink));
    art+=path("M20 50 Q20 20 50 20 Q80 20 80 50 L80 60 C80 93 20 93 20 60Z",skin);
    art+=path("M22 62 Q27 80 53 79 Q71 78 78 66 Q74 84 49 83 Q25 83 22 62","#70263b33","none");
    // Brillen enden oberhalb der Wangen, der Bart rahmt den Mund ein.
    const facialHair="#392137";
    const beardEdge="M22 59 Q29 74 37 73 Q50 85 63 73 Q71 74 78 59";
    art+=["",
      path(beardEdge+" Q79 85 50 89 Q21 85 22 59Z",facialHair),
      path("M25 67 Q50 93 75 67 Q71 83 50 85 Q29 83 25 67Z",facialHair,ink,1.4),
      path("M40 78 Q50 81 60 78 Q58 86 50 87 Q42 86 40 78Z",facialHair,ink,1.6)
    ][beard];
    const blush=dot(31,66,4,"#ff638566");
    art+=pair([
      blush+path("M29 67 30 65 M32 67 33 65","none","#ffe0caaa",1.3),
      blush+dot(28,66,1.15,ink)+dot(32,68,1,ink)+dot(34,65,1,ink),
      "",blush+sparkle(31,66,3.8,"#fff4c2")
    ][cheeks]);
    const open=dot(38,54,7,ink)+dot(36,51,2.6,"white")+dot(41,56,1.3,white);
    const happy=path("M31 56 Q37 44 44 55","none",ink,3.8);
    const brow=pose==="traurig"?path("M30 46 Q40 46 43 40","none",ink,3.2):path("M32 43 Q36 39 41 42","none",ink,2.6);
    art+=e===2 ? brow+path("M58 44 Q63 44 68 41","none",ink,2.6) : pair(brow);
    art+='<g transform="translate(0 -1)">';
    art+=pose==="traurig"?pair(path("M31 55 Q37 59 44 54","none",ink,3.4)):pose==="lupe"?open+path("M57 55 Q63 50 69 55","none",ink,3.8):[pair(open),pair(happy),open+path("M68 49 57 54 68 56","none",ink,3.6),
      pair(dot(38,54,glasses?6.8:8,white,ink)+dot(40,54,5.6,ink)+sparkle(39,53,3.6)),
      pair(path("M30 51 Q37 60 44 52 M33 54 31 56","none",ink,3))][e];
    art+='</g><g transform="translate(5 8) scale(.9 .9)">';
    art+=pose==="traurig"?path("M40 73 Q50 62 60 73","none",ink,4):pose==="schlaf"?dot(50,69,3.7,ink):pose==="lupe"?path("M45 70 56 68","none",ink,3):[path("M41 65 Q50 77 59 65 M39 66 42 64 M58 64 61 66","none",ink,2.8),
      path("M38 64 Q50 65 62 64 C60 82 40 82 38 64Z",ink)+path("M43 73 Q50 67 57 73 Q50 79 43 73","#ff7186","none"),
      path("M37 64 Q50 66 63 63 C60 79 40 79 37 64Z",white)+path("M49 66 V69","none",ink,1.5),
      dot(50,69,5.3,ink)+dot(51,71,2,"#ff7799"),
      path("M48 69 Q56 68 59 65 C64 74 53 79 48 69Z","#ff7799",ink,1.8)+path("M40 66 Q50 72 60 64")][m];
    art+="</g>";
    if(glasses){
      const frame=glasses===4 ? "#793e28" : ink;
      const lens=glasses===2 ? "#36235c88" : "#fffcff0d";
      const ring=dot(38,53,9.6,lens,frame,2.1);
      const square=path("M28 46 H48 V55 Q48 62 38 62 Q28 62 28 55Z",lens,frame,2.3);
      art+=pair(glasses===1 || glasses===4 ? ring : square)+path("M48 53 Q50 51 52 53","none",frame,2);
      if(glasses===2) art+=pair(path("M31 52 34 49 M32 56 34 54","none",white,1.6));
      if(glasses===4) art+=pair(dot(38,53,9.6,"none",gold,1.2));
    }
    switch(h){
      case 0:
        art+=path("M50 29 Q20 36 24 61 Q24 85 73 94 L55 102 Q9 86 15 47 Q17 10 50 9 Q83 10 85 47 Q89 81 66 91 L53 89 Q80 79 76 52 Q75 37 50 29Z",cloth)
          +path("M20 46 Q25 22 51 21 Q72 22 80 41 M20 70 Q27 87 56 96","none",gold,2)+star(74,76,5,gold);
        break;
      case 1:
        art+=path("M20 46 Q12 12 50 12 Q88 12 80 46 L73 34 H27Z",ink)
          +path("M19 36 22 19 Q50 3 78 19 L81 36 Q50 30 19 36Z",cloth)
          +path("M22 25 Q50 19 78 25","none",shade,9);
        for(let x=26;x<=74;x+=12) art+=star(x,22+Math.abs(x-50)/8,4,gold);
        break;
      case 2:
        art+=path("M20 43 Q-1 22 32 12 Q60 -2 80 18 Q98 27 79 43 L50 33Z",cloth)
          +path("M19 41 Q47 38 76 15 Q85 18 86 26 Q64 37 50 38Z",shade)
          +path("M22 19 47 30 M39 11 58 20 M58 33 80 21","none",gold)
          +dot(50,32,6,gold,ink)+dot(50,32,3,cloth);
        break;
      case 3:
        art+=path("M13 86 16 33 Q18 11 50 11 Q82 11 84 33 L87 86 75 90 76 43 50 30 24 43 25 90Z",white)
          +pair(path("M19 41 20 84 M17 52 23 58 17 64 23 70 17 76","none",cloth,3))
          +path("M18 30 Q50 21 82 30","none",ink,8)+path("M20 30 Q50 23 80 30","none",shade,1.5);
        break;
      case 4:
        art+=path("M20 45 Q12 25 39 24 Q80 13 80 45 L65 33 Q46 39 32 34Z",ink)
          +path("M26 30 33 9 Q50 4 67 9 L74 30 Q50 25 26 30Z",cloth)
          +path("M29 24 Q50 20 71 24","none",gold)+path("M50 10 Q79 3 81 30")
          +path("M81 26 76 40 86 40Z",gold);
        break;
      case 5:
        art+=pair(dot(23,36,9,ink)+dot(29,25,11,ink)+dot(40,20,12,ink))+dot(50,26,12,ink)
          +path("M20 32 Q50 22 80 32","none",cloth,6)+star(69,29,6,gold);
    }
    art+="</g>"+sparkle(10,43,6)+sparkle(89,64,7)+sparkle(84,74,3.5);
    let geste="";
    const strich=(d,w=3)=>path(d,"none",ink,w);
    if(pose==="lob"){
      // Zwei Fäuste mit passenden Ärmeln und Goldborte
      geste=pair(path("M23 95Q7 89 6 72L19 68Q22 78 35 81Z",cloth)+path("M6 77 19 73","none",gold,3.8)
        +path("M5 72Q-3 63 2 58Q5 55 8 57Q13 53 16 59Q22 59 20 65L18 71Q14 75 5 72Z",skin)
        +path("M20 61Q10 59 11 65L15 66","none",ink,1.9)+sparkle(4,34,8,gold)+sparkle(11,24,4,white));
    }else if(pose==="traurig"){
      geste=path("M75 64Q88 77 78 80Q67 80 75 64Z","#92ddff",ink,2)+dot(76,75,2,white);
    }else if(pose==="lupe"){
      geste=path("M27 67 10 86","none",ink,12)+path("M27 67 10 86","none",shade,7)
        +dot(38,53,19,"#9cddff",ink,3)+dot(38,53,16,"#c0f1ff",gold,3)
        +dot(38,53,10,ink)+dot(34,49,4,white)+dot(42,57,2,white)+path("M26 50Q28 43 34 42","none",white,3);
    }else if(pose==="psst"){
      geste=path("M50 96Q38 86 41 80Q42 77 46 77V65C46 59 54 59 54 65V76Q66 76 64 87L59 96Z",skin)
        +strich("M54 76V81 M59 78V82",1.6)+path("M43 99V92L65 91 66 99Q55 104 43 99Z",cloth)
        +path("M44 94 64 93","none",gold,2);
    }else if(pose==="schlaf"){
      const z=d=>path(d,"none",ink,9)+path(d,"none",white,4.6);
      geste=z("M69 34H79L69 45H79 M81 10H97L81 27H97");
    }else if(pose==="staunen"){
      geste=pair(path("M6 48 0 42 M11 40 8 32","none",ink,7)+path("M6 48 0 42 M11 40 8 32","none",gold,3.5));
    }
    const gruppe = inhalt => `<g stroke-linecap="round" stroke-linejoin="round">${inhalt}</g>`;
    return gruppe(art) + (geste ? gruppe(geste) : "");
  }
  function get(id, pose){
    const p=decode(id);
    if(!p) return null;
    const name=names[id] || parts[0][p[0]+1]+" · "+parts[1][p[1]+1];
    return {id,name,svg:`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name}">${draw(p,pose)}</svg>`};
  }
  return {parts,encode,decode,get,count:presets.length};
})();
if(typeof module !== "undefined") module.exports=Figuren;
// Rundes Bild einer Figur als Element (ohne Nummer: Platzhalter mit Fragezeichen)
function avatarEl(id, cls, pose){
  const a = Figuren.get(id, pose), d = document.createElement("span"); d.className = "avatar" + (cls ? " " + cls : "");
  if (a && pose) d.dataset.pose = pose;
  d.innerHTML = a ? a.svg : '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#4f1f56"/><text x="50" y="66" text-anchor="middle" font-size="46" font-weight="900" fill="#dcbfe0">?</text></svg>';
  return d;
}
// Figur eines Mitspielers (per id oder Name, aus V.teams) als kleines Bild; leer, wenn unbekannt.
// Gibt ein Array zurück, damit man es direkt in append(...avs(p), …) setzen kann.
function avs(x, cls){
  if (typeof V === "undefined" || !V || !V.teams || !x) return [];
  const k = typeof x === "string" ? { name:x } : x;
  for (const t of V.teams) for (const m of t.members) if (k.id ? m.id === k.id : m.name === k.name) return m.av == null ? [] : [spielerAvatar(m, cls || "mini")];
  return [];
}
function withAv(node, x, cls){ node.prepend(...avs(x, cls)); return node; }

// Ausschließlich öffentliche Zustände. Auch offline und am Spielende haben
// Spion und Mafia immer dieselbe Pose für die ganze Gruppe.
function avatarPose(v, m, seitFreigabe, dauer){
  const { game, phase, ranking = [] } = v;
  if (game === "spy") return ["reveal","end"].includes(phase) ? "" : "psst";
  if (game === "mafia") return ["roles","night"].includes(phase) ? "psst" : "";
  if (m.online === false && !m.bot) return "schlaf";
  if (phase === "end"){
    if (seitFreigabe < 0 || !isSolo(v) || !(ranking?.at(-1)?.rank > 1)) return "";
    const rang = ranking.find(x => x.id === m.id)?.rank;
    if (rang === 1) return "lob";
    if (seitFreigabe < dauer && rang === ranking.at(-1).rank && rang !== ranking.at(-2)?.rank) return "traurig";
  }
  if (game === "sch"){
    if (phase === "reveal") return "staunen";
    if (phase === "guess" && v.guesses.find(x => x.id === m.id)?.submitted === false) return "lupe";
  }
  return "";
}

let avatarPosen = new Map(), avatarTimer, feierStart;
function spielerAvatar(p, cls){
  const bild = avatarEl(p.av, cls, avatarPosen.get(p.id));
  bild.dataset.spieler = p.id;
  return bild;
}

// Ein Stand für alle Kopien einer Person. Erst nach dem DOM-Abgleich bewegen,
// damit neue Zeilen, private Ansichten und wiederholte Updates nichts neu starten.
function avatarWechsel(v){
  const vorher = avatarPosen, jetzt = Date.now() + clockOffset;
  const stil = getComputedStyle(document.documentElement);
  const gross = parseFloat(stil.getPropertyValue("--dur-big"));
  clearTimeout(avatarTimer);
  if (v.phase !== "end") feierStart = null;
  else {
    // Ohne Ton gibt es keinen Servertermin. Die erste Endansicht zählt dann als Freigabe.
    feierStart = v.feierAt || feierStart || jetzt;
    const rest = feierStart - jetzt;
    if (rest > 0) avatarTimer = setTimeout(render, rest);
    else if (rest + gross > 0 && !["spy","mafia"].includes(v.game) && isSolo(v))
      avatarTimer = setTimeout(render, rest + gross);
  }
  avatarPosen = new Map();
  const wechsel = new Set();
  const geheim = v.game === "spy" || v.game === "mafia";
  for (const t of v.teams || []) for (const m of t.members){
    const pose = avatarPose(v, m, jetzt - feierStart, gross);
    avatarPosen.set(m.id, pose);
    // Wer später dazukommt, übernimmt die Gruppenpose ohne eigene Bewegung.
    if (geheim && !vorher.has(m.id)) continue;
    if ((vorher.get(m.id) || "") !== pose) wechsel.add(m.id);
  }
  return () => {
    if (!wechsel.size || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const easing = stil.getPropertyValue("--ease-soft").trim();
    const klein = parseFloat(stil.getPropertyValue("--dur-move"));
    for (const bild of document.querySelectorAll(".avatar[data-spieler]:not(.rundenlicht *)")){
      if (!wechsel.has(bild.dataset.spieler)) continue;
      const feier = ["staunen","lob","traurig"].includes(bild.dataset.pose);
      const von = feier ? { scale:stil.getPropertyValue("--start") }
        : { translate:"0 " + stil.getPropertyValue("--weg"), opacity:0 };
      bild.animate([von, {}], { duration:feier ? gross : klein, easing });
    }
  };
}
