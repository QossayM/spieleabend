# Projektübergabe

## In Arbeit

Derzeit keine eingetragenen Aufgaben.

## Stand und offene Punkte

Stand 16.12.2026 vor dem Push. Für den aktuellen Stand beide Remote-Branches und die Live-Seite prüfen.

- Lokal enthält `main` im Commit `6934001` sowohl den Figurenbaukasten als auch die Spielauswahl C2 „Sternentaler“. Die Commit-Nachricht nennt nur den Baukasten.
- Lokale Vorschau bei der Prüfung unter http://localhost:3016/host mit C2. Der reguläre Start über `node server.js` nutzt standardmäßig Port 3000.
- `origin/main` und `fork/main` standen beide auf `9c37cec`. Render bezieht den Stand aus `fork/main`. https://spieleabend-ynoa.onrender.com/host lieferte noch die alte Spielauswahl.
- Die Veröffentlichung von Figuren, C2 und gemeinsamer Dokumentation auf beiden Repositories wurde ausdrücklich freigegeben. Vor einem Push Remote-Stand und ausgehende Commits prüfen. Nach dem Deployment auf der Live-Seite acht Abzeichen (`.gmini .medal`) und den Baukasten am Handy kontrollieren.
- `Designideen/` enthält lokale, unversionierte Vorschauen. Die Website benötigt diese Dateien nicht.
- Vollständige Testsuite (`tests/run.sh`, alle 10) lief am 16.12.2026 durch Claude auf dem Stand von `6934001` grün, unmittelbar vor diesem Commit.
- Mac-Stimme: Die App unter `~/.spieleabend-stimme/app/` läuft mit der stimme.py aus `9c37cec`, Kennung `cb5`. Das Paket `public/pack/` passt dazu. `fork/main` steht auf `9c37cec`. Ob Render das schon ausgeliefert hat, hat Claude nicht geprüft.

## Verlauf

### 16.12.2026 · Claude · Erzähleraussprache und Commit der Figuren
- `stimme/stimme.py`, `public/pack/`, `CLAUDE.md` – „au“ wird intern als „auw“ geschrieben, „ch“ nach i, e, ä, ö, ü, r, n und l als „hch“. Grund: Die arabische Einstellung las „Augen“ oft als „Ogen“ und „nicht“ als „nikt“. In Messungen mit Lauterkennung stieg die Trefferquote bei au von etwa 70 % auf etwa 92 % und bei ch von etwa 61 % auf etwa 71 %. Getestet, aber nicht übernommen: andere Schreibweisen für eu und euch (keine half; „euch“ klingt weiter oft wie „oisch“), für p (stimmt schon zu 90 %) und „ch“ nur im Wortinneren (schwankend). Kennung `cb5`, 298 Paketaufnahmen neu. Tests narrsync, tag, endtest, e2e grün. Commit `9c37cec` ist auf origin und fork gepusht. Stimmen-App neu gestartet und verbunden.
- Auf Wunsch des Nutzers die Arbeit von Codex committet: Commit `6934001` mit `public/avatars.js`, `public/host.html`, `public/player.html`, `server.js` und `tests/avtest.js`. Davor lief die volle Testsuite grün. Der Commit ist nur lokal, noch nicht gepusht.
- Offen: Push von `6934001` braucht Freigabe.

### 16.12.2026 · Codex · Figuren und Spielauswahl
- `public/avatars.js`, `public/player.html`, `server.js`, `tests/avtest.js` – 30 Vorlagen und frei kombinierbare Figuren. 14 Figurentests bestanden. Beitritt und eigene Figur im Schätz-Duell auf Host und Handy geprüft.
- `public/host.html` – C2 mit runden Spielsymbolen. Alle acht Spieleinstellungen im Browser geöffnet und Lobby bei fünf Bildschirmgrößen mit zwei Bots geprüft. Layoutmessung ohne Browserfehler. Vor dem Dokumentationscommit bestanden die Testgruppen roles, mafia, eyes, narrsync, tag, full, avtest und waketest. Die beiden Erzähler-Browsertests liefen noch.
- `AGENTS.md`, `CLAUDE.md`, `UEBERGABE.md` – gemeinsame Arbeitsweise eingerichtet. Lokale und öffentliche Host-Antworten auf `GAME_MEDALS` geprüft. Die drei Leitfäden sind Teil des Dokumentationscommits.
