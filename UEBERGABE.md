# Projektübergabe

Kurz halten: höchstens etwa 50 Zeilen. Im Verlauf eine Zeile pro Aufgabe (unter ~200 Zeichen). Ältere Einträge kommen nach `UEBERGABE-ARCHIV.md`; das wird nur bei Bedarf gelesen.

## In Arbeit

## Stand und offene Punkte
- **Remote/live:** `origin/main` und `fork/main` mit Visuell-Paketen 1–19 (23.12., 70323f7), live auf Render geprüft. Worktrees `../Spieleabend-v1416`/`-v1719` können weg.
- **Entwürfe:** `Designideen/` ist lokal und gehört nicht ins Repo.
- **TV-Spiel-Linie (Visuell-Paket 2, 22.12.):** Nutzer wählt Entwurf **A „Sternenbühne“** aus `Designideen/TV-Spiel/Vergleich.html` (dunkle Nachtbühne, Sterne, Gold, wie Live-Lobby); B „Spielkarten“ verworfen.
- **Mac-Stimme:** Qwen3 + Vorlage `bruder` (`q3`), Paket `public/pack/` 481 Stücke. Mac-App nach Slang-Änderung: `stimme/App-einrichten.command`. Details: `stimme/HINWEISE.md`.

- **Idee für später (vom Nutzer gewählt, 22.12.):** Turnier über den ganzen Abend: Gesamtwertung über alle Spiele, Titel am Ende (z. B. „Bester Lügner“), Rückblick mit Highlights + teilbares Bild. Noch nicht geplant, erst ausarbeiten.
- **Visuelle Linie:** Plan in `visuell/PLAN.md` (Pakete 1–21, je eigener Thread). Gestaltung führt immer ein Codex-Agent.
- **Sounddesign:** Staffeln 1–3 live, vom Nutzer an Box/Handys angehört (22.12.): passt. Vierte Staffel 13 Nachtmodus, 14 schneller laden, 15 Stille vor Auflösungen eingebaut (lokal, 23.12.); 13, 14 offen.

## Verlauf (neueste oben, Langfassung im Archiv)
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
- 22.12. Claude – Sound-Paket 9: Reaktionen 👏😂😱🥁 vom Handy (nur Lobby/Auflösung/Ende, nie Spion/Mafia; 3 s Sperre, max. 3), TV Ton + Emoji. server.js, player/host.html, klang.js, effekte.py, sfx, tests/klang.js. measure + Reihe 18/18 grün. Offen: Box/Handy. Lokal.
- 22.12. Claude – Gesamtprüfung Pakete 7, 8, 10–12: volle Reihe 18/18 grün, Syntax ok. Paket 9 danach fertig (siehe oben). Lokal, nicht committet.
- 22.12. Claude – Sound-Paket 11: Motiv pro Figur `sig1–30` bei Beitritt, Führungswechsel, Sieg (nie Spion/Mafia/Teams). effekte.py, klang.js, sfx, QUELLEN, tests/klang.js. klang 81/81 grün. Offen: Box. Lokal.
