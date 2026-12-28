# Projektübergabe

Kurz halten: höchstens etwa 50 Zeilen. Im Verlauf eine Zeile pro Aufgabe (unter ~200 Zeichen). Ältere Einträge kommen nach `UEBERGABE-ARCHIV.md`; das wird nur bei Bedarf gelesen.

## In Arbeit

## Stand und offene Punkte
- **Remote/live (28.12. geprüft):** Code = 93c7161 auf `origin/main`, `fork/main` und Render (Handyseite identisch).
- **Offen, Test durch den Nutzer:** Probepartie mit echten Handys und Box (Mafia: Auswahl, Mujahid, „Augen auf“/Vögel, Spielende, Hexensatz); Visuell 5–20 an echten Geräten.
- **Offen, Bau:** Sound 13 (Nachtmodus) und 14 (schneller laden). Ungeklärt: Höchstzeit Wortbombe; Handys decken nach 45 s auf, auch wenn der Erzähler noch spricht.
- **Entwürfe:** `Designideen/` ist lokal und gehört nicht ins Repo.
- **TV-Spiel-Linie (Visuell-Paket 2, 22.12.):** Nutzer wählt Entwurf **A „Sternenbühne“** aus `Designideen/TV-Spiel/Vergleich.html` (dunkle Nachtbühne, Sterne, Gold, wie Live-Lobby); B „Spielkarten“ verworfen.
- **Mac-Stimme:** Qwen3 + Vorlage `bruder` (`q3`), Paket `public/pack/` 481 Stücke. Mac-App nach Slang-Änderung: `stimme/App-einrichten.command`. Details: `stimme/HINWEISE.md`.

- **Idee für später (vom Nutzer gewählt, 22.12.):** Turnier über den ganzen Abend: Gesamtwertung über alle Spiele, Titel am Ende (z. B. „Bester Lügner“), Rückblick mit Highlights + teilbares Bild. Noch nicht geplant, erst ausarbeiten.
- **Visuelle Linie:** Plan in `visuell/PLAN.md` (Pakete 1–21, je eigener Thread). Gestaltung führt immer ein Codex-Agent.
- **Sounddesign:** Staffeln 1–3 live, vom Nutzer an Box/Handys angehört (22.12.): passt. Vierte Staffel 13 Nachtmodus, 14 schneller laden, 15 Stille vor Auflösungen eingebaut (lokal, 23.12.); 13, 14 offen.

