# Spieleabend – Projektleitfaden für Claude und Codex

## Zusammenarbeit
- Zu Beginn `UEBERGABE.md`, `git status -sb` und `git log -3 --oneline` prüfen. Bei Widersprüchen zählen die aktuellen Dateien und Git. Auch unversionierte Dateien beachten.
- Vor Bearbeitungen in der Übergabe kurz Aufgabe, Bearbeiter und betroffene Dateien unter „In Arbeit“ eintragen. Bei Überschneidungen erst abstimmen. Vor dem Schreiben Änderungen erneut prüfen und fremde Arbeit erhalten.
- Zum Abschluss den eigenen Eintrag in „Verlauf“ verschieben. Datum, Dateien, Ergebnis, tatsächlich ausgeführte Tests und offene Punkte festhalten. Andere Einträge erhalten. Keine Schlüssel oder privaten Daten eintragen.
- **Sparsam arbeiten, wegen des Token-Limits des Nutzers:**
  - Große Dateien (`host.html`, `server.js`, `player.html`) nie ganz lesen, nur gezielt mit `rg` oder Zeilenbereichen.
  - Screenshots und Bilder nur nach Layoutänderungen ansehen: eine Fernseher- und eine Handygröße. Den Rest prüft `measure.js` als Text.
  - Entwürfe nur auf Wunsch, höchstens zwei Varianten. Bei Unklarheit kurz fragen, statt mehrere Varianten zu bauen.
  - Tests: pro Aufgabe nur die betroffenen Gruppen (`tests/run.sh stirn klang`). Die volle Reihe (>10 Min.) nur, wenn `server.js` bzw. gemeinsame Dateien (`common.js`, `style.css`, `avatars.js`) geändert wurden, und vor Commit/Push nur, wenn sich der Code seit dem letzten Lauf geändert hat. Nur testen, wenn es Sinn macht: Ist der Stand schon getestet (siehe Übergabe), auf diesen Lauf verweisen statt neu zu testen.
  - Bei reinen Änderungen in `Designideen/` (kein Spielcode) keine Tests und kein `measure.js`, nur die Entwurfsdatei selbst prüfen.
  - Lange Testläufe einmal starten und erst am Ende lesen, nicht zwischendurch nachsehen (jede Abfrage schickt den ganzen Verlauf erneut mit). Ein roter Test ohne Bezug zur Aufgabe kommt in die Übergabe, wird nicht untersucht.
  - Übergabe-Einträge höchstens drei Zeilen, im Verlauf eine Zeile pro Aufgabe. Die Datei unter etwa 50 Zeilen halten, Altes nach `UEBERGABE-ARCHIV.md` verschieben.
  - Für jede neue Aufgabe einen neuen Chat beginnen.
  - Erst `rg -n` nach Funktions-/Präfixnamen (Liste unten), dann nur den Treffer ±40 Zeilen lesen. Zeilenangaben unten sind Richtwerte.
  - Gelesenes nicht erneut lesen. Nach Edit nicht zur Kontrolle neu lesen; Syntax mit `node --check datei.js` prüfen.
  - Lange Ausgaben kürzen (`| tail -20`, `| head`). Bei roten Tests nur die Fehlerzeilen ansehen.
  - Keine Subagenten oder parallelen Delegierten ohne Auftrag des Nutzers.
  - Antworten kurz: Ergebnis, Tests, offene Punkte. Keinen Code wiederholen, der schon in Dateien steht.
  - Qualität geht vor: Wenn Sparen ein Risiko wäre (unklare Stelle, rote Tests, Layout), lieber gezielt mehr lesen oder testen.
  - Ändern sich Dateien, Zeilen oder Testnamen deutlich, diesen Leitfaden mit anpassen. Falsche Angaben kosten später mehr.
- Lokale Vorschau, Commit, Push und geprüften Live-Stand getrennt angeben. Bei Veröffentlichungen das Deployment am Live-Host prüfen. Commit und Push jeweils nur mit ausdrücklicher Freigabe.


Deutsches Partyspiel im Browser. Ein Laptop/TV zeigt `/host`, alle anderen spielen am Handy (`/`, QR-Code).
Node ohne Pakete (`node server.js`, Node 18+). Live auf Render (free plan, `render.yaml`), Deploy beim Push auf `main`.
Antworten, Kommentare, UI-Texte und Commit-Messages: Deutsch.

