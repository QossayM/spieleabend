# Visuelle Linie (Stand 22.12.)

Ziel: TV und Handy sehen aus wie eine Show aus einem Guss, so durchdacht wie der Sound. Das Handy ist Fernbedienung und geheime Karte, kein kleiner TV.

Pro Paket ein eigener Thread. Startsatz: „Mach Visuell-Paket N aus visuell/PLAN.md“. Vorher unter „In Arbeit“ in `UEBERGABE.md` eintragen. Reihenfolge einhalten: 1–4 sind die Grundlage für alles Weitere.

**Wer führt:** Entwurf und Gestaltung führt immer ein **Codex-Agent**: den Thread mit Codex starten oder aus einem Claude-Thread per `delegate_task` an Codex geben. Claude darf Tests, Serverlogik und Prüfungen übernehmen, aber keine Gestaltungsentscheidungen treffen.

**Ablauf je Paket:**
1. Codex baut den Entwurf nach `Designideen/Visuell/Paket-N/` (höchstens zwei Varianten, je ein Bild TV 1920×1080 und Handy 390×844). Noch nichts ins Spiel.
2. Der Nutzer wählt aus oder gibt Rückmeldung.
3. Einbau, betroffene Testgruppen laufen lassen, `node tests/layout/measure.js` (TV darf nie scrollen), danach je ein Bild TV und Handy ansehen. Volle Reihe bei Änderungen an `style.css`/`common.js`/`avatars.js`; vor dem Push nur, wenn der Code seit dem letzten Lauf geändert ist.
4. Hier und in `UEBERGABE.md` abhaken.

**Gilt immer:** Farben, Schriften, Radien und Bewegung nur über Variablen in `public/style.css`, keine Einzelwerte in den Seiten. Bei Spion und Mafia verrät keine Farbe, Bewegung oder Pose etwas über Einzelne (gleiche Ansicht für alle, wo es geheim ist). Bewegung respektiert `prefers-reduced-motion`. Text bleibt Deutsch und kurz.

## Staffel 1 – Grundlage

### 1 Bestandsaufnahme ✓ (22.12., `Designideen/Visuell/Bestand.md`)
- Bilder aller Zustände je Spiel mit `node tests/layout/audit.js` (TV + eine Handygröße).
- Mängelliste nach `Designideen/Visuell/Bestand.md`: pro Bildschirm, was stört (zu viel Text, mehrere Akzente, Taste schwer erreichbar, Warten leer, Geheimes ungeschützt).

### 2 TV-Spiel-Entwürfe entscheiden ✓ (22.12.: A „Sternenbühne“)
- Offene Auswahl in `Designideen/TV-Spiel/Vergleich.html` mit dem Nutzer entscheiden, damit die Linie nicht doppelt entsteht. Ergebnis in `UEBERGABE.md`.

### 3 Regelblatt ✓ (22.12., `visuell/REGELN.md`, Variablen in style.css)
- `visuell/REGELN.md` + Probeseite `Designideen/Visuell/Regeln.html`:
  - Akzentfarbe und Symbol **pro Spiel** (passend zum Startmotiv im Sound), gleich auf TV und Handy.
  - **Farbrollen:** Gold = du bist dran/wichtig, Grün = richtig, Rot = falsch, Lila = Grund und Fläche. Keine Farbe nur als Deko.
  - **Bewegung in drei Stufen:** Tippen ~100 ms, Wechsel ~300 ms, großer Moment (Auflösung, Sieg). Eine gemeinsame Kurve (`--press` und eine weiche).
  - **Handy-Grundlayout:** Kopfzeile (Spielfarbe, Avatar), Aufgabensatz oben, Inhalt, eine feste Haupttaste unten.
- Danach die Variablen in `style.css` anlegen (noch ohne Umbau der Seiten).

### 4 Handy-Grundgerüst ✓ (22.12., Schätz-Duell; übrige Spiele in Staffel 3)
- Gemeinsame Bausteine in `style.css`/`common.js`: Kopfzeile mit Spielfarbe, Aufgabensatz in einem Satz („Schreib deine Lüge“, „Lisa erklärt, hör zu“), feste Haupttaste in der Daumenzone.
- Jede Taste reagiert sofort (Eindrücken, kurze Vibration, wo `dran.js` sie erlaubt). Nach dem Abschicken klare Bestätigung „✓ Abgegeben“, die Taste ist gesperrt (gegen Doppelklick).
- Zuerst an einem Spiel (Vorschlag: Schätz-Duell), dann die übrigen in Staffel 3.

## Staffel 2 – Momente

### 5 Warten gestalten (Handy) ✓ (22.12., eingebaut)
- Statt „Warte…“: eigener Avatar mit passender Pose, eigener Punktestand und Platz, Reaktionsknöpfe (wo erlaubt), wer noch fehlt (ohne bei Spion/Mafia etwas zu verraten).

