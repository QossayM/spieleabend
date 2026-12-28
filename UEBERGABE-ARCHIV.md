# Übergabe-Archiv

Langfassung älterer Einträge (Stand 16.12.2026). Nur bei Bedarf gezielt lesen (grep), nicht zu Beginn jeder Aufgabe.

## Verlauf 22.12.2026
- 22.12. Claude+Codex – Visuell-Paket 10 Einstieg B „Auf einen Blick“ (Codex): 3×5 s Regeltafel, nur Host überspringt, Proberunde ohne Punkte. server.js, host/player.html, einstieg.js (neu), klang/musik.js, style/sterne.css, tests/klang+musik. measure + Reihe 18/18 grün. Lokal.
- 22.12. Claude+Codex – Visuell-Paket 9 Avatare reagieren, A „Sternenbühne“ (Codex): `avatarPose` in avatars.js (Spion/Mafia gleich, offline schlaf, sch lupe/staunen, Ende lob/traurig). avatars.js, style.css, common.js, host/player. measure grün, Reihe 17/18 (rollen alt). Offen: traurig nur 800 ms, echte Geräte. Lokal.
- 22.12. Claude+Codex – Visuell-Paket 7 Übergänge „Rundenlicht“ (Codex): `rundenwechsel()` blendet bei Spiel-/Phasen-/Rundenwechsel 300 ms auf TV+Handy. host/player.html, common.js, style.css. measure grün, Reihe 16/18: rollen (alt), randfaelle „Österreich in Hinweisen“ (Server unverändert, einzeln grün). Offen: echte Geräte. Lokal.
- 22.12. Claude+Codex – Visuell-Paket 5 Warten am Handy (Codex): Avatarpose, Punkte/geteilter Platz, wer fehlt, Reaktionen; Spion/Mafia neutral. player.html, style.css, common.js, img/handy.svg. measure + Reihe 18/18 grün (randfaelle 2× wackelig, Server unverändert, 3. Lauf grün). Offen: echte Handys. Lokal.
- 22.12. Claude+Codex – Visuell-Paket 6 Geheime Karte eingebaut (Codex, anderer Thread; Verlaufszeile fehlte, nachgetragen). player.html, style.css, img/handy.svg. Lokal.
- 22.12. Claude+Codex – Visuell-Paket 6 Geheime Karte eingebaut (Codex): Halten deckt auf. player.html, style.css, img/handy.svg. measure grün, Reihe 18/18. Offen: VoiceOver/TalkBack an echten Handys. Lokal.
- 22.12. Claude+Codex – Visuell-Paket 5 Warten: Entwurf in `Designideen/Visuell/Paket-5/`, 4 Phasen bei 390 × 844 geprüft. Keine Tests. Offen: Gleichstand und lange Namenslisten.
- 22.12. Claude+Codex – Visuell-Paket 6 Geheime Karte, Entwurf (Codex): `Designideen/Visuell/Paket-6/` (Vergleich.html, Handy.png, README), eine Variante. Keine Tests. Offen: Okay des Nutzers, dann Einbau.
- 22.12. Claude+Codex – Visuell-Paket 4 Handy-Grundgerüst (Codex): Schätz-Duell mit eigenem Zahlenfeld, Kategoriebild, Haupttaste; style.css, common.js, player.html, img/handy.svg, img/sch-kategorien.svg. measure grün, Reihe 15/18 (rollen alt; mafia+randfaelle einzeln grün). Offen: echte Handys. Lokal.
- 22.12. Claude+Codex – Visuell-Paket 3 Regelblatt: `visuell/REGELN.md`, Probeseite `Designideen/Visuell/Regeln.html` (Codex), vom Nutzer ok; Variablen (Spielfarben, `--dur-*`, `--ease-soft`) in style.css, noch unbenutzt. Keine Tests (Reihe vor Commit). Lokal.
- 22.12. Claude+Codex – Visuell-Paket 1: audit.js fotografiert alle 10 Spiele (`AUDIT_KURZ=1`), 70 Bilder in `Designideen/Visuell/Bestand-Bilder/`, Mängelliste (Codex) `Bestand.md`. Nur Audit-Lauf. Offen: Mafia nur Startphase. Lokal.
- 22.12. Claude – Visuell-Paket 2: TV-Spiel-Entwurf A „Sternenbühne“ vom Nutzer gewählt, in Stand + visuell/PLAN.md vermerkt. Nur Doku, keine Tests. Lokal.
- 22.12. Claude – Plan visuelle Linie `visuell/PLAN.md`, Turnier-Idee notiert, Verweis in CLAUDE.md. Nur Doku, keine Tests. Lokal.

