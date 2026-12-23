# Sounddesign (Stand 22.12.)

Zweite Staffel (1–6) ist eingebaut und live, nur 6 (Box) ist offen. Dritte Staffel (7–12) unten.

Pro Paket ein eigener Chat. Startsatz: „Mach Sound-Paket N aus klang/PLAN.md“. Vorher unter „In Arbeit“ in `UEBERGABE.md` eintragen.

**Ablauf je Paket:** 1. Klänge in `klang/effekte.py` oder `klang/musik.py` bauen. 2. Hörprobe nach `Designideen/Klang/Hoerprobe-….mp3`, noch nichts ins Spiel. 3. Nach dem Okay des Nutzers einbauen, Tests erweitern (`tests/klang.js`, `tests/musik.js`), `public/sfx/QUELLEN.md` ergänzen, betroffene Testgruppen laufen lassen (volle Reihe erst vor dem Push). 4. Hier und in `UEBERGABE.md` abhaken.

**Gilt immer:** C-Dur/a-Moll, 120 Schläge pro Minute, nur CC0-Aufnahmen. Bei Spion und Mafia verrät kein Ton etwas über Einzelne. Neue Töne hängen an `klangDiff` (reine Funktion) und laufen über `tonZiel(...)`.

## 1 Mafia-Atmosphäre – eingebaut (21.12.), offen: an der Box anhören
- `musik-nacht`, `musik-urteil` (`musikWahl`), `ende-stadt/-mafia/-allein` nach dem Siegersatz (`mafSchluss` in host.html).
- Stellschrauben: Lautstärke je Phase in `narrate` (`musikVol`), Absenken beim Sprechen `musRede` (musik.js, 0.4), Erzähler-Pegel in `prepare` (0.126), Schluss 0.65 in `mafSchluss`.

## 2 Punkte und Auflösungen – eingebaut (21.12.)
- Gebaut in `effekte.py`: `zaehl1–8` (bei n Schritten die letzten n, alle 0,125 s, Beginn 1,5 s nach der Auflösung), `fuehrung` (0,25 s nach dem letzten Zählton), `erwischt`, `entkommen`, `reingefallen`, `durchschaut`. Dateien in `Designideen/Klang/Punkte/`; ohne `ZIEL=` schreibt `effekte.py` nach `public/sfx/`.
- Punkte zählen am TV sichtbar hoch, mit leisem Zählton. Kurzer Akzent bei Führungswechsel (nicht bei Gleichstand, nicht in Runde 1).
- Spion: `reveal` klingt je nach `outcome` anders (erwischt / entkommen). Bluff: „alle reingefallen“ und „viele richtig“ unterscheiden (`opts`, `voters`).
- Regeln in klang.js: `klangPunkte` (wann, wie viele Schritte, Führungswechsel), `zaehlSync`/`zaehlAn` (Ablauf). Mafia zählt nie; Stadt-Land-Fluss erst, wenn alle Kategorien offen sind.

## 3 Finale – eingebaut (21.12.), offen: an der Box anhören
- Spion: ruhige Musik. Mafia: nur Hinweis „Letzte Partie“. Stirnraten: kein Finale. Regel: `letzteRunde` in klang.js.
- Letzte Runde: eigenes kurzes Motiv statt `runde`, Hinweis „Letzte Runde“ am TV, treibendere Fassung von `denken`.
- Zuerst klären, welche Spiele eine feste letzte Runde kennen und ob `view` sie dem TV mitgibt.

## 4 Stumme Momente – ERLEDIGT (21.12., lokal)
- Eingebaut: `wbgeb1–4`, `hinweis1–4`, `feld1–3` (nach Punktwert, statt `runde-leo`), `zeile1–5`, `strich`, `gilt`; am Handy `dran` (`public/dran.js`, Glocke in der Kopfzeile). Offen: an der Box und auf iPhone/Android anhören.

## 5 Musikvarianten – eingebaut (21.12.)
- `lobby2`, `lobby3`, `denken2`, `denken3` in `musik.py`; Auswahl reihum in `musik.js` (`MUSIK_FASSUNGEN`, `musikFassung`), Start zufällig, Wechsel nur bei neuer Musikart. Weitere Fassung: 64 s, vier Teile zu 16 s, in die Liste eintragen. Offen: an der Box anhören.

## 6 Probe an der echten Box (Nutzer) – ERLEDIGT (22.12.): passt soweit, nichts nachzuregeln
- Nach jedem Paket, spätestens am Ende: Lautstärke, Balance zum Erzähler, kurze Töne über Bluetooth. Notieren, was zu laut, zu leise oder nervig ist, dann ein Chat zum Nachregeln. Auch A–D der ersten Staffel sind noch nicht angehört.

## Dritte Staffel (22.12.)