### 6 Geheime Karte (Handy) ✓ (22.12., eingebaut)
- Rolle, Begriff, Spionort: eigene Kartenoptik (Papier, verdeckt), Aufdecken durch Halten, beim Loslassen wieder zu. Mafia, Spion, Wer bin ich, Erklären/Pantomime/Zeichnen, Bluff (eigene Lüge).

### 7 Übergänge ✓ (22.12., „Rundenlicht“)
- Kurze gemeinsame Blende bei Phasenwechsel (Spielsymbol, Rundenzahl), auf TV und Handy zur gleichen Zeit. Kein harter Sprung mehr zwischen Phasen.

### 8 Der Auflösungs-Moment ✓ (23.12., „Goldener Zeiger“; Baustein `auflEmpfang` + `.aufl-*` für 11–19)
- Kurz Stille und Spannung, dann Enthüllung, dann springen die Punkte. Zusammen mit Sound-Paket 15 („Stille vor Auflösungen“, `klang/PLAN.md`) planen, damit Bild und Ton auf denselben Zeitpunkt fallen.

### 9 Avatare reagieren ✓ (22.12., A „Sternenbühne“)
- Posen (`data-pose`: lob, traurig, staunen, lupe, psst, schlaf) hängen an Ereignissen: Sieger jubelt, Verlierer schmollt, wer überlegt, hat die Lupe, wer offline ist, schläft. Auf TV und Handy gleich. Nie bei Spion/Mafia-Geheimnissen.

### 10 Einstieg ✓ (22.12., B „Auf einen Blick“)
- Regeln pro Spiel in ~15 s als Animation am TV vor der ersten Runde (überspringbar), auf Wunsch eine Proberunde ohne Punkte. Am Handy nur ein Satz.

## Staffel 3 – Spiel für Spiel übertragen

Je Spiel ein Paket: Regelblatt und Bausteine aus 3–9 anwenden, TV und Handy zusammen. Tests der jeweiligen Gruppe + `measure.js`.

- 11 Schätz-Duell (`sch`) ✓ (23.12., A „Mitte frei“: Einheit auf der Tafel, „3 von 6 Tipps“ darunter, Auflösen nachrangig)
- 12 Leopardy (`leo`) ✓ (23.12., B „Seitenbühne“: Themen zeilenweise auf TV und Handy, Feldwahl erst mit der Taste unten)
- 13 Erklären/Pantomime/Zeichnen (`act`) ✓ (23.12., A „Mitte frei“: große Karte in der Spielansicht, Halten deckt auf; Rundenende in `AUFL`)
- 14 Stadt-Land-Fluss (`slf`) ✓ (23.12., A „Fahrkarte“: Kategorie-Blätter am TV)
- 15 Bluff (`blf`) ✓ (23.12., A „Doppelreihe“: Tipp mit Taste bestätigen)
- 16 Wer bin ich (`who`) ✓ (23.12., A „Im Rampenlicht“)
- 17 Spion (`spy`) ✓ (23.12., A „Ortsakte“: Orte auf heller Tafel, am Handy halten, loslassen, verdeckt bestätigen; gleiche Tasten für alle Rollen)
- 18 Stirnraten (`stn`) ✓ (23.12., B „Doppelliste“: zwei Spalten am TV, Handy-Liste beginnt bei der Person am Zug)
- 19 Wortbombe (`wb`) ✓ (23.12., A „Am Zug“: Bombe bei Person und Team, WEITER/EINSPRUCH einzeilig, Knall in `AUFL`)
- ✓ 20 Mafia (`maf`): A „Über den Dächern“ eingebaut (27.12., live), Sonderrollen mit gleichem zweitem Schritt für alle Handys. Offen: echte Handys.
- 21 Lobby und Ende/Siegerehrung angleichen ✓ (28.12., A „Sternenpodest“: Podest mit Krone am TV, eigener Platz am Handy)

## Danach (nicht visuell, eigene Pläne)
- Turnier über den ganzen Abend (siehe `UEBERGABE.md`, „Idee für später“). Baut auf 8 und 21 auf.
- Erzähler für alle Spiele, eigene Inhalte der Gruppe, Kaltstart auf Render.

## Wellen und Threads
Alle Threads mit **Codex** starten. Eine Welle erst beginnen, wenn die vorige abgehakt ist. Entwürfe dürfen parallel laufen, Einbauten nur, wenn sie sich laut „In Arbeit“ nicht überschneiden. Testläufe nie gleichzeitig in derselben Arbeitskopie (Ports).

| Welle | Threads (parallel) | Pakete |
|---|---|---|
| A | A1, A2 | 1, 2 |
| B | B | 3 |
| C | C | 4 |
| D | D1–D5 | Entwürfe 5, 6, 7, 9, 10 parallel; Einbau danach nacheinander in derselben Reihenfolge |
| E | E | 8 + Sound-Paket 15 |
| F | F1, F2, F3 (je eigener Worktree) | F1: 11–13, F2: 14–16, F3: 17–19 |
| G | G | 20, dann 21 |
