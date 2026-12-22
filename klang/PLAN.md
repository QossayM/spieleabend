# Sounddesign, zweite Staffel (Stand 21.12.)

Pro Paket ein eigener Chat. Startsatz: „Mach Sound-Paket N aus klang/PLAN.md“.

**Ablauf je Paket:** 1. Klänge in `klang/effekte.py` oder `klang/musik.py` bauen. 2. Hörprobe nach `Designideen/Klang/Hoerprobe-….mp3`, noch nichts ins Spiel. 3. Nach dem Okay des Nutzers einbauen, Tests erweitern (`tests/klang.js`, `tests/musik.js`), `public/sfx/QUELLEN.md` ergänzen, volle Reihe einmal. 4. Hier und in `UEBERGABE.md` abhaken.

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

## 6 Probe an der echten Box (Nutzer)
- Nach jedem Paket, spätestens am Ende: Lautstärke, Balance zum Erzähler, kurze Töne über Bluetooth. Notieren, was zu laut, zu leise oder nervig ist, dann ein Chat zum Nachregeln. Auch A–D der ersten Staffel sind noch nicht angehört.
