# Spieleabend – Projektleitfaden für Claude und Codex

## Zusammenarbeit
- Zu Beginn `UEBERGABE.md`, `git status -sb` und `git log -3 --oneline` prüfen. Bei Widersprüchen zählen die aktuellen Dateien und Git. Auch unversionierte Dateien beachten.
- Vor Bearbeitungen in der Übergabe kurz Aufgabe, Bearbeiter und betroffene Dateien unter „In Arbeit“ eintragen. Bei Überschneidungen erst abstimmen. Vor dem Schreiben Änderungen erneut prüfen und fremde Arbeit erhalten.
- Zum Abschluss den eigenen Eintrag in „Verlauf“ verschieben. Datum, Dateien, Ergebnis, tatsächlich ausgeführte Tests und offene Punkte festhalten. Andere Einträge erhalten. Keine Schlüssel oder privaten Daten eintragen.
- **Sparsam arbeiten, wegen des Token-Limits des Nutzers:**
  - Große Dateien (`host.html`, `server.js`, `player.html`) nie ganz lesen, nur gezielt mit `rg` oder Zeilenbereichen.
  - Screenshots und Bilder nur nach Layoutänderungen ansehen: eine Fernseher- und eine Handygröße. Den Rest prüft `measure.js` als Text.
  - Entwürfe nur auf Wunsch, höchstens zwei Varianten. Bei Unklarheit kurz fragen, statt mehrere Varianten zu bauen.
  - Tests: während der Arbeit nur die betroffenen Gruppen (`tests/run.sh stirn`), die volle Reihe einmal am Ende.
  - Übergabe-Einträge höchstens drei Zeilen, im Verlauf eine Zeile pro Aufgabe. Die Datei unter etwa 50 Zeilen halten, Altes nach `UEBERGABE-ARCHIV.md` verschieben.
  - Für jede neue Aufgabe einen neuen Chat beginnen.
- Lokale Vorschau, Commit, Push und geprüften Live-Stand getrennt angeben. Bei Veröffentlichungen das Deployment am Live-Host prüfen. Commit und Push jeweils nur mit ausdrücklicher Freigabe.


Deutsches Partyspiel im Browser. Ein Laptop/TV zeigt `/host`, alle anderen spielen am Handy (`/`, QR-Code).
Node ohne Pakete (`node server.js`, Node 18+). Live auf Render (free plan, `render.yaml`), Deploy beim Push auf `main`.
Antworten, Kommentare, UI-Texte und Commit-Messages: Deutsch.

## Dateien (nur gezielt lesen, mit grep/Zeilenbereich statt ganz)
- `server.js` (~1600 Z.): Räume, Spiellogik, `view(r, me, host)` (was jeder Client sieht), Routen.
  Spiele über Präfixe: `sch` Schätz-Duell, `leo` Leopardy, `act` Erklären/Pantomime/Zeichnen, `slf` Stadt-Land-Fluss,
  `blf` Bluff, `who` Wer bin ich, `spy` Spion, `stn` Stirnraten, `wb` Wortbombe (Teams, laut rufen, `data/wortbombe.json`), `maf` Mafia (größter Teil, ab `mafStart`), `voice`/`tts` KI-Stimme.
  Protokoll: Client holt Zustand per SSE `GET /events`, Aktionen per `POST /api/<aktion>` mit `{room, do:...}` (`switch (b.do)` ab ~Z. 1510).
- `public/host.html` (~1600 Z.): CSS oben (`<style>` bis ~Z. 218), dann `render()` → `renderTop/Stage/Scores`,
  pro Spiel `renderSch/Leo/Act/Slf/Bluff/Who/Spy/Mafia/End`, `renderLobby`, `renderGamePage`.
  `fitStage()` zoomt die Bühne, damit der TV nie scrollt. Mafia-Erzähler: `mafNarration`, `narrate`, `browserSay`, `ttsFetch`.