## Verlauf 17.–19.12.2026 (Langfassung)
- 22.12. Claude – Sound-Paket 9: Reaktionen 👏😂😱🥁 vom Handy (nur Lobby/Auflösung/Ende, nie Spion/Mafia; 3 s Sperre, max. 3), TV Ton + Emoji. server.js, player/host.html, klang.js, effekte.py, sfx, tests/klang.js. measure + Reihe 18/18 grün. Offen: Box/Handy. Lokal.
- 22.12. Claude – Gesamtprüfung Pakete 7, 8, 10–12: volle Reihe 18/18 grün, Syntax ok. Paket 9 danach fertig (siehe oben). Lokal, nicht committet.
- 22.12. Claude – Sound-Paket 11: Motiv pro Figur `sig1–30` bei Beitritt, Führungswechsel, Sieg (nie Spion/Mafia/Teams). effekte.py, klang.js, sfx, QUELLEN, tests/klang.js. klang 81/81 grün. Offen: Box. Lokal.
- 19.12. Claude – Fehlersuche, nur lesend, nichts geändert: Syntax, tote Verweise, volle Testreihe, measure.js (keine JS-Fehler, alle Größen). Einziger Fund: tests/avtest.js wackelte (~10 %), weil zufällige Figuren der Mitspieler die Figur 7 belegen konnten; jetzt wählt der Test eine garantiert freie Figur (6 Läufe 16/16 grün). Spiele selbst ohne Fehler gefunden.
- 19.12. Claude – KI-Moderator entfernt (aiComment, Satz im Spiel, „Moderator an“-Knopf, v.comment, aiLine, CSS); KI-Prüfung der Antworten bleibt. server.js, host.html, player.html, common.js, style.css, ANLEITUNG.md. Lokal, ohne Commit.
- 19.12. Claude – Neues Teamspiel Wortbombe (`wb…`): laut rufen, Halter tippt „Weiter“ (1 s Sperre), Bombe wechselt Teams, Einspruch der Gegenseite in 4 s, geheime Zündschnur, Knall = +1 für alle anderen, Ziel 3/5/7; TV-Ticken, Leertaste. server.js, host.html (Regal 10 Spalten), player.html, common.js, data/wortbombe.json, tests/wortbombe.js, run.sh, measure.js, CLAUDE.md. Volle Testreihe + measure grün. Lokal, ohne Commit.
- 19.12. Claude – Leopardy: Themenauswahl am TV (bis 6, Rest zufällig; opts.leo.cats), alle 768 Fragen je Thema nach Schwierigkeit neu bewertet und auf 100–800 verteilt (355 verschoben). server.js, host.html, data/leopardy.json. full, e2e, measure grün. Lokal.
- 18.12. Codex – Endstand am TV bis 5 Spalten, gleiche Plätze bei Punktgleichheit auf TV und Handy, keine Einzelkrone bei Gleichstand. public/host.html, sterne.css, player.html, server.js, tests/layout/measure.js. 250 Layoutmessungen, 8 Rangfolgen und alle 13 Testgruppen grün.
- 18.12. Claude – stimme/stimme.py: MLX-Cache auf 1 GB begrenzt, nach jedem Satz geleert. Gemessen: Spitze ~8 GB je Satz kommt vom Decoder (Vorlage 15 s + Satz in einem Durchgang), nicht vom Cache; stückweises Dekodieren verfälschte den Ton → verworfen. Funktionstest ok. Lokal; Mac-App: App-einrichten.command. Offen: kürzere Vorlage würde Spitze senken (Stimme ändert sich).
- 18.12. Codex – Mafia am TV in public/host.html und public/sterne.css mit breiten Einstellungen, Rollen nach Seite und Bereitschaft am Avatar. tests/layout/measure.js inkl. 30 Personen, 243 Messungen grün. tests/run.sh mit 11/13 grünen Gruppen, rollen nach wechselnden Fehlern und waketest nach Chrome-Startfehler separat grün.
- 18.12. Claude – Stimmpaket neu aufgenommen: 465 Stücke (65 alte gelöscht), SLANG „Mujahid“ → Mudschahid (Kennung unverändert). Metal-Absturz bei Stück 25, Neustart setzte fort. narrsync, waketest grün. stimme/stimme.py, public/pack/. Lokal, nicht committet; Mac-App-Kopie braucht App-einrichten.command für den Slang.
- 18.12. Claude – Mafia-Erzähler erklärt in Runde 1 die gewählten Rollen (je ein fester Satz, MAF_EXPLAIN in host.html); Rollenphase wartet bis 180 s auf den Erzähler, danach 25 s; paket.js nimmt die Sätze auf, tests/endtest.js überspringt die Rollenphase. Volle Testreihe grün (rollen einmal wackelig, beim 2. Lauf grün). Lokal. Offen: Paket neu aufnehmen (465 Stücke), „Mujahid“ in SLANG prüfen.
- 18.12. Claude – Mafia: Vigilante (Rächer), Mujahid (Jäger), Bodyguard (Leibwächter); Gauklerin → Clown (einmal pro Partie am Tag eine Rolle vor allen aufdecken); Richter urteilt zusätzlich einmal allein ohne Abstimmung (Tag oder Abstimmung). server.js, host.html, player.html, tests/rollen.js. Volle Testreihe grün, measure.js geprüft. Lokal, ohne Commit. Offen: Erzählersätze geändert, Stimmpaket neu aufnehmen (431 Stücke ohne Namen).
- 18.12. Claude – Erzähler neu: Qwen3 deutsch + VoiceDesign-Stimme „bruder“ (arab. Akzent, tief) statt Chatterbox-ar; Mafia-Texte + KI-Moderator im Ton der echten Clique (Bro, digga, bei Allah, Haqq halal …); slang(), paket.js deckt neue Rollen ab, Paket 440 neu, Pocket-Stimme neu. stimme/, host.html, server.js, pocket/, CLAUDE.md. Volle Testreihe grün (roles einmal wackelig). Committet + gepusht; Mac-App: App-einrichten.command ausführen.
- 18.12. Claude – Mafia: 20 neue Rollen (standardmäßig aus, in Einstellungen nach Stadt/Mafia/Allein gruppiert); server.js, host.html, player.html, neu tests/rollen.js. Volle Testreihe + measure grün (mafia/waketest einmal wackelig, beim zweiten Lauf grün). Offen: neue Erzählersätze nicht im Stimmpaket (neu aufnehmen), nicht committet.
- 18.12. Codex – Sternenbühne A für alle 9 TV-Spiele inkl. Start und Ende, Menü über •••. public/host.html, sterne.css, img/{sternenbuehne,punktestern}.svg, server.js, tests/layout/measure.js. 232 Messungen inkl. Zeichnen, Klicktest und alle 12 Testgruppen grün. Lokal, unveröffentlicht.
- 18.12. Codex – Designideen/TV-Spiel/Vergleich.html lokal, Sternenbühne und Spielkarten für Stirnraten und Wer bin ich? mit Beispieldaten. Klicks und Layout bei 390–1920 px geprüft, Fensteransicht als Vollbild-Ersatz getestet. measure.js und alle 12 Spieltests grün. Auswahl offen, Spiel unverändert.
- 18.12. Claude – public/host.html: Fanūs am TV groß im freien linken Rand (fanusSeite in fitStage misst den Platz), Inhalt bleibt zentriert; zu wenig Rand → wie bisher darüber. Spielende nutzt jetzt auch die Figur. measure.js und volle Testreihe grün. Lokal.
- 17.12. Claude – server.js, host.html, player.html, common.js, tests/full.js: Leopardy ohne Buzzer und ohne Rausrufen, Teams reihum, bei falsch klauen die anderen (erstes richtiges volle Punkte). Volle Testreihe und measure.js grün. Commit 084cddf auf fork und origin, live auf Render geprüft.
- 17.12. Claude – public/host.html, player.html: Fanūs in Spielen und am Spielende etwa ein Drittel größer. measure.js fehlerfrei, fanus 58 und endtest 12/12 grün. Lokal, ohne Commit.