**Reihenfolge:** 7 zuerst (macht die Box-Probe 6 kürzer), dann 8. 9–12 danach in beliebiger Reihenfolge, aber nie zwei gleichzeitig, die dieselbe Datei ändern (Spalte „Dateien“). Ablauf und Regeln wie oben (Hörprobe → Okay → Einbau → Tests).

## 7 Pegel angleichen – eingebaut (22.12.): Effekte/Musik waren im Ziel, nur Schüsse per `SFX_DB` (host.html) angehoben
- Skript `klang/pegel.py`: misst die Lautheit (LUFS, ffmpeg `loudnorm`) aller `public/sfx/*.mp3` und gibt eine Tabelle aus: Gruppe (Effekt / Musik / Erzähler-Geräusch), Ist-Wert, Abweichung vom Zielwert.
- Zielwerte je Gruppe festlegen, Ausreißer in `effekte.py`/`musik.py` an der Quelle korrigieren, nicht durch Nachbearbeiten der mp3. Pack-Stimmen (`public/pack/`) nur messen.
- Dateien: klang/pegel.py, effekte.py, musik.py, sfx. Test: `tests/klang.js` prüft, dass kein Effekt mehr als ±2 LU vom Ziel abweicht (wenn ffmpeg da ist, sonst überspringen).

## 8 Getrennte Regler (Musik, Effekte, Erzähler) – ERLEDIGT (gab es schon seit 4a26fbe: `lautDialog`, `setLaut`, `pult` in `tonZiel`; 22.12. nur Test für den Erzähler-Regler ergänzt)
- Am TV drei Regler statt einem, in localStorage gespeichert, alter Wert wird für alle drei übernommen. Erzähler = Pack-/TTS-Stimme und Erzähler-Geräusche.
- Erst mit `rg` prüfen, wo der heutige Regler und `musikVol`, `klang(…, vol)` und `prepare` (Erzähler-Pegel) ansetzen. Jeder Ton läuft über genau einen Gain-Knoten seiner Gruppe vor dem Limiter.
- Dateien: host.html, klang.js, musik.js. Tests: `tests/klang.js`, `tests/musik.js`; measure.js, falls der Regler mehr Platz braucht.

## 9 Reaktionen vom Handy – eingebaut (22.12.), offen: an der Box und am Handy probieren
- Umgesetzt: `react` in server.js (`reactOk`, Sperre 3 s, max. 3 je 2,5 s, `v.reacts` nur für den TV), Leiste `reaktLeiste` in player.html, `klangReakt`/`reaktSpielen` in klang.js, Emoji `#reaktTV` in host.html.
- Am Handy eine Leiste 👏 😂 😱 🥁 (Tusch). Der TV spielt einen kurzen Ton und lässt das Emoji kurz aufsteigen. Sperrzeit je Spieler (etwa 3 s) und höchstens 3 gleichzeitig am TV, damit es nicht nervt.
- Entschieden (22.12.): nur in Lobby, bei Auflösungen und am Ende; nie bei Spion und Mafia. Ein Ton verrät nie Geheimnisse.
- Klänge `r-klatsch`, `r-lach`, `r-schreck`, `r-tusch` (effekte.py, −24 LUFS), Hörprobe `Designideen/Klang/Hoerprobe-Reaktionen.mp3`.
- Dateien: server.js (neue Aktion `react`, kurzlebig in `view`), player.html, host.html, klang.js, effekte.py. Tests: neue Gruppe oder `tests/klang.js` + Randfall Dauerklick in `randfaelle.js`.

## 10 Musik, die mitwächst – eingebaut (22.12.), offen: an der Box anhören
- Statt dem harten Wechsel von `denken` auf `zeitdruck`: Spuren (Stems) im gleichen Takt, z. B. Grund / +Schlagzeug / +Bass / +Hektik. `musik.js` blendet sie je nach Restzeit ein.
- Erst klären, welche Spiele eine Restzeit an den TV geben (`view`). Ladezeit klein halten: Stems kurz und schleifenfähig (16 s).
- Dateien: musik.py, musik.js, sfx. Test: `tests/musik.js` (welche Spuren bei welcher Restzeit).
- Eingebaut: `musikSpuren` in musik.js (Schlagzeug ab 2/3, Bass ab 1/3, Hektik letztes Viertel 5–16 s, letzte Runde +1), Spuren enden mit der Uhr. Ohne Uhr bleiben denken/finale; `druck` entfernt. Bauen: `musik.py wachsen`.

