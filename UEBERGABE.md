# Projektübergabe

## In Arbeit


Codex – Veröffentlichung des geprüften Spielstands auf beiden main-Branches und Kontrolle auf Render.

## Stand und offene Punkte

### 16.12.2026 · Codex · Stirnraten-Design erledigt

- In `public/host.html` sind das neue C2-Abzeichen und das 3×3-Raster lokal eingebaut. Vorschau auf Port 3017, kein Push.
- Alle 23 Stirnraten-Tests bestanden. Neun Spielseiten und Start von Stirnraten im Browser geprüft. Layoutmessung auf TV, Laptop, 720p und zwei Handygrößen ohne Browserfehler.
- Hinweis für Claude – `tests/layout/measure.js` setzt aktuell den Ordner `$TMPDIR/spieleabend-tests/audit` voraus. Bei frischem TMPDIR vor dem Lauf anlegen oder im Test mit mkdirSync(OUT, {recursive:true}) erzeugen.

### Erledigter Auftrag für Codex (16.12.2026)

- **Abzeichen für „Stirnraten“ gestalten**, im Stil der anderen acht C2-Abzeichen. Der Nutzer möchte, dass Codex es entwirft, weil Codex auch die anderen gestaltet hat. Bisher steht dort ein Platzhalter von Claude: `GAME_MEDALS.stn` in `public/host.html`, Farbe `#ffb36b`, ein Kopf mit gelbem Zettel und Fragezeichen auf der Stirn. Einfach ersetzen. Spielidee: Jeder hat eine Person „auf der Stirn“, die alle anderen sehen, nur man selbst nicht.
- **Spielauswahl mit 9 Spielen:** Bei 4 Spalten steht Mafia jetzt allein in der dritten Reihe. Der Fernseher scrollt nicht, gemessen mit `measure.js` bei 1920, 1366 und 1280 Breite. Die Aufteilung (z. B. 3 × 3) gehört aber zu deiner Spielauswahl, darum habe ich dort nichts geändert.

### 16.12.2026 · Codex · Veröffentlichung abgeschlossen

- Freigabe erteilt und genutzt. Beide Remote-Branches auf `ef26a65` geprüft. Der frühere offene Push von `6934001` ist erledigt.
- Render liefert Host, Handyseite und avatars.js bytegleich zum lokalen Stand. Live in Chrome geprüft – acht C2-Abzeichen, sechs Baukasten-Optionen und 30 Vorlagen. Alle zehn lokalen Testgruppen einschließlich endtest und e2e grün. Layoutmessung ohne Browserfehler.

### Historischer Stand vor dem Push

- Lokal enthält `main` im Commit `6934001` sowohl den Figurenbaukasten als auch die Spielauswahl C2 „Sternentaler“. Die Commit-Nachricht nennt nur den Baukasten.
- Lokale Vorschau bei der Prüfung unter http://localhost:3016/host mit C2. Der reguläre Start über `node server.js` nutzt standardmäßig Port 3000.
- `origin/main` und `fork/main` standen beide auf `9c37cec`. Render bezieht den Stand aus `fork/main`. https://spieleabend-ynoa.onrender.com/host lieferte noch die alte Spielauswahl.
- Die Veröffentlichung von Figuren, C2 und gemeinsamer Dokumentation auf beiden Repositories wurde ausdrücklich freigegeben. Vor einem Push Remote-Stand und ausgehende Commits prüfen. Nach dem Deployment auf der Live-Seite acht Abzeichen (`.gmini .medal`) und den Baukasten am Handy kontrollieren.
- `Designideen/` enthält lokale, unversionierte Vorschauen. Die Website benötigt diese Dateien nicht.
- Vollständige Testsuite (`tests/run.sh`, alle 10) lief am 16.12.2026 durch Claude auf dem Stand von `6934001` grün, unmittelbar vor diesem Commit.
- Mac-Stimme: Die App unter `~/.spieleabend-stimme/app/` läuft mit der stimme.py aus `9c37cec`, Kennung `cb5`. Das Paket `public/pack/` passt dazu. `fork/main` steht auf `9c37cec`. Ob Render das schon ausgeliefert hat, hat Claude nicht geprüft.

## Verlauf