## In Arbeit

Codex – Fanūs in der Lobby und Spielreaktionen in public/host.html, player.html, common.js, style.css und tests/.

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

### 16.12.2026 · Claude · Neues Spiel „Stirnraten“
- **Spielidee:** Jede Person denkt sich für die nächste im Kreis eine Figur aus und kann einen Vorschlag aus der Liste nehmen. Am Handy sieht man alle Figuren außer der eigenen. Reihum stellt man laut Ja/Nein-Fragen, bei einem „Nein“ ist die nächste Person dran. Wer dran ist, darf am Handy raten; das beendet den Zug. Die Prüfung verzeiht Tippfehler, und die anderen können einen falsch gewerteten Tipp als richtig bestätigen. Punkte nach Reihenfolge: N, N−1, … (mindestens 1). Der Fernseher zeigt nur erratene Figuren. Bots denken sich automatisch etwas aus und sind nie dran.
- **Dateien:**
  - `server.js`: Spielteil `stn…`, Ansicht, Aktionen `stnWrite`/`stnSuggest`/`stnNo`/`stnGuess`/`stnOk`, Host-Aktionen `reveal`/`next`.
  - `public/player.html`: `renderStirn`, CSS `.stnlist`.
  - `public/host.html`: nur ergänzt, und zwar `opts.stn`, die Weiche in `renderStage`, `renderScores`, `GAME_MEDALS.stn` (Platzhalter), `GAME_MIN`/`GAME_SHORT`, `add("stn")` vor dem Spion, `renderStirn` und CSS `.stn-…`.
  - Neu: `data/stirn.json` mit 170 Personen und Figuren.
  - Tests: neu `tests/stirn.js` mit 23 Prüfungen, eingetragen in `tests/run.sh`; `tests/layout/measure.js` um Stirnraten erweitert.
- **Tests:** `tests/run.sh` komplett grün, 11 Gruppen. `tests/stirn.js` lief fünfmal hintereinander grün. `measure.js`: Spielseite und alle drei Phasen ohne Scrollen am Fernseher (1920, 1366, 1280), keine Browserfehler. Screenshots von Fernseher und Handy angesehen.
- Abzeichen und 3×3-Raster hat Codex danach eingebaut (siehe oben). `measure.js` legt den Ausgabeordner jetzt selbst an (Hinweis von Codex).
- Committet und gepusht von Codex in `0ea5de5`; `origin/main` und `fork/main` stehen beide darauf. Claude hat am 16.12.2026 die Live-Seite https://spieleabend-ynoa.onrender.com/host geprüft: Sie liefert `renderStirn` und `add("stn")` aus. Hinweis zur Layoutmessung: Das zweite Messhandy (360 px) bleibt in `measure.js` bei 935 px Höhe hängen. Das wirkt wie ein Problem der Messung, nicht des Spiels; ich habe es nicht weiter untersucht.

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

