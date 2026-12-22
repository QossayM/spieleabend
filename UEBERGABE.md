# Projektübergabe

Kurz halten: höchstens etwa 50 Zeilen. Im Verlauf eine Zeile pro Aufgabe (unter ~200 Zeichen). Ältere Einträge kommen nach `UEBERGABE-ARCHIV.md`; das wird nur bei Bedarf gelesen.

## In Arbeit

## Stand und offene Punkte
- **Remote/live:** `origin/main` und `fork/main` mit Sound-Paketen A–D (21.12.).
- **Entwürfe:** `Designideen/` ist lokal und gehört nicht ins Repo; Auswahl teils offen (u. a. `Designideen/TV-Spiel/`).
- **Mac-Stimme:** Qwen3 + Vorlage `bruder` (`q3`), Paket `public/pack/` 481 Stücke. Mac-App nach Slang-Änderung: `stimme/App-einrichten.command`. Details: `stimme/HINWEISE.md`.

- **Sounddesign, zweite Staffel:** sechs Pakete für eigene Chats, Beschreibung in `klang/PLAN.md`. 1 Mafia-Atmosphäre: eingebaut. 2 Punkte/Auflösungen: eingebaut. 3 Finale, 4 stumme Momente, 5 Musikvarianten: eingebaut. 6 Probe an der Box: offen.

## Verlauf (neueste oben, Langfassung im Archiv)
- 22.12. Claude – Gesamtprüfung Sound-Pakete 1–5 vor Push: volle Reihe 18/18 grün (waketest auf freiem Port, 3016 alter Server; endtest/e2e nach Chrome-Startfehler einzeln grün). Noch nicht committet.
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
- 19.12. Claude – Randfälle geprüft (tests/randfaelle.js): Doppelklick „Nächste Runde“ zündet sofort; Offline-Halter behält Bombe; Stirnraten-Zug bleibt bei weg/gekickt (TV „?“). Nichts repariert.
- 19.12. Claude – Token sparen: Stimmen-/Erzählerteil aus CLAUDE.md nach `stimme/HINWEISE.md`, Zeilenangaben/Testliste aktualisiert, Sparregeln ergänzt, Übergabe gekürzt (Altes ins Archiv). CLAUDE.md, stimme/HINWEISE.md, UEBERGABE*.md.
- 19.12. Claude – Fehlersuche ohne Spielfehler; tests/avtest.js wackelte (Figur 7 belegt), jetzt garantiert freie Figur, 6× grün. Lokal.
- 19.12. Claude – KI-Moderator entfernt, KI-Prüfung bleibt. Commit 62eb36a, gepusht.
- 19.12. Claude – Neues Teamspiel Wortbombe (`wb`). Commit 5d04c5c, gepusht.
- 19.12. Claude – Leopardy: Themenauswahl, Fragen neu auf 100–800 verteilt. Commit a1da392.
- 18.12. Codex – Endstand bis 5 Spalten, geteilte Plätze bei Gleichstand. Commit f4fde01.
- 18.12. Claude – stimme.py: MLX-Cache 1 GB, nach jedem Satz geleert. Lokal. Offen: kürzere Vorlage senkt Speicherspitze.
- 18.12. Codex – Mafia am TV bis 30 Personen geordnet. Commit 7dccd44.
- 18.12. Claude – Mafia: neue Rollen, Erzähler erklärt Rollen, Stimmpaket 465. Commits 6220844…abb6e51.