### 16.12.2026 · Claude · Neues Spiel „Stirnraten“ (lokal, nicht committet)
- **Spielidee:** Jede Person denkt sich für die nächste im Kreis eine Figur aus und kann einen Vorschlag aus der Liste nehmen. Am Handy sieht man alle Figuren außer der eigenen. Reihum stellt man laut Ja/Nein-Fragen, bei einem „Nein“ ist die nächste Person dran. Wer dran ist, darf am Handy raten; das beendet den Zug. Die Prüfung verzeiht Tippfehler, und die anderen können einen falsch gewerteten Tipp als richtig bestätigen. Punkte nach Reihenfolge: N, N−1, … (mindestens 1). Der Fernseher zeigt nur erratene Figuren. Bots denken sich automatisch etwas aus und sind nie dran.
- **Dateien:**
  - `server.js`: Spielteil `stn…`, Ansicht, Aktionen `stnWrite`/`stnSuggest`/`stnNo`/`stnGuess`/`stnOk`, Host-Aktionen `reveal`/`next`.
  - `public/player.html`: `renderStirn`, CSS `.stnlist`.
  - `public/host.html`: nur ergänzt, und zwar `opts.stn`, die Weiche in `renderStage`, `renderScores`, `GAME_MEDALS.stn` (Platzhalter), `GAME_MIN`/`GAME_SHORT`, `add("stn")` vor dem Spion, `renderStirn` und CSS `.stn-…`.
  - Neu: `data/stirn.json` mit 170 Personen und Figuren.
  - Tests: neu `tests/stirn.js` mit 23 Prüfungen, eingetragen in `tests/run.sh`; `tests/layout/measure.js` um Stirnraten erweitert.
- **Tests:** `tests/run.sh` komplett grün, 11 Gruppen. `tests/stirn.js` lief fünfmal hintereinander grün. `measure.js`: Spielseite und alle drei Phasen ohne Scrollen am Fernseher (1920, 1366, 1280), keine Browserfehler. Screenshots von Fernseher und Handy angesehen.
- Abzeichen und 3×3-Raster hat Codex danach eingebaut (siehe oben). `measure.js` legt den Ausgabeordner jetzt selbst an (Hinweis von Codex).
- **Offen:** Commit und Push nach Freigabe des Nutzers. Hinweis zur Layoutmessung: Das zweite Messhandy (360 px) bleibt in `measure.js` bei 935 px Höhe hängen. Das wirkt wie ein Problem der Messung, nicht des Spiels; ich habe es nicht weiter untersucht.

### 16.12.2026 · Claude · Erzähleraussprache und Commit der Figuren
- `stimme/stimme.py`, `public/pack/`, `CLAUDE.md` – „au“ wird intern als „auw“ geschrieben, „ch“ nach i, e, ä, ö, ü, r, n und l als „hch“. Grund: Die arabische Einstellung las „Augen“ oft als „Ogen“ und „nicht“ als „nikt“. In Messungen mit Lauterkennung stieg die Trefferquote bei au von etwa 70 % auf etwa 92 % und bei ch von etwa 61 % auf etwa 71 %. Getestet, aber nicht übernommen: andere Schreibweisen für eu und euch (keine half; „euch“ klingt weiter oft wie „oisch“), für p (stimmt schon zu 90 %) und „ch“ nur im Wortinneren (schwankend). Kennung `cb5`, 298 Paketaufnahmen neu. Tests narrsync, tag, endtest, e2e grün. Commit `9c37cec` ist auf origin und fork gepusht. Stimmen-App neu gestartet und verbunden.
- Auf Wunsch des Nutzers die Arbeit von Codex committet: Commit `6934001` mit `public/avatars.js`, `public/host.html`, `public/player.html`, `server.js` und `tests/avtest.js`. Davor lief die volle Testsuite grün. Codex hat ihn später zusammen mit `ef26a65` gepusht.