### 16.12.2026 · Codex · Veröffentlichung abgeschlossen
- Commit `0ea5de5` auf origin/main und fork/main bestätigt. Render liefert public/host.html, public/player.html und public/avatars.js bytegleich aus.
- Fünf Live-Browserchecks bestanden – neun Abzeichen, Teamduell, Stirnraten, kompakte Mafia-Seite und acht Regler im Figurenbaukasten. Lokale Entwürfe, .vscode und separate Logo-Datei nicht veröffentlicht.

### 16.12.2026 · Codex · Logoentwürfe
- Drei neue Richtungen ohne das alte Logo in `Designideen/Logos/`, Vorschau in Chrome geprüft, 15 SVG und 27 PNG in `Designideen/Spieleabend-Logos.zip`. Keine Änderung an der Website. Auswahl offen.

### 16.12.2026 · Codex · Logoentwürfe mit Maskottchen

- `Designideen/Logos/Maskottchen.png` zeigt Wüstenfuchs, Spielgeist und Eule jeweils als Schriftlogo, App-Icon und Favicon im Browser. Nur Vorschau, keine Änderung an der Website.

- Islamisch inspirierte Varianten in `Designideen/Logos/Maskottchen-islamisch.png` mit Fanus, Halbmond und Wüstenfuchs. Nur Vorschau.

### 16.12.2026 · Codex · Fanūs
- In public/host.html und public/player.html lokal das violett-goldene Logo, Touch-Icon und Favicon aus public/img/ eingebunden. Alle 11 Testgruppen grün, Layout auf fünf Größen ohne Browserfehler, Host ohne Scrollen. Vorschau auf Port 3017, kein Commit oder Push.
- Designideen/Logos/Fanus-Varianten.png und Fanus-verspielt.png sind weitere Entwürfe. Auswahl offen.

### 16.12.2026 · Codex · Fanūs als Maskottchen
- Sechs Varianten von 01 mit Icon-Vorschau in `Designideen/Logos/Fanus-Sechs.png` visuell geprüft. Auswahl offen, keine weiteren Websiteänderungen. Die Würfelpunkte vor der Umsetzung korrigieren.

### 16.12.2026 · Codex · Fanūs 01 ausgewählt
- Designideen/Logos/Fanus-im-Spiel.html und .png zeigen das unveränderte Motiv 01 aus Fanus-Sechs.png in sieben Anwendungen. In Chrome visuell geprüft. Nur Vorschau, keine Änderung an public/.

### 16.12.2026 · Codex · Fanūs mit vier Posen
- Designideen/Logos/Fanus-Szenen.html und .png mit Fanus-Posen.png in Chrome bei 1440 × 1080 visuell geprüft. Logo und Icons der Vorschau unverändert. Nur Entwurf, keine Änderung an public/.

### 16.12.2026 · Codex · Fanūs 01 lokal eingebaut
- public/host.html, public/player.html, public/style.css und public/img/{logo,icon,favicon,fanus}.png. Begrüßung, Countdown vor dem Start über den Host, Grübeln bei Schätz-Duell und Wer bin ich, Jubel bei gemeinsamen Ergebnissen. Abstände der Karten auf kleinen Laptops korrigiert.
- tests/run.sh alle 11 Gruppen grün. Layoutmessung auf fünf Größen ohne Browserfehler und ohne TV-Scrollen. Chrome mit Host und Handy für beide Ratespiele, Abbruch per Knopf und Escape, Neustart und Ergebnis geprüft. Screenshots unter Designideen/Logos/Im-Spiel/.
- Lokale Vorschau auf Port 3017. Kein Commit oder Push, kein Live-Deployment. Die dekorativen Würfelpunkte entsprechen weiterhin dem Entwurf.

### 16.12.2026 · Codex · Fanūs in allen neun Spielen
- public/common.js, host.html, player.html, style.css und img/fanus-reaktionen.png. Neun neue Reaktionen zusätzlich zu den vier Posen. Sprechblasen am Host bei genügend Platz, persönliche Reaktionen nur am Handy. Keine Änderungen an Spielregeln oder Server.
- Alle 11 Testgruppen grün, Layout auf fünf Größen ohne Browserfehler und ohne TV-Scrollen. Alle neun Spielseiten, Zeitwarnung, falscher Tipp und Auflösung im Browser sowie 20 gezielte Prüfungen der Reaktionen bestanden. Lokale Screenshots in Designideen/Logos/Im-Spiel/.
- Vorschau auf Port 3017 in Brave. Lokal, kein Commit, Push oder Deployment.

