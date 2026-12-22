# Projektübergabe

Kurz halten: höchstens etwa 50 Zeilen. Im Verlauf eine Zeile pro Aufgabe (unter ~200 Zeichen). Ältere Einträge kommen nach `UEBERGABE-ARCHIV.md`; das wird nur bei Bedarf gelesen.

## In Arbeit

## Stand und offene Punkte
- **Remote/live:** `origin/main` und `fork/main` mit Visuell-Paketen 1–7, 9, 10 (23.12.).
- **Entwürfe:** `Designideen/` ist lokal und gehört nicht ins Repo.
- **TV-Spiel-Linie (Visuell-Paket 2, 22.12.):** Nutzer wählt Entwurf **A „Sternenbühne“** aus `Designideen/TV-Spiel/Vergleich.html` (dunkle Nachtbühne, Sterne, Gold, wie Live-Lobby); B „Spielkarten“ verworfen.
- **Mac-Stimme:** Qwen3 + Vorlage `bruder` (`q3`), Paket `public/pack/` 481 Stücke. Mac-App nach Slang-Änderung: `stimme/App-einrichten.command`. Details: `stimme/HINWEISE.md`.

- **Idee für später (vom Nutzer gewählt, 22.12.):** Turnier über den ganzen Abend: Gesamtwertung über alle Spiele, Titel am Ende (z. B. „Bester Lügner“), Rückblick mit Highlights + teilbares Bild. Noch nicht geplant, erst ausarbeiten.
- **Visuelle Linie:** Plan in `visuell/PLAN.md` (Pakete 1–21, je eigener Thread). Gestaltung führt immer ein Codex-Agent.
- **Sounddesign:** Staffeln 1–3 live, vom Nutzer an Box/Handys angehört (22.12.): passt. Vierte Staffel 13 Nachtmodus, 14 schneller laden, 15 Stille vor Auflösungen in `klang/PLAN.md`, offen, nacheinander.

## Verlauf (neueste oben, Langfassung im Archiv)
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
- 22.12. Claude – Sound-Paket 10: bei laufender Uhr 4 Spuren statt denken→druck (`musikSpuren`, `musik-w-*`, `druck` entfernt). musik.py/.js, pegel.py, sfx, tests/musik.js. musik+klang grün. Offen: Box. Lokal.
- 22.12. Claude – Sound-Paket 8: drei Regler gab es schon (4a26fbe, kein alter Einzelwert zu übernehmen). Nur tests/klang.js: Erzähler-Regler geprüft, Wackler (Audio-Uhr) behoben; klang 8× grün, Reihe 17/18: rollen rot (5 Mafia-Sonderrollen, reiner Servertest, ohne Bezug, nicht untersucht). Lokal.
- 22.12. Claude – Sound-Paket 7 Pegel: `klang/pegel.py` (misst sfx/pack), Schüsse +6/+2,8 dB per `SFX_DB` in host.html, Pegel-Test in tests/klang.js. Reihe 16/18, klang (Regler) und e2e einzeln grün. Offen: Box. Lokal.
- 22.12. Claude – Sound-Paket 12: beim Stirnraten vibriert das Handy des Ratenden (dran/richtig/falsch, `stnVibe` in dran.js, Glocke aus = keine Vibration), kein Ton wegen Echo mit dem TV. dran.js, tests/dran.js. Reihe 17/18: klang rot „Lautstärke-Regler“ (TV, wohl paralleles Paket 7, nicht untersucht). Offen: an Android testen. Lokal.
- 22.12. Claude – Dritte Staffel Sounddesign (Pakete 7–12) in klang/PLAN.md aufgeteilt. Nur Doku, keine Tests.
- 22.12. Claude – Gesamtprüfung Sound-Pakete 1–5 vor Push: volle Reihe 18/18 grün (waketest auf freiem Port, 3016 alter Server; endtest/e2e nach Chrome-Startfehler einzeln grün). Commit f675236 auf origin und fork, live auf Render geprüft (host, klang/musik/dran.js bytegleich).