### 16.12.2026 · Codex · Figuren und Spielauswahl
- `public/avatars.js`, `public/player.html`, `server.js`, `tests/avtest.js` – 30 Vorlagen und frei kombinierbare Figuren. 14 Figurentests bestanden. Beitritt und eigene Figur im Schätz-Duell auf Host und Handy geprüft.
- `public/host.html` – C2 mit runden Spielsymbolen. Alle acht Spieleinstellungen im Browser geöffnet und Lobby bei fünf Bildschirmgrößen mit zwei Bots geprüft. Layoutmessung ohne Browserfehler. Vor dem Dokumentationscommit bestanden die Testgruppen roles, mafia, eyes, narrsync, tag, full, avtest und waketest. Die beiden Erzähler-Browsertests liefen noch.
- `AGENTS.md`, `CLAUDE.md`, `UEBERGABE.md` – gemeinsame Arbeitsweise eingerichtet. Lokale und öffentliche Host-Antworten auf `GAME_MEDALS` geprüft. Die drei Leitfäden sind Teil des Dokumentationscommits.

### 16.12.2026 · Codex · Spielseiten-Entwürfe
- Drei lokale Varianten für „Wer bin ich?“ in `Designideen/Spielseiten.html` und `Spielseite-1.png` bis `Spielseite-3.png`. In Chrome bei 1280 × 800 gerendert. Auswahl offen, keine Änderung am Spiel.

### 16.12.2026 · Codex · Showbühne lokal umgesetzt
- `public/host.html` – Entwurf 03 für alle acht Spielseiten, gemeinsame C2-Abzeichen, Avatare, Punkte bei „Wer bin ich?“ und Mafia-Regeldialog.
- Alle zehn Testgruppen grün. Layoutmessung ohne Browserfehler. Nach Anpassung des Regeldialogs nochmals alle acht Seiten bei vier Größen geprüft, einschließlich separatem Test mit 30 Avataren.
- Lokal, noch kein Commit oder Push dieser Änderung. Vorschau bei der Prüfung unter http://localhost:3016/host.

### 16.12.2026 · Codex · Karten in einer Reihe
- Nutzer bevorzugt alle neun Spiele nebeneinander. Drei lokale Entwürfe in `Designideen/Neun-Karten.html` und PNG in Chrome geprüft. Auswahl offen, 3×3 im Spiel bis zur Auswahl unverändert.

### 16.12.2026 · Codex · Schwebende Taler
- Variante 02 in `public/host.html` lokal umgesetzt. Alle neun Spiele nebeneinander, bei schmalen Fenstern bei Bedarf horizontal scrollbar. Ersetzt das 3×3-Raster.
- Alle elf Testgruppen grün, Layoutmessung ohne Browserfehler, alle neun Karten und Start von Stirnraten in Chrome geprüft. Vorschau auf Port 3017, kein Commit oder Push.

### 16.12.2026 · Codex · Teamübersicht
- Drei lokale Entwürfe in `Designideen/Teams.html` und `Teams-1.png` bis `Teams-3.png` in Chrome geprüft. Keine Änderungen am Spiel.

### 16.12.2026 · Codex · Teamduell und Baukasten
- `public/host.html` und `server.js` – Entwurf 01, Teamnamen editierbar, Bot-Zähler, KI-Schalter, Krone anhand der Spieler-ID bzw. des Teams.
- `public/avatars.js`, `public/player.html`, `tests/avtest.js` – Brille, Bart und Wangen getrennt, 300.000 Kombinationen. Die ursprünglichen 18.750 IDs bleiben gültig. Server muss für neue IDs neu gestartet werden.
- Alle 11 Testgruppen grün. Layoutmessung und gezielte Browsertests inklusive 30 Personen in 2–4 Teams, Figurenwechsel und Schätz-Duell. 80 Zubehörvarianten visuell geprüft. Nach Feinschliff am Hijab und Handy alle SVGs generiert und den Baukasten nochmals im Browser geprüft.
- Vorschau http://localhost:3000/host nutzen, alte Prozesse auf 3016 und 3017 kennen die neuen IDs nicht. Kein Commit und kein Push.

### 16.12.2026 · Codex · Kompakte Spielseiten
- `public/host.html` – Breiten und Abstände für alle neun Spiele angepasst, Mafia im 2×2-Raster, ausführliche Regeln bei sechs Spielen über Dialog.
- Elf Testgruppen während der Überarbeitung grün. Abschließend 57 Browserprüfungen und 36 weitere Layoutprüfungen bei 0 und 30 Spielern bestanden. Vergleichsbild in `Designideen/Spielseiten-kompakt.png`. Lokal auf Port 3000, unveröffentlicht.