## Dateien (nur gezielt lesen, mit grep/Zeilenbereich statt ganz)
- `server.js` (~2000 Z.): Räume, Spiellogik, `view(r, me, host)` (~Z. 1460, was jeder Client sieht), Routen.
  Spiele über Präfixe: `sch` Schätz-Duell, `leo` Leopardy, `act` Erklären/Pantomime/Zeichnen, `slf` Stadt-Land-Fluss,
  `blf` Bluff, `who` Wer bin ich, `spy` Spion, `stn` Stirnraten, `wb` Wortbombe (Teams, laut rufen, `data/wortbombe.json`), `maf` Mafia (größter Teil, ab `mafStart` ~Z. 900), `voice`/`tts` KI-Stimme.
  Protokoll: Client holt Zustand per SSE `GET /events`, Aktionen per `POST /api/<aktion>` mit `{room, do:...}` (`switch (b.do)` ab ~Z. 1890).
- `public/host.html` (~2400 Z.): CSS oben (`<style>` bis ~Z. 400, dazu `public/sterne.css`), dann `render()` → `renderTop/Stage/Scores`,
  pro Spiel `renderSch/Leo/Act/Slf/Bluff/Who/Spy/Mafia/End`, `renderLobby`, `renderGamePage`.
  `fitStage()` zoomt die Bühne, damit der TV nie scrollt. Mafia-Erzähler: `mafNarration`, `narrate`, `browserSay`, `ttsFetch`.
- Mafia-Bild (Visuell 20): TV baut die Bühne selbst (`.maf-tv`, `renderMafia`, Fußleiste `mafFuss`, CSS am Ende von `sterne.css`), Kulisse `public/img/mafia.svg` über `mafBild`. „Augen zu“ zeigt nachts nur der aufgerufenen Rolle die offene Wahl und das Ergebnis (`mafAufruf`). In der Handy-Nacht sehen alle Rollen außen gleich aus, Aufgabe und Ergebnis nur im gehaltenen Feld (`mafAufgabe`, `mafPrivat`, `mafAuswahl`).
- `public/player.html` (~1300 Z.): Handy, gleiche `render<Spiel>(c)`-Struktur.
- `public/sfx/`: Erzähler-Geräusche (CC0, Quellen in `QUELLEN.md`), in host.html `sfx`, `narrFxOf`. Sätze wählt `pickV` mit Verlauf (`pickHist`, keine Wiederholungen). Running Gags pro Name: `mafGag`, Bilanz `mafBilanz` (localStorage am TV).
- `public/klang.js`: Spielgeräusche am TV (`klangDiff` = welcher Wechsel klingt wie, Countdown, Siegerehrung; `klangReakt`/`reaktSpielen` = Reaktionen 👏😂😱🥁 vom Handy, Server `react`/`reactOk`; `klangPunkte`/`zaehlAn` = Punkte zählen hoch, Führungswechsel). Klänge baut `klang/effekte.py`, alles in C-Dur. Lautheit misst `python3 klang/pegel.py` (Erzähler-Geräusche: Ausgleich `SFX_DB` in host.html).
- `public/musik.js`: Hintergrundmusik am TV (`musikWahl` = welches Stück in welcher Phase: Lobby, Nachdenken, mitwachsende Spuren bei laufender Uhr (`musikSpuren`), Mafia-Nacht, Mafia-Abstimmung; `musikRede` = leiser, solange der Erzähler spricht; `musikVol`, Überblendung `musikSync`; Lobby und Nachdenken haben je drei Fassungen, reihum über `musikFassung`). Stücke baut `klang/musik.py` (120 BPM, C-Dur). Offene Sound-Pakete: `klang/PLAN.md`.
- `visuell/PLAN.md`: Plan für die visuelle Linie (Pakete, Ablauf). Gestaltung führt immer ein Codex-Agent.
- `public/dran.js`: leises „Du bist dran“ am Handy (`dranKey` = wann, nie bei Spion/Mafia), Glocke in der Kopfzeile schaltet es ab.
- Bilder/CSS/JS: `dateien()` in server.js hängt beim Ausliefern `?v=<Kennung>` an (nie von Hand), Browser speichert dauerhaft. Neue Bilder in die `vorladen([...])`-Liste in host/player.html. Fanus wird als `.webp` ausgeliefert, die `.png` sind die Originale.
- `public/common.js` (`$`, `el`, `post`), `public/avatars.js` (`avatarEl`, `avs`, `withAv`), `public/style.css` (gemeinsam).
- `ai.js`: Gemini/Groq-Helfer, ohne Schlüssel aus; `AI_MOCK=1` für Tests. `match.js`: Tippfehler-tolerante Antwortprüfung.
- `stimme/` (Mac-TTS, Qwen3, Stimme „bruder“), `public/pocket/` (Browser-TTS), `public/pack/` (Stimmpaket):
  vor jeder Arbeit daran oder an Erzählersätzen/Erzählton **`stimme/HINWEISE.md` lesen** (Ton, Slang, Paket neu aufnehmen).