## Verlauf (neueste oben, Langfassung im Archiv)
- 28.12. Claude+Codex – Einbau Visuell 21 A „Sternenpodest“ (Lobby, Spielwahl, Einstieg, Podest, Handy-Platz): host/player.html, common.js, style/sterne.css, tests/klang.js, measure.js. measure grün, volle Reihe 21/23 (mafia, passt unter Last rot, einzeln grün). Lokal. Offen: echte Geräte.
- 28.12. Claude+Codex – Visuell 21 Entwurf (Codex): `Designideen/Visuell/Paket-21/` nur A „Sternenpodest“ (Podest mit Krone, Handy eigener Platz), 24 PNG. Keine Tests. Offen: Freigabe durch Nutzer, dann Einbau.
- 27.12. Claude – Mafia am Handy: angetippter Name ist markiert, Bestätigen ohne Halten (player.html, style.css, mafwahl). Volle Reihe + measure mafia grün (rollen/randfaelle je 1 Wackler, allein grün). Gepusht.
- 27.12. Claude+Codex – Mafia: Rollen ohne mögliche Aufgabe werden nicht mehr aufgerufen (`mafSteps`/`mafStep`: Kugel/Tränke/Geist weg, keine Toten, Heiltrank ohne Opfer), unpassende Erzählersätze fallen weg (`mafUnpassendFuer`). server.js, host/player.html, mafzufall, mafbild. Alle 23 Gruppen grün. Lokal. Offen: Hexensatz „Der Kessel blubbert.“ fehlt im Stimmpaket, anhören.
- 27.12. Claude – Mafia vollständig auf Spielfehler geprüft (neu: mafzufall = Zufallspartien nachgerechnet, mafbild = Bildschirme/Erzählertexte). Behoben in server.js/host.html: letzter Schuss doppelt angesagt, „Verzichten“, Verrat vor der Ansage (Punkte, Bürgermeister, Rollenwechsel, Aufstellung), zwei Narren, Rauswurf (`mafRauswurf`), Hexe/Geist in der Nacht, „Keiner ist raus“, Mujahid statt Vigilante. Alle 23 Gruppen grün. Lokal. Offen: Box, echte Handys.
- 27.12. Claude+Codex – Einbau Visuell 20 Mafia A „Über den Dächern“ (TV-Bühne `.maf-tv`, Handy außen für alle Rollen gleich, `img/mafia.svg`). host/player.html, common/style/sterne, server.js (`g.open`, `wach`), neu tests/mafwahl.js + tests/layout/mafia.js. measure grün, Reihe 20/21 (stirn unter Last 1× rot, einzeln 3× grün, ohne Bezug). Lokal. Offen: echte Handys, Box.
- 27.12. Claude – Alle Spiele auf Unpassendes geprüft (neuer Test passt): Schätz-Duell wertete Zahlen als Jahr (`schJahr`), „ca.“ vor der Lösung, `.vorn`-Kollision (TV scrollte), Einzahl/Texte. server.js, common/style, host/player, tests. Gruppen grün; measure nur an der Mafia-Rollenseite rot (Paket 20 im Umbau). Lokal.
- 27.12. Claude – Mafia Ton/Erzähler: Tagesmusik erst mit „Augen auf“, Schlussmusik erst mit dem Sieger (`mafTonStand`), Browserstimme deckt nach Trommel/Gruß auf. host/player.html, musik.js, neuer Test mafton. Betroffene Gruppen grün. Lokal. Offen: an der Box anhören.
- 27.12. Claude+Codex – Visuell 20 Mafia Entwürfe (Codex): `Designideen/Visuell/Paket-20/` A „Über den Dächern“/B „Turmuhr“, 56 PNG. Gewählt (Codex-Empfehlung, auf Wunsch): A, Sonderrollen mit gleichem zweitem Schritt für alle. Keine Tests. Offen: Einbau, Sonderrollen-Entwurf.
- 27.12. Claude+Codex – Mafia-Entwürfe in `Designideen/Visuell/Paket-20/`, 56 PNGs. A „Über den Dächern“ empfohlen, B „Turmuhr“. Keine Spieltests. Offen: Wahl und Sonderrollen.
- 27.12. Claude – Mafia-Morgen: Vögel erst nach „Augen auf“ (`<wach>`, `pauseVor`), 1,8 s Nacht davor, 2 s danach. host.html, tests/klang.js. klang/narrsync/eyes grün. Lokal. Offen: an der Box anhören.
- 23.12. Claude – Aufräumen: ✓ für Visuell 14–16 in visuell/PLAN.md, Worktrees v1416/v1719 und Zweige entfernt (Code = main). Nur Doku, keine Tests. Lokal.
- 23.12. Claude – Einbau Visuell 17–19 (spy Ortsakte, stn Doppelliste, wb Am Zug) im Worktree `../Spieleabend-v1719` (als 70323f7 auf main, gepusht und live geprüft, mit 14–16 als e60946b): host/player.html, style.css, common.js (`wbBombe`, wb `boom` in `AUFL`), measure.js (Spion halten). measure + Gruppen + randfaelle + Reihe 18/18 grün. Offen: echte Geräte.
- 23.12. Claude – Einbau Visuell 14–16 (slf Fahrkarte, blf Doppelreihe, who Rampenlicht) im Worktree `../Spieleabend-v1416` (Zweig visuell-14-16, nicht committet); 11–13 vorher als b5453f4 committet. host/player.html, style.css, klang.js (slf in KLANG_AUFL), tests/klang.js. measure grün, Reihe 17/18 (wortbombe wackelig, einzeln grün).
- 23.12. Claude+Codex – Visuell 17–19 Entwürfe (Codex): `Designideen/Visuell/Paket-17-19/` spy A Ortsakte/B Register, stn A Kartenrunde/B Doppelliste, wb A Am Zug/B Wort im Licht, 56 PNG. Gewählt (Codex, auf Wunsch): spy A (halten, loslassen, verdeckt bestätigen), stn B (Person am Zug oben), wb A (TV nur geprüfte Person). Keine Tests. Offen: Einbau im Worktree (Paket 8 fertig: Platzhalter durch `auflEmpfang`/`.aufl-*` ersetzen, wb `boom` in `AUFL`).
- 23.12. Claude – Einbau Visuell 11–13 (sch A, leo B, act A): Spielzeichen im TV-Kopf, „x von n Tipps“, Leopardy-Zeilenbrett + Seitenbühne, Feldwahl mit Bestätigung am Handy, act-Karte in der Spielansicht (Halten), act in `AUFL`. host/player.html, style.css, common.js, tests/layout/measure.js (Seitenbühne, neuer Zustand Pantomime). Gruppen + measure + Reihe 18/18 grün. Lokal, nicht committet. Offen: echte Geräte.
- 23.12. Claude+Codex – Visuell 14–16 Entwürfe (Codex): `Designideen/Visuell/Paket-14-16/` slf A Fahrkarte/B Fahrplan, blf A Doppelreihe/B Leseliste, who A Rampenlicht/B Notizbuch, 58 PNG. Gewählt: slf A, blf A (Tipp mit Taste bestätigen), who A, keine Figurenrunde. Keine Tests. Offen: Einbau im Worktree (Paket 8 fertig; nach oder abgestimmt mit Einbau 11–13).
- 23.12. Claude – Commit (ohne Push): Visuell 8 + Sound 15, Handy einheitlich (altImRahmen), Doku. Volle Reihe auf Wunsch abgebrochen; letzter Lauf 17/18 (rollen, ohne Bezug), Syntax ok.
- 23.12. Claude+Codex – Visuell 11–13 Entwürfe (Codex): `Designideen/Visuell/Paket-11-13/` A „Mitte frei“, B „Seitenbühne“, 36 PNG, Paket 8 als Platzhalter. Gewählt (Codex, README): sch A, leo B (Feldwahl mit Bestätigung), act A. Keine Tests. Offen: Einbau im Worktree.
- 23.12. Claude+Codex – Visuell 8 „Goldener Zeiger“ + Sound 15: `auflEmpfang` (common.js) hält TV+Handy 450 ms (spannung→enthuellung→punkte), Ton frei; `.aufl-*` in style.css (Codex). measure grün, Reihe 17/18 (rollen Totenbeschwörer, ohne Bezug). Lokal.
- 23.12. Claude – Handy einheitlich: alte Ansichten im neuen Rahmen (`altImRahmen`), Regeltafel am Handy folgt `V.schritt`, EINSPRUCH ohne Wortbruch, Platzhalter. player.html, style.css. measure + Reihe 18/18 grün. Lokal. Plan Wellen E/F1–F3 an Nutzer gegeben.
- 23.12. Claude – Sichtprüfung Visuell 5/6/9/10 (TV 1920, Handy 390): measure, Audit kurz, eigenes Skript (Einstieg, Probe, Warten, Karte offen, Ende) ohne Überlauf/JS-Fehler. Offen: Rundenlicht nur per Test, echte Geräte.
- 23.12. Claude – Commit + Push Visuell-Pakete 5, 6, 7, 9, 10 auf origin und fork (volle Reihe 18/18 vom 22.12. auf unverändertem Stand, Syntax ok).
