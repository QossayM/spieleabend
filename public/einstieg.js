// Auf einen Blick – dieselben Spielzeichen, Farben und Aufgaben auf beiden Geräten.
const PROBE_TEXT = "Proberunde · Ohne Punkte";
const regelTafel = v => v.phase === "einstieg" || v.phase === "probeEnde";
const EINSTIEG = {
  sch:{ id:"sch", name:"Schätz-Duell", satz:"Lies gleich die Frage am Fernseher und gib deine Schätzung ab.",
    regeln:["Lest die Frage am Fernseher.", "Gebt eure Schätzung am Handy ab.", "Wer am nächsten dran ist, punktet."] },
  leo:{ id:"leo", name:"Leopardy", satz:"Wählt gleich als Team ein Feld.",
    regeln:["Wählt als Team ein Feld.", "Tippt eure Antwort ein, bevor die Zeit abläuft.", "Bei Fehlern oder Zeitablauf klaut das erste Team mit der richtigen Antwort die Punkte."] },
  act:{ id:"act", name:"Erklären / Pantomime / Zeichnen", satz:"Entscheidet gleich im Team, wer den ersten Begriff vorstellt.",
    regeln:["Eine Person erklärt, spielt vor oder zeichnet.", "Ratet so viele Begriffe wie möglich.", "Mit jedem Treffer holt ihr Punkte und die Begriffe werden schwerer."] },
  slf:{ id:"slf", name:"Stadt-Land-Fluss", satz:"Merk dir gleich den Buchstaben für alle fünf Kategorien.",
    regeln:["Merkt euch den Buchstaben.", "Schreibt zu jeder Kategorie ein Wort mit diesem Anfangsbuchstaben.", "Wer zuerst alle fünf richtig hat, stoppt die Runde für alle."] },
  bluff:{ id:"blf", name:"Bluff", satz:"Schreib gleich eine Lüge, die echt klingt.",
    regeln:["Schreib eine Lüge, die echt klingt.", "Tippe auf die echte Antwort.", "Die Wahrheit bringt zwei Punkte, jede Stimme für deine Lüge einen."] },
  who:{ id:"who", name:"Wer bin ich?", satz:"Schau gleich auf den ersten Hinweis am Fernseher.",
    regeln:["Findet mit den Hinweisen heraus, wer oder was gesucht ist.", "Pro Hinweis hast du einen Tipp.", "Mit jedem Hinweis ist die Lösung einen Punkt weniger wert."] },
  spy:{ id:"spy", name:"Spion", satz:"Halte dein Handy gleich so, dass nur du es siehst.",
    regeln:["Nur der Spion kennt den Ort nicht.", "Stellt euch reihum Fragen, ohne den Ort zu verraten.", "Stimmt ab, wer der Spion ist, bevor er den Ort errät."] },
  stn:{ id:"stn", name:"Stirnraten", satz:"Denk dir gleich für jemand anderen eine Person aus.",
    regeln:["Denk dir für jemand anderen eine Person aus.", "Stell laut Ja-Nein-Fragen, um deine eigene Person zu erraten.", "Nach einem Nein oder einem Tipp ist die nächste Person dran."] },
  wb:{ id:"wb", name:"Wortbombe", satz:"Schau gleich nach, wer die Bombe hat.",
    regeln:["Wer die Bombe hat, ruft ein passendes Wort.", "Tippe auf „Weiter“, um die Bombe abzugeben.", "Beim Knall punkten alle anderen Teams."] },
  mafia:{ id:"maf", name:"Mafia", satz:"Halte dein Handy gleich so, dass nur du es siehst.",
    regeln:["Schau dir deine Rolle heimlich am Handy an.", "Nachts schlägt die Mafia zu.", "Diskutiert am Tag und stimmt ab, wer rausfliegt."] },
};