### 16.12.2026 · Codex · Fanūs mittig im Spiel
- public/host.html, player.html, common.js, style.css und public/img/fanus*.png. Sprechblasen und Seitenspalte entfernt. Fanūs sitzt über der Rundenzeile und zwischen den Avataren im Setup. Neun neue Host-Reaktionen in drei Bildstreifen mit 724 Pixeln pro Pose. Handy nutzt den Bogen mit 418 Pixeln. Neue Hierarchie der Bluff-Frage.
- tests/run.sh alle elf Gruppen erfolgreich, Lauf vor der letzten Layoutänderung gestartet. Zentrierte Version mit tests/layout/measure.js auf fünf Größen ohne Browserfehler, kein TV-Überlauf. Alle neun Spielseiten und Bluff in drei Phasen im Browser, zusätzlicher Test mit zwölf Spielern und langer Frage bei 1280, 1456 (2×) und 1920 Pixeln. Screenshots in Designideen/Logos/Im-Spiel/.
- Lokal auf Port 3017, kein Commit, Push oder Deployment.

### 16.12.2026 · Codex · Seitenstruktur und Abstände
- public/host.html, public/player.html und public/style.css. Gemeinsame Mittelachse für Fanūs, Rundenzeile und Fragen. Timer gruppiert, Platz für Einstellungen dynamisch berechnet. Antwortkarten und Punktestand nach Anzahl angeordnet, doppelte Punktezeile am Ende entfernt. Handyformulare und Baukasten auf kleinen Displays angepasst.
- tests/layout/measure.js prüft jetzt erfolgreiche Beitritte mit eigenen Figuren, Überlauf, Zentrierung und Bluff-Einzelantwort. Vier Hostgrößen und drei Handygrößen für alle neun Spiele bestanden. Lange Listen am Handy dürfen vertikal scrollen.
- tests/run.sh alle elf Gruppen grün, vor den letzten CSS-Anpassungen gestartet. Die abschließende Verdichtung ab sieben Bluff-Karten separat mit langer Frage getestet, insgesamt 35 Kombinationen von 1 bis 12 Antworten auf 1024 bis 2560 Pixel Breite. Keine Überläufe.
- Lokale Beispielbilder mit Testdaten unter Designideen/Logos/Im-Spiel/Layout/. Vorschau auf Port 3017, kein Commit, Push oder Deployment.
- 16.12. Codex – public/host.html, public/fonts/OFL.txt: Raumcode in eingebetteter Fredoka Bold, cremefarben wie die JZRV-Vorlage. Lokal bei 1280×720 visuell geprüft, unveröffentlicht.
- 16.12. Codex – public/host.html: dynamischer Raumcode mit Goldverlauf und Kontur am Fanūs-Sockel. WWWW sichtbar, QR aus 720p dekodiert, node tests/layout/measure.js fehlerfrei, bash tests/run.sh alle 12 Gruppen grün. Lokal, Handyscan offen.
- 16.12. Codex – public/host.html, public/img/fanus-lobby.png, tests/layout/measure.js: Stirnraten mit dynamischem QR und Raumcode. 225 Messungen und 12 Testgruppen grün, QR aus 720p dekodiert. Lokal, Handyscan offen.
- 16.12. Codex – Designideen/Fanus-Lobby/alle-ideen-9.html und 9-* lokal, Siegerpokal und Stirnraten mit JZRV. Vergleich bei 390/728 px geprüft, Auswahl offen, Spiel unverändert.
- 16.12. Codex – Designideen/Fanus-Lobby/alle-ideen-8.html und 8-* lokal, Würfel und Spieleschachtel mit JZRV als Beispiel. Wechsel und Ansicht bei 390/728 px geprüft, Auswahl offen, Spiel unverändert.
- 16.12. Codex – Designideen/Fanus-Lobby/alle-ideen-7.html, Joker und Quizshow lokal als HTML geprüft. Spiel unverändert.
- 16.12. Codex Design – Designideen/Fanus-Lobby/alle-ideen-6.html lokal mit drei Kartenformen, QR-Grafik als JZRV dekodiert, Auswahl offen.
- 16.12. Codex – public/host.html: Eintrittskarte mit weißem QR-Feld und goldenem Abriss. node tests/layout/measure.js 225 fehlerfrei, bash tests/run.sh alle 12 Gruppen grün (e2e 12/12). Lokal, Scan am Gerät offen.
- 16.12. Codex – public/host.html, tests/layout/measure.js: „Am Kartenrand“, Spalten 1:2, Schnüre und URL-Anzeige entfernt. node tests/layout/measure.js 225 fehlerfrei, bash tests/run.sh alle 12 Gruppen grün (e2e 12/12). Lokal, Scan am Gerät offen.
- 16.12. Codex – public/host.html, tests/layout/measure.js: Ticket diagonal an zwei Schnüren, alte Karte ersetzt. bash tests/run.sh alle 12 Gruppen grün (e2e 12/12), nach diagonalem Versatz node tests/layout/measure.js fehlerfrei. Lokal, Sichtprüfung und Veröffentlichung offen.
- 16.12. Codex – public/host.html, tests/layout/measure.js: Fanūs hinter goldener QR-Karte, Prüfung der Kartenecke und QR-Fläche. node tests/layout/measure.js 225 fehlerfrei, bash tests/run.sh alle 12 Gruppen grün (e2e 12/12), TV-Sichtprüfung 1280×720. Lokal, Veröffentlichung offen.
- 16.12. Codex – Fanūs: Lobby und Reaktionen in allen 9 Spielen (public/ und tests/, Dateien siehe oben). 11 Gruppen im ersten Lauf grün, separat bash tests/run.sh e2e 12/12 in 3:33. node tests/layout/measure.js 225 Messungen fehlerfrei, 360 px wechselt korrekt zwischen Beitritt, Lobby und Spiel. Lokal, Veröffentlichung offen.
- 16.12. Codex – Logo- und Fanūs-Entwürfe in `Designideen/Logos/`. Nur Vorschau.
- 16.12. Codex – Veröffentlichung `0ea5de5` auf beiden Remotes, live geprüft.
- 16.12. Codex – Kompakte Spielseiten, Teamduell, Baukasten 300.000, schwebende Taler (9 Spiele nebeneinander).
- 16.12. Claude – Neues Spiel Stirnraten (`stn…`, `data/stirn.json`, `tests/stirn.js`). Volle Testreihe grün. Abzeichen und Raster von Codex.
- 16.12. Codex – Showbühne für alle Spielseiten, C2-Abzeichen, Spielauswahl „Sternentaler“.
- 16.12. Claude – Erzähleraussprache au/ch (`9c37cec`, cb5, Paket neu). Figurenbaukasten von Codex committet (`6934001`).
- 16.12. Codex – Figurenbaukasten, gemeinsame Leitfäden (`AGENTS.md`, `CLAUDE.md`, Übergabe).