## 11 Erkennungston pro Spieler – eingebaut (22.12.), offen: an der Box anhören
- Jeder Avatar bekommt ein eigenes Motiv mit 3 Tönen (C-Dur, aus der Avatar-Nummer abgeleitet, keine zwei gleich). Es erklingt bei Beitritt, Führungswechsel und Sieg statt des allgemeinen Tons.
- Nie bei Spion und Mafia (verrät sonst, wer abstimmt oder ausscheidet). Bei Gleichstand bzw. mehreren Siegern der allgemeine Ton.
- Dateien: effekte.py (Motive `sig1–N`), klang.js (`klangDiff`), host.html, sfx. Test: `tests/klang.js`.
- Hörprobe `Designideen/Klang/Hoerprobe-Erkennungston.mp3` (`sig1–30` in effekte.py, −21 LUFS, 30 am stärksten verschiedene Folgen, 3 Rhythmen/Farben; Schluss: Sieg + Motiv bei 3 s). Eingebaut: `klangSigs`/`klangSig` in klang.js; Beitritt (nur einer allein, sonst `dazu`), Führung (`z.sig` statt `fuehrung`), Sieg (`klangEhrung(ranking, v)`, 3 s nach der Fanfare). Eigene Figuren (ab 1000): Motiv (av−1000) mod 30, bei Doppelung im Raum das nächste freie.

## 12 Sound und Vibration am Handy beim Stirnraten – eingebaut (22.12.), nur Vibration
- Umgesetzt: Das Handy liegt in der Hand, nicht auf der Stirn, und der TV spielt die Töne schon. Deshalb nur Vibration beim Ratenden (`stnVibe`, `STN_VIBE` in dran.js), kein Ton. Offen: an einem Android-Handy fühlen.
- Das Handy auf der Stirn spielt selbst leise Richtig/Weiter, auf Android dazu `navigator.vibrate`. Der TV bleibt wie bisher.
- An die Glocke aus `dran.js` koppeln (aus = stumm, keine Vibration). iPhone braucht vorher eine Geste zum Freischalten.
- Dateien: player.html, dran.js (oder eigenes kleines Modul). Tests: `tests/stirn`, `tests/dran.js`.

## Vierte Staffel (22.12.), noch offen

Pakete 13–15 berühren alle klang.js; nacheinander bearbeiten, nicht parallel. Ablauf wie oben; Hörprobe nur bei neuen Klängen (13, 15), 14 braucht keine.

## 13 Nachtmodus
- Schalter am TV im Laut-Dialog (`lautDialog`), in localStorage gespeichert. Wirkt über die vorhandenen Pult-Gains (`pult` in `tonZiel`), nicht pro Klang einzeln.
- Alles etwa −8 dB, Musik zusätzlich leiser, laute Spitzen (Knall `wbknall`, Schüsse, Tusch, `posaune`) gedämpft oder per Tiefpass entschärft, Reaktionen vom Handy nur jede zweite / leiser. Erzähler bleibt verständlich (nur −4 dB).
- Dateien: host.html (Schalter), klang.js, musik.js. Tests: `tests/klang.js` (Nachtmodus senkt Gains, bleibt nach Neuladen), `tests/musik.js`; measure.js, falls der Dialog wächst.

## 14 Schneller laden (erster Ton kommt sicher)
- Heute: 184 mp3 (15 MB), Spielklänge lädt `klangLaden(spiel)` erst beim Spielstart, Musik `musik.js` bei Bedarf; Cache 1 Tag für mp3 (server.js ~Z. 1861).
- Erst messen: kleiner Zähler in klang.js/musik.js, wie oft ein Klang abgespielt werden soll, bevor sein Puffer fertig ist (Test mit gedrosseltem Netz über CDP). Nur wenn das vorkommt, umbauen.
- Mögliche Schritte: gemeinsame Effekte früh in der Lobby laden, beim Hovern/Wählen eines Spiels dessen Klänge vorladen, kurze Effekte zu einem Sprite bündeln, Cache für sfx länger (mit Versionsparameter gegen alte Stände).
- Dateien: klang.js, musik.js, ggf. server.js, effekte.py (Sprite). Tests: `tests/klang.js`, `tests/musik.js`; bei server.js volle Reihe.

## 15 Kurze Stille vor Auflösungen – eingebaut (23.12.) mit Visuell 8
- Umgesetzt ohne Server: `auflEmpfang` in common.js, TV und Handy halten 450 ms, Musik aus, Auflösungston frei (~1,2 s), dann zurück; jetzt auch Stadt-Land-Fluss.
- Musik setzt etwa 0,5 s vor der Auflösung aus (schnell runterblenden), der Auflösungston steht frei, danach Musik wieder rein. Wie der Trommelwirbel bei Mafia, aber für Schätz-Duell, Leopardy, Bluff, Stadt-Land-Fluss, Spion, Wer bin ich.
- Problem: die Auflösung kommt per SSE ohne Vorlauf. Entweder Musik genau beim Wechsel kurz auf null und `aufloesung`-Klang 0,4 s verzögern, oder server.js schickt einen Vorlauf. Erst klären, was ohne Server geht.
- Dateien: musik.js (`musikSync`/Pause), klang.js (`klangDiff`-Verzögerung), ggf. server.js. Tests: `tests/musik.js`, `tests/klang.js`.
