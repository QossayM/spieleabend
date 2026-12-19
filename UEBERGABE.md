# Projektübergabe

Kurz halten: höchstens etwa 50 Zeilen. Im Verlauf eine Zeile pro Aufgabe. Ältere Einträge kommen nach `UEBERGABE-ARCHIV.md`; das wird nur bei Bedarf gelesen.

## In Arbeit

## Stand und offene Punkte
- **Remote/live:** `origin/main` und `fork/main` stehen auf `0ea5de5`. Enthalten sind Stirnraten, Teamduell, kompakte Spielseiten und der Figurenbaukasten mit 300.000 Kombinationen. Render liefert das aus, live geprüft von Codex und Claude.
- **Lokal unveröffentlicht (Codex):** Fanūs als Logo, Icons und Maskottchen mit Reaktionen in allen 9 Spielen, dazu Seitenstruktur und Abstände. Betroffen sind `public/host.html`, `player.html`, `common.js`, `style.css`, `public/img/` (logo, icon, favicon, fanus*), `tests/layout/measure.js`, `tests/run.sh` und `tests/fanus.js`. Vorschau auf Port 3017. Noch kein Commit.
- **Entwürfe:** `Designideen/` (Logos, Teams, Spielseiten, Neun Karten) ist lokal und gehört nicht ins Repo. Die Auswahl dort ist teilweise offen.
- **Mac-Stimme:** Qwen3 + Vorlage `bruder` (erste VoiceDesign-Version, Kennung ea12aa184a, `q3`), Paket `public/pack/` (440) passt dazu. Mac-App braucht einmal Doppelklick auf `stimme/App-einrichten.command`.

## Verlauf (neueste oben, Details im Archiv)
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