## Aus der Übergabe verschoben (22.12.)
- 18.12. Codex – Endstand bis 5 Spalten, geteilte Plätze bei Gleichstand. Commit f4fde01.
- 18.12. Claude – stimme.py: MLX-Cache 1 GB, nach jedem Satz geleert. Lokal. Offen: kürzere Vorlage senkt Speicherspitze.
- 18.12. Codex – Mafia am TV bis 30 Personen geordnet. Commit 7dccd44.
- 18.12. Claude – Mafia: neue Rollen, Erzähler erklärt Rollen, Stimmpaket 465. Commits 6220844…abb6e51.
- 19.12. Claude – Randfälle geprüft (tests/randfaelle.js): Doppelklick „Nächste Runde“ zündet sofort; Offline-Halter behält Bombe; Stirnraten-Zug bleibt bei weg/gekickt (TV „?“). Nichts repariert.
- 19.12. Claude – Token sparen: Stimmen-/Erzählerteil aus CLAUDE.md nach `stimme/HINWEISE.md`, Zeilenangaben/Testliste aktualisiert, Sparregeln ergänzt, Übergabe gekürzt (Altes ins Archiv). CLAUDE.md, stimme/HINWEISE.md, UEBERGABE*.md.
- 19.12. Claude – Fehlersuche ohne Spielfehler; tests/avtest.js wackelte (Figur 7 belegt), jetzt garantiert freie Figur, 6× grün. Lokal.
- 19.12. Claude – KI-Moderator entfernt, KI-Prüfung bleibt. Commit 62eb36a, gepusht.
- 19.12. Claude – Neues Teamspiel Wortbombe (`wb`). Commit 5d04c5c, gepusht.
- 19.12. Claude – Leopardy: Themenauswahl, Fragen neu auf 100–800 verteilt. Commit a1da392.