- `public/player.html` (~900 Z.): Handy, gleiche `render<Spiel>(c)`-Struktur.
- `public/common.js` (`$`, `el`, `post`), `public/avatars.js` (`avatarEl`, `avs`, `withAv`), `public/style.css` (gemeinsam).
- `ai.js`: Gemini/Groq-Helfer, ohne Schlüssel aus; `AI_MOCK=1` für Tests. `match.js`: Tippfehler-tolerante Antwortprüfung.
- `stimme/`: Python-App für den Mac (Qwen3-TTS 1.7B Base, Deutsch, klont Stimme „bruder“ = `stimmen/bruder.wav`),
  holt Sätze per `/voice/next`. `public/pocket/`: Kyutai-TTS im Browser.
  Die Vorlage „bruder“ hat Qwen3 VoiceDesign aus einer Beschreibung erzeugt (Ende 20, libanesisch-syrische Wurzeln, deutlicher
  arabischer Akzent, tief, entspannt). Der Akzent steckt in der Vorlage, das Modell spricht korrektes Deutsch: keine Umschreib-Tricks.
  Nur `slang()` in stimme.py schreibt Slang für die deutsche Aussprache um (yallah → jalla, Haqq → Hakk, Bro → Broh …).
  Neues Slangwort mit y/ç/ş oder englischer Aussprache → in `SLANG` ergänzen, Kennung (`qN`) erhöhen, Paket neu aufnehmen.
  Altes Verfahren (Chatterbox `ar` + Stimme h + `aussprache()`) gab viele Aussprachefehler, ist nur noch per config wählbar.
  Erzählton: „großer Bruder“ einer Clique von 20–30-jährigen Jungs mit arabischen, türkischen, afghanischen Wurzeln. Entspannt,
  trockener Humor, zieht liebevoll auf. Slang wie im echten Gruppenchat der Clique: Bro, Bruder/Brüder, Jungs, digga, geil, Boah,
  stark, was los, und zack, alle rasten aus, gar kein Bock, richtig unnötig, Ehrenmann, bei Allah (nie „wallah“), „macht euer Haqq halal“
  beim Abschied. Sparsam: yallah, inschallah, habibi. Meist „Leute“ (es spielen auch Frauen mit), nichts Österreichisches.
  Nach Änderungen an Erzählersätzen das Paket `public/pack/` neu aufnehmen: `node stimme/paket.js X.json` → `stimme/paket.py X.json`.
  paket.js spielt alle Rollen, Rettungen, Zusatz-Tode, Jäger und Sieger durch. Neue Mafia-Zustände dort ergänzen.
  Andere Mac-Stimme: Paket neu aufnehmen, `public/pocket/voice_h.f32` mit `stimme/pocket_stimme.py` neu berechnen (dort `?v=` in pocket.js erhöhen),
  und `stimme/App-einrichten.command` neu ausführen: die App startet eine Kopie von stimme.py aus `~/.spieleabend-stimme/app/`.
- **Nicht lesen** (groß, nur Daten/Binär): `data/*.json` (nur grep), `public/qrcode.js`, `public/pocket/vocab.json`,
  `public/pack/*.mp3`, `public/music.mp3`, `stimme/stimmen/*.wav`.

## Tests
`tests/run.sh` startet die nötigen Server selbst und gibt pro Test eine Zeile aus (Details nur bei Fehlern).
`tests/run.sh roles e2e` für einzelne. Tests: roles mafia eyes narrsync tag full avtest stirn wortbombe waketest endtest e2e.
Browser-Tests nutzen Headless-Chrome über CDP, immer mit `--mute-audio`.
Layout: `node tests/layout/measure.js` (Überlauf je Zustand/Viewport), `node tests/layout/audit.js` (Screenshots nach `$TMPDIR/spieleabend-tests/audit/`).
Bots für einen echten Raum: `BOTS=6 node tests/bots.js RAUMCODE` (Standard: Render-Server, sonst `BOTS_SERVER=http://...`).

## Regeln beim Ändern
- Der TV darf nie scrollen: nach Layout-Änderungen `measure.js` laufen lassen. Handy darf scrollen.
- Nach Änderungen `tests/run.sh` laufen lassen.