- **Nicht lesen** (groß, nur Daten/Binär): `data/*.json` (nur grep), `public/qrcode.js`, `public/pocket/vocab.json`,
  `public/pack/*.mp3`, `stimme/stimmen/*.wav`.

## Tests
`tests/run.sh` startet die nötigen Server selbst und gibt pro Test eine Zeile aus (Details nur bei Fehlern).
`tests/run.sh roles e2e` für einzelne. Tests: klang musik dran bilder fanus roles rollen mafia eyes narrsync mafton mafwahl mafzufall mafbild passt tag full avtest stirn wortbombe randfaelle waketest endtest e2e.
`randfaelle` (~3 Min.) spielt seltene Abläufe aller Spiele außer Mafia: Neuladen, Handy weg, Rauswurf, Doppelklick, 1–2 Personen, Geheimnisse; einzeln z. B. `node tests/randfaelle.js wortbombe stirnraten`.
`mafton` spielt sechs Mafia-Partien gleichzeitig am echten TV-Bildschirm und prüft, dass Töne, Musik, Bild und Handys dem Erzähler nie vorauslaufen (`MAFTON_NR=0 MAFTON_LOG=1` = eine Partie mit Ablauf).
`mafwahl` bedient Mafia mit echten Handy-Tabs („Augen zu“ mit einem Tipp, Handy-Nacht mit Halten und Bestätigen) mit den Sonderrollen.
`mafzufall` spielt Tausende zufällige Mafia-Partien ohne Netz mit künstlicher Uhr und rechnet Tote, Urteile, Sieger, Punkte und Geheimnisse nach (`node tests/mafzufall.js 900 5`, `MAFZ_LOG=1` = Ablauf). `mafbild` zeigt Spielstände daraus an TV und Handy und prüft Texte, Überlauf und Erzählersätze (`MAFB_BILD=<ordner>` = Bilder).
`passt` spielt die neun anderen Spiele mit echtem TV und zwei Handys in schiefen Lagen (keiner antwortet, alle falsch, Gleichstand) und prüft Texte, zu frühe Lösungen und Scrollen (`PASST_LOG=1 node tests/passt.js sch` = alle Bildschirme zum Lesen).
Browser-Tests nutzen Headless-Chrome über CDP, immer mit `--mute-audio`.
Layout: `node tests/layout/measure.js` (Überlauf je Zustand/Viewport; drei Teile gleichzeitig, `MEASURE_TEIL=mafia` = nur Mafia: alle Zustände und Rollen aus `tests/layout/mafia.js`, `MAF_BILDER=1` = mit Bildern), `node tests/layout/audit.js` (Screenshots aller Spiele nach `$TMPDIR/spieleabend-tests/audit/`, `AUDIT_KURZ=1` = nur TV 1920 + Handy 390).
Bots für einen echten Raum: `BOTS=6 node tests/bots.js RAUMCODE` (Standard: Render-Server, sonst `BOTS_SERVER=http://...`).

## Regeln beim Ändern
- Der TV darf nie scrollen: nach Layout-Änderungen `measure.js` laufen lassen. Handy darf scrollen.
- Nach Änderungen die betroffenen Testgruppen laufen lassen; `tests/run.sh` (volle Reihe) nach Änderungen an `server.js` oder gemeinsamen Dateien; vor Commit/Push nur, wenn der Code seit dem letzten Lauf geändert ist.