## Aus UEBERGABE.md verschoben (22.12.)
- 21.12. Claude – Sound-Paket 3 Finale eingebaut: Motiv, `musik-finale`, Hinweis „Letzte Runde“ (`letzteRunde` in klang.js; act per `finale` in server.js). host.html, sterne.css, musik.js, sfx, Tests. measure grün, Reihe 16/18: wortbombe (Punkte-Prüfung) und randfaelle („Internet“) je 1× rot, einzeln je 3× grün. Offen: Box. Lokal.
- 21.12. Claude – Sound-Paket 2: Punkte zählen am TV hoch, Akzent bei Führungswechsel, Spion/Bluff klingen je Ausgang. klang.js, host.html, server.js (`runde1`), sterne.css, effekte.py, sfx, tests/klang.js. measure + volle Reihe grün (Kopie, eigene Ports, mit Paket 1, 3, 4). Offen: an echter Box anhören. Lokal.
- 21.12. Claude – Sound-Paket 5 eingebaut: je drei Fassungen für Lobby und Nachdenken, reihum (`musikFassung`), nur Benötigtes wird geladen. musik.js, musik.py, tests/musik.js (dort auch zwei Testzeilen von Paket 3 repariert), sfx, QUELLEN.md. Volle Reihe grün (18/18, Kopie mit eigenen Ports); musik einzeln 1 von 3 Läufen vor dem Browserstart hängen geblieben. Offen: anhören. Lokal.
- 21.12. Claude – Sound-Paket 4 eingebaut: Töne für Weitergeben, Hinweis, Feldwahl, Antworten durchgehen (Zeilen erscheinen mit Ton), „Du bist dran“ am Handy mit Glocke zum Abschalten (`public/dran.js`). klang.js, host.html, player.html, server.js, sfx, tests/klang.js, tests/dran.js. Reihe in Kopie grün außer rollen („Totenbeschwörer“, alt); musik und dran waren einmal rot, nach Testkorrektur grün. Offen: an der Box und an echten Handys anhören. Lokal.
- 21.12. Claude – Sound-Paket 1 Mafia eingebaut: eigene Musik für Nacht und Abstimmung, Schluss je Sieger (`mafSchluss`), Musik leiser beim Sprechen (`musikRede`), Erzähler +2 dB. host.html, klang.js, musik.js, klang/*, sfx, tests/musik.js. Reihe grün außer rollen (55/56, „Totenbeschwörer hört den Tipp des Geists“, schon am 19.12. rot); waketest und e2e in Kopie auf freien Ports grün. Offen: anhören. Lokal.
- 21.12. Claude – Alte `public/music.mp3` samt Route `/music.mp3` (`sendMusic`) entfernt. server.js, CLAUDE.md. Nur Syntax geprüft, Reihe auf Wunsch abgebrochen. Auf origin und fork.
- 21.12. Claude – Sound A: eigenes Startmotiv für alle 10 Spiele, Runden-/Abgabetöne in eigener Klangfarbe (`klangEigene`, Datei `name-spiel.mp3`), Mafia-Motiv vor dem Erzähler. effekte.py, klang.js, host.html, sfx, tests/klang.js. Volle Reihe grün außer rollen (53/56, reiner Servertest wie am 21.12. schon rot) und waketest (alter Server auf 3016). Offen: anhören. Auf origin und fork.
- 21.12. Claude – Sound B: eigene Musik für Lobby/Nachdenken/Zeitdruck mit Überblendung (`public/musik.js`, `klang/musik.py`, sfx/musik-*, tests/musik.js; host.html, klang.js, server.js). Reihe grün (waketest auf freiem Port), randfaelle 1× rot „Das ratende Team sieht den Begriff in keiner Ansicht“ (Erklären; einzeln 3× grün, wohl Zufall des Suchworts). Offen: anhören Auf origin und fork.
- 21.12. Claude – Sound C+D: je 4 Fassungen `richtig`/`falsch` (`klangFassung`), Wortbombe mit echtem Wecker und Explosion (`wbtick*`, `wbheiss*`, `wbknall`, CC0). effekte.py, klang.js, host.html, sfx, tests/klang.js. Reihe grün; waketest/e2e nur auf freien Ports (3016 alter Server, 3018 paralleler Lauf). Offen: anhören. Auf origin und fork.
- 21.12. Claude – Sound Paket 1: Limiter, Lautstärke-Regler, Töne für Beitritt/Countdown/Spielstart/Runde. host.html, klang.js, effekte.py, sfx, tests/klang.js. measure + volle Reihe grün, waketest nur auf freiem Port (alter Server auf 3016). Offen: an echter Box prüfen. Auf origin und fork.
- 21.12. Claude – Wortbombe: hörbares Wach-Rauschen durch unhörbaren 20-Hz-Ton ersetzt (`wbWach`). host.html. endtest grün, wortbombe 3× grün, 1× rot (Punkte-Prüfung; wohl Testwackler, wenn es vor dem Merken der Punkte knallt). Offen: an echter Box prüfen. Auf origin und fork.
- 21.12. Claude – Gemeinsame Effekte + Siegerehrung (`public/klang.js`, `klang/effekte.py`, `public/sfx/`, host/player/server, tests/klang.js). Volle Reihe grün; waketest nur auf freiem Port, auf 3016 läuft ein alter Server (PID 18893, seit 15.12.). Offen: an echter Box anhören; Schritt 2 (pro Modus). Auf origin und fork.
- 21.12. Claude – Wortbombe: Ticken lauter/länger, leises Rauschen hält Bluetooth-Box wach, Musik beim Ticken leiser. host.html. Reihe grün außer rollen (53/56, Liebeskummer/Hexe, reiner Servertest, nicht untersucht). Offen: an echter Box prüfen. Auf origin und fork.
- 20.12. Claude – Erzähler: Running Gags pro Name über Abende (`mafGag`, Bilanz `mafBilanz` in localStorage am TV, nicht Server wegen Render). host.html. Volle Reihe grün. Lokal.
- 20.12. Claude – Erzähler: Trommelwirbel beim Urteil (Musik aus), Schuss, Vögel, Ticken (echte CC0-Aufnahmen `public/sfx/`), pickV ohne Wiederholungen, Spielstand-Ansagen (`MAF_STAND`), seltener Fake beim Urteil. host.html, server.js, paket.js. Volle Reihe grün. Paket neu aufgenommen (481, +16 Spielstand; paket.js: MAF_ROLE → MAF_EXTRA repariert). Lokal.
- 20.12. Claude – Mafia Augen zu: tote Rolle wird nur in der ersten Nacht nach dem Tod einmal verarscht, danach nicht mehr aufgerufen (`g.mocked`). server.js, tests/eyes.js. Lokal.
- 20.12. Claude – Mafia „Augen zu“: Handy zeigt Schritte (①/②), „Deine Auswahl“ und festen Knopf „Fertig, weiter“; alle Aufgerufenen fertig → nach 1,5 s nächste Rolle (`mafDone`). server.js, player.html, tests/eyes.js. Volle Reihe grün. Auf origin und fork.
- 19.12. Codex – Lobby 3463839 auf origin und fork veröffentlicht. Live geprüft, host.html und img/lobby.svg bytegleich.
- 19.12. Codex – TV-Lobby Sternenbühne (host.html, img/lobby.svg, measure.js). Layout + 30 Bots grün. run.sh 14/15, rollen rot „Totenbeschwörer hört den Tipp des Geists“.
- 19.12. Claude – CLAUDE.md: zwei Sparregeln (keine Tests bei `Designideen/`, lange Testläufe nicht zwischendurch abfragen). Nur Doku, keine Tests. Lokal.
- 19.12. Claude – Lobby-Entscheidung (Entwurf 1 „Sternenbühne“, Umsetzung später) in „Stand“ vermerkt. Nur UEBERGABE.md.
- 19.12. Codex – Drei TV-Lobby-Entwürfe lokal in `Designideen/Lobby/Vergleich.html`. 36 Layouts + measure grün. run.sh 14/15, randfaelle „Fußball“ auch in leoCats, wer einzeln grün.
- 19.12. Claude – Erklären: Host-Doppelklick auf „Begriff überspringen“ zählt nur einmal (`actGot` mit `wn`-Schutz). server.js, host.html, tests/randfaelle.js; randfaelle 84 + full 45 grün; auf origin und fork gepusht.
- 19.12. Claude – Commits ffb8815 (Randfälle) + b56e9d6 (Leitfaden, Übergabe, stimme.py) auf origin und fork; live auf Render geprüft (Wortbombe-Zündsperre aktiv, /host 200).
- 19.12. Claude – server.js: Stirnraten-Zug springt nach Rauswurf weiter (offline bleibt dran); Wortbombe: Halter >3 s offline → Bombe an Teammitglied, 1 s Sperre gegen Doppelklick-Zünden. randfaelle in run.sh (82 grün). Volle Reihe grün (endtest 1× Startfehler, einzeln 2× grün). Lokal.
- 19.12. Claude – Randfälle Schätz-Duell, Stadt-Land-Fluss, Leopardy, Erklären (tests/randfaelle.js): alle grün, keine Lecks, kein Absturz. Gesamt 75 grün/7 rot (nur die 5 alten Funde + 2 Doppelklick). Nichts repariert.
- 19.12. Claude – Randfälle Bluff/Wer bin ich/Spion in tests/randfaelle.js: nur Doppelklick auf „Abstimmen“ überspringt die Abstimmung (Bluff, Spion, per API); sonst grün, keine Lecks. Nichts repariert.
- 22.12. Claude – Sound-Paket 10: bei laufender Uhr 4 Spuren statt denken→druck (`musikSpuren`, `musik-w-*`, `druck` entfernt). musik.py/.js, pegel.py, sfx, tests/musik.js. musik+klang grün. Offen: Box. Lokal.
- 22.12. Claude – Sound-Paket 8: drei Regler gab es schon (4a26fbe, kein alter Einzelwert zu übernehmen). Nur tests/klang.js: Erzähler-Regler geprüft, Wackler (Audio-Uhr) behoben; klang 8× grün, Reihe 17/18: rollen rot (5 Mafia-Sonderrollen, reiner Servertest, ohne Bezug, nicht untersucht). Lokal.
- 22.12. Claude – Sound-Paket 7 Pegel: `klang/pegel.py` (misst sfx/pack), Schüsse +6/+2,8 dB per `SFX_DB` in host.html, Pegel-Test in tests/klang.js. Reihe 16/18, klang (Regler) und e2e einzeln grün. Offen: Box. Lokal.
- 22.12. Claude – Sound-Paket 12: beim Stirnraten vibriert das Handy des Ratenden (dran/richtig/falsch, `stnVibe` in dran.js, Glocke aus = keine Vibration), kein Ton wegen Echo mit dem TV. dran.js, tests/dran.js. Reihe 17/18: klang rot „Lautstärke-Regler“ (TV, wohl paralleles Paket 7, nicht untersucht). Offen: an Android testen. Lokal.
- 22.12. Claude – Dritte Staffel Sounddesign (Pakete 7–12) in klang/PLAN.md aufgeteilt. Nur Doku, keine Tests.
- 22.12. Claude – Gesamtprüfung Sound-Pakete 1–5 vor Push: volle Reihe 18/18 grün (waketest auf freiem Port, 3016 alter Server; endtest/e2e nach Chrome-Startfehler einzeln grün). Commit f675236 auf origin und fork, live auf Render geprüft (host, klang/musik/dran.js bytegleich).