// Nur feste SVG-Motive. Die Spielzeichen kommen aus dem gemeinsamen Zeichensatz.
function einstiegsBild(spiel, schritt){
  const id = EINSTIEG[spiel].id;
  const wink='<use href="/img/handy.svg#'+id+'" width="72" height="72" fill="none" stroke="var(--ink)" stroke-width="2.2"/>';
  const funken='<path d="M56 57q1 14 13 15Q57 73 56 87q-2-14-13-15 11-2 13-15m241 86q2 15 15 17-13 2-15 17-2-15-15-17 13-2 15-17" stroke="none"/><g stroke="currentColor" stroke-width="5"><path d="M82 34 71 20m28 6-1-15M270 196l11 12m-27-5 3 12"/></g>';
  const tafel='<rect x="81" y="46" width="198" height="139" rx="26" fill="var(--bg-hi)"/><rect x="81" y="39" width="198" height="139" rx="26"/><rect x="95" y="53" width="170" height="109" rx="16" fill="var(--panel)"/>';
  const tv=()=>'<path d="m141 11 39 36 42-37" fill="none"/><path d="M130 176l-12 26h124l-13-26" fill="var(--muted)"/>'+tafel+'<use href="/img/handy.svg#'+id+'" width="91" height="91" x="134.5" y="62" stroke="currentColor" fill="none" stroke-width="2.2"/>';
  const bluff=[
   `<g transform="rotate(-10 163 120)">
   <rect x="91" y="27" width="149" height="188" rx="18" fill="var(--bg-hi)"/>
   <rect x="91" y="20" width="149" height="186" rx="18"/>
   <rect x="104" y="34" width="123" height="159" rx="9" stroke="none" fill="var(--paper)"/>
   <g transform="translate(130 41)">${wink}</g>
   <path d="M124 127h83m-83 21h62m-62 23q18-17 23 0 6 9 23 0" fill="none" stroke-width="6"/>
   </g>
   <g transform="rotate(37 237 119)"><rect x="220" y="23" width="34" height="141" rx="10" fill="var(--bg-hi)"/>
   <path d="M220 51h34v113l-17 32-17-32z"/><path d="M220 164h34l-17 32zM220 42h34v15h-34z" fill="var(--paper)"/>
   <path d="m233 183 8 0-4 9z" fill="var(--ink)"/><path d="M231 68v84" stroke="var(--paper)" stroke-width="5"/></g>`,
   `<g transform="rotate(-25 162 185)"><rect x="99" y="50" width="106" height="143" rx="15" fill="var(--bg-hi)"/><path d="M113 72h47m-47 20h42" stroke="currentColor"/></g>
   <g transform="rotate(25 198 185)"><rect x="155" y="50" width="106" height="143" rx="15" fill="var(--bg-hi)"/><path d="M199 72h46m-46 20h46" stroke="currentColor"/></g>
   <rect x="116" y="24" width="128" height="166" rx="17"/><rect x="127" y="36" width="106" height="140" rx="10" stroke="none" fill="var(--paper)"/>
   <path d="M158 81a22 22 0 1 1 30 20q-8 3-8 13" fill="none" stroke-width="13"/><circle cx="180" cy="139" r="5" fill="var(--ink)"/>
   <path d="m199 130 11 78 19-17 15 25 19-11-15-26 26-6z"/>`,
   `<g transform="rotate(-10 140 120)"><circle cx="142" cy="120" r="84" fill="var(--bg-hi)"/><circle cx="142" cy="112" r="84"/><circle cx="142" cy="112" r="69" fill="var(--paper)" stroke-width="4"/><text x="142" y="132" text-anchor="middle" stroke="none" fill="var(--ink)" style="font:900 54px var(--display)">+2</text></g>
   <g transform="rotate(10 238 160)"><path d="M190 101h87q18 0 18 18v51q0 18-18 18h-46l-32 26v-26h-9q-18 0-18-18v-51q0-18 18-18Z"/><text x="231" y="162" text-anchor="middle" stroke="none" fill="var(--ink)" style="font:900 47px var(--display)">+1</text></g>`
  ];
  const mafia=[
   `<g transform="rotate(-8 178 121)"><path d="M75 93 164 24q14-10 28 0l93 69v106H75Z" fill="var(--bg-hi)"/>
   <rect x="103" y="43" width="151" height="127" rx="12" fill="var(--paper)"/>
   <use href="/img/handy.svg#${id}" x="138" y="49" width="81" height="81" fill="none" stroke-width="2.2"/>
   <path d="M75 93 178 160 285 93v95q0 14-14 14H89q-14 0-14-14Z"/>
   <path d="m79 198 80-57q18-14 37 0l85 57"/><circle cx="178" cy="149" r="23" fill="var(--paper)"/><path d="M178 140v15" stroke-width="10"/></g>`,
   `<path d="M194 20a85 85 0 1 0 73 119A91 91 0 0 1 194 20Z"/>
   <path d="M220 28q4 23 25 26-22 5-25 27-4-22-25-27 21-4 25-26" fill="var(--paper)"/>
   <path d="M74 197v-51l40-33 42 33v51h35v-45l37-31 45 34v42Z" fill="var(--bg-hi)"/>
   <path d="M146 197v-66l31-47 31 47v66Z" fill="var(--panel)"/>
   <path d="M177 86V69m-71 88v14m18-14v14m109-14v14m16-14v14m-72-34v18" stroke="var(--paper)" stroke-width="9"/><path d="M62 197h226"/>`,
   `<g transform="rotate(-6 152 98)"><path d="M95 30h121q26 0 26 26v55q0 26-26 26h-76l-40 31v-31h-5q-26 0-26-26V56q0-26 26-26Z"/>
   <path d="M105 69h95m-95 26h63"/></g>
   <g transform="rotate(7 225 145)"><path d="M192 93h74q25 0 25 25v40q0 24-25 24v27l-36-27h-38q-25 0-25-24v-40q0-25 25-25Z" fill="var(--paper)"/>
   <circle cx="229" cy="138" r="22"/><path d="M229 128v13m0 9v1" stroke-width="6"/></g>`
  ];
  // Wiederkehrende Tätigkeiten bekommen dieselben Motive, unabhängig vom Spiel.
  const zeichen = (name, x, y, d) => '<use href="/img/handy.svg#'+name+'" x="'+x+'" y="'+y+'" width="'+d+'" height="'+d+'" fill="none" stroke-width="2.2"/>';
  const handy = name => '<g transform="rotate(10 180 120)"><rect x="114" y="15" width="132" height="210" rx="26"/><rect x="126" y="33" width="108" height="165" rx="13" fill="var(--paper)"/><path d="M167 211h26"/>'+zeichen(name,141,76,78)+'</g>';
  const marke = name => '<g transform="rotate(-9 180 120)"><circle cx="180" cy="126" r="95" fill="var(--bg-hi)"/><circle cx="180" cy="117" r="95"/><circle cx="180" cy="117" r="79" fill="var(--paper)" stroke-width="4"/>'+zeichen(name,123,60,114)+'</g>';
  const feld = '<g transform="rotate(-6 180 120)">'+tafel+'<path d="M151 53v109m56-109v109M95 108h170"/><rect x="148" y="51" width="62" height="61" rx="8"/>'+zeichen("stern",160,62,38)+'</g>';
  const fragen = mafia[2], zeit = marke("uhr"), punkt = marke("pokal"), tipp = handy("stift");
  const bilder = {
    bluff, mafia, sch:[tv(), tipp, punkt], leo:[feld, tipp, zeit], act:[marke(id), fragen, punkt],
    slf:[tv(), tipp, zeit], who:[tv(), handy(id), zeit], spy:[handy(id), fragen, bluff[1]],
    stn:[tipp, marke(id), fragen], wb:[marke(id), handy("pfeil"), punkt]
  };
  const bild = el("div", "einstiegsbild");
  bild.setAttribute("aria-hidden", "true");
  bild.innerHTML = '<svg viewBox="0 0 360 240" fill="currentColor" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">'+funken+bilder[spiel][schritt]+'</svg>';
  return bild;
}
