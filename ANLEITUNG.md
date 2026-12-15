# Spieleabend: Host-Bildschirm + Handys

Drei Spiele: Schätz-Duell, Leopardy (mit Buzzer) und Erklären & Pantomime.
Der Laptop/TV ist der Host-Bildschirm, alle anderen spielen am Handy.

## Starten (zu Hause im WLAN)
1. Node.js 18 oder neuer installieren: https://nodejs.org
2. Ordner entpacken und starten:
   - Windows: Doppelklick auf `start.bat`
   - Mac: Doppelklick auf `start.command` (beim ersten Mal: Rechtsklick → Öffnen)
   - oder im Terminal: `node server.js`
3. Im Browser des Laptops öffnet sich `http://localhost:3000/host`.
   Dort erscheint ein QR-Code. Laptop und Handys müssen im selben WLAN sein.
4. Alle scannen den QR-Code, geben ihren Namen ein und werden automatisch auf Teams verteilt.
5. Am Host-Bildschirm wählst du das Spiel und startest.

Tipp: Laptop per HDMI an den Fernseher hängen und „Vollbild“ drücken.

## Die Spiele
- **Schätz-Duell:** Alle schätzen gleichzeitig am Handy. Wer am nächsten dran ist: +1, weniger als 5 % daneben: +1 Bonus. Wertung jeder für sich oder für das Team.
- **Leopardy:** Das Team am Zug wählt am Handy ein Feld. Dann buzzern alle. Falsch = Minuspunkte, dann dürfen die anderen Teams buzzern. Wer richtig liegt, wählt das nächste Feld.
- **Erklären & Pantomime:** Das Team schickt jemanden vor („Ich mach's!“ am Handy). Nur diese Person sieht die Begriffe auf ihrem Handy. Bis die Zeit um ist, kommt nach jedem Treffer der nächste Begriff. Alle Punkte der Runde zählen.

Bei Leopardy und Erklären & Pantomime wählst du vor dem Start, wie geantwortet wird:
- **Rausrufen:** Alle rufen laut. Bei Erklären & Pantomime drückt die Person, die erklärt oder vorspielt, „Richtig!“, erst dann kommt der nächste Begriff. Bei Leopardy entscheidest du am Host-Bildschirm mit Richtig/Falsch („Lösung gedrückt halten“ zeigt dir kurz die Lösung).
- **Eintippen:** Die Lösung wird am Handy eingetippt und automatisch geprüft, kleine Tippfehler sind egal.

Am Host-Bildschirm kannst du jederzeit Punkte korrigieren (+/− neben dem Teamstand),
Teams neu mischen, Leute entfernen oder ein Spiel vorzeitig beenden.

## Probleme?
- **Handy lädt nicht:** Gleiches WLAN? Gäste-WLANs blockieren das oft. Dann einen Handy-Hotspot nehmen und den Laptop damit verbinden.
- **Windows-Firewall fragt:** „Zugriff zulassen“ für private Netzwerke.
- **Anderer Port:** `PORT=4000 node server.js` (Windows: `set PORT=4000 && node server.js`).
- Der Spielstand liegt nur im Arbeitsspeicher. Nach einem Neustart des Servers einfach den neuen QR-Code scannen.

## Online stellen über GitHub + Render (gratis)
Vercel und GitHub Pages passen nicht: Der Server hält die Räume im Arbeitsspeicher und braucht dauerhaft offene Verbindungen.
Render startet dagegen einen normalen Node-Server, den es direkt aus GitHub baut.

1. Neues GitHub-Repository anlegen und den Inhalt dieses Ordners hochladen.
2. Auf https://render.com mit GitHub anmelden → „New“ → „Blueprint“ → das Repository wählen.
   Die Datei `render.yaml` stellt alles richtig ein (Free-Plan, Start mit `node server.js`).
3. Nach ein paar Minuten bekommst du eine Adresse wie `https://spieleabend-xxxx.onrender.com`.
   Host-Bildschirm: `…onrender.com/host`. Der QR-Code zeigt automatisch auf die öffentliche Adresse.

Gut zu wissen beim Gratis-Plan:
- Nach 15 Minuten ohne Anfragen schläft der Server ein. Der erste Aufruf danach dauert ca. 1 Minute.
  Solange der Host-Bildschirm offen ist, pingt er den Server regelmäßig an und hält ihn wach.
- Schläft er doch ein oder wird neu gestartet, sind die Räume weg: dann einfach den neuen QR-Code scannen.
- Jede Gruppe hat ihren eigenen Raum-Code, mehrere Spieleabende gleichzeitig sind kein Problem.

## KI-Helfer (optional, über Google Gemini oder Groq)
Mit einem kostenlosen Gemini- oder Groq-Schlüssel hilft eine KI in allen Spielen mit:
- **Stadt-Land-Fluss:** prüft jede Antwort sofort (gibt es das, passt es zur Kategorie?).
- **Leopardy und Erklären/Pantomime/Zeichnen (Eintippen):** erkennt richtige Antworten, die anders geschrieben sind (Synonyme, Kurzformen, englische Namen).
- **KI-Moderator:** ein lockerer Satz nach jeder Schätz-Auflösung, jeder Stadt-Land-Fluss-Runde und am Spielende.

Einrichten mit Gemini (empfohlen):
1. Auf https://aistudio.google.com/apikey mit dem Google-Konto anmelden → „Create API key“ → Schlüssel kopieren.
2. Bei Render: Dienst „spieleabend“ → „Environment“ → `GEMINI_API_KEY` mit dem Schlüssel eintragen → speichern.
3. Lokal: `GEMINI_API_KEY=dein_schlüssel node server.js`.
Ist ein Gemini-Modell überlastet, nimmt das Spiel automatisch das nächste. Anderes Modell: `GEMINI_MODEL` setzen.

Zusätzlich Groq als Ersatz (empfohlen, auch allein nutzbar):
1. Auf https://console.groq.com anmelden → „API Keys“ → neuen Schlüssel erstellen und kopieren.
2. Bei Render: Dienst „spieleabend“ → „Environment“ → `GROQ_API_KEY` mit dem Schlüssel eintragen → speichern (Render startet neu).
3. Lokal: `GROQ_API_KEY=dein_schlüssel node server.js` (Windows: `set GROQ_API_KEY=dein_schlüssel && node server.js`).

Sind beide Schlüssel gesetzt, prüft Gemini und Groq springt sofort ein, wenn Gemini am Limit ist oder nicht antwortet. So fällt die Prüfung bei vielen Spielern kaum noch aus. Mit nur einem der beiden Schlüssel läuft nur dieser.

Am Host-Bildschirm steht in der Lobby, ob die KI bereit ist, und man kann sie dort ausschalten.
Ohne Schlüssel laufen alle Spiele normal weiter, nur ohne KI-Prüfung (bei Stadt-Land-Fluss zählt dann der Anfangsbuchstabe, der Host kann streichen).
Der Gratis-Tarif hat Grenzen (ungefähr 30 Anfragen pro Minute und 1.000 pro Tag), deshalb bündelt das Spiel die Prüfungen.

## Erzähler für Mafia (gratis, auf jedem Rechner)
Mafia ist ausgegraut, bis ein Erzähler bereit ist. Dafür gibt es zwei Wege:

**Erzähler im Browser (Mac und Windows, ein Klick):** Auf der Mafia-Kachel „Erzähler einrichten“ klicken.
Der Browser lädt einmalig etwa 125 MB (Sprachmodell Pocket TTS von Kyutai, CC BY 4.0) und merkt sie sich.
Danach ist Mafia frei, auch an späteren Abenden ohne erneuten Download. Nichts wird installiert.
- Alle festen Ansagen kommen als fertige Aufnahmen der Mac-Stimme aus `public/pack/`.
- Sätze mit Spielernamen erzeugt der Browser selbst mit einer Nachbildung der Stimme h (ohne Akzent). Das dauert ein paar
  Sekunden und klingt etwas einfacher als die Mac-Stimme.
- Am besten Chrome, Edge oder Brave auf einem Laptop. Wird der Browser-Speicher gelöscht, einfach nochmal einrichten.

**KI-Stimme vom eigenen Mac (beste Qualität):** Die KI-Stimme (Chatterbox Multilingual, frei und kostenlos)
läuft auf einem Mac mit Apple-Chip, der sich selbst mit dem Spiel verbindet. Kein Konto, kein Limit,
nichts am Router einstellen. Ist sie verbunden, spricht sie alles mit Namen, die festen Ansagen kommen aus dem Paket.
Sie klont die Stimme h und spricht Deutsch mit arabischer Spracheinstellung, das gibt den leichten Akzent.
Damit die Wörter trotzdem deutsch klingen (Schtunde, Tseit, Schpiel, jetzt mit j), bekommt sie die Sätze lautgetreu
umgeschrieben (`aussprache()` in `stimme/stimme.py`). Namen bleiben dabei, wie sie sind.
In `~/.spieleabend-stimme/config.json` lässt sich das ändern: `"lebhaft": 0.1` (0 bis 1, wie betont), `"sprache": "ar"`
(z. B. `"tr"` für Türkisch), `"modell": "qwen"` für die alte Stimme ohne Akzent.

Erzählersätze geändert? Dann das Paket neu aufnehmen (etwa 25 Minuten, Fertiges wird übersprungen):
`node stimme/paket.js /tmp/paket.json` und danach `~/.spieleabend-stimme/bin/python stimme/paket.py /tmp/paket.json`.

Einmalig einrichten:
1. Im Ordner `stimme` die Datei `einrichten.command` doppelklicken (lädt etwa 4 GB, dauert ein paar Minuten).
2. Den Schlüssel aus `~/.spieleabend-stimme/config.json` (Eintrag `"key"`) bei Render unter
   Dienst „spieleabend“ → „Environment“ als `VOICE_KEY` eintragen → speichern.
3. `stimme/App-einrichten.command` doppelklicken. Das legt die App „Spieleabend“ in „Programme“ an, am besten ins Dock ziehen.

Spieleabend starten:
- Auf die App „Spieleabend“ klicken. Sie startet die Stimme im Hintergrund und öffnet die Host-Seite.
- Öffnest du die Host-Seite anders (z. B. über ein Lesezeichen), weckt der erste Klick auf der Seite die Stimme.
  Chrome fragt beim ersten Mal „Spieleabend öffnen?“: Haken bei „Immer erlauben“ setzen, dann nie wieder.
- Auf der Host-Seite steht nach ein paar Sekunden oben „Erzähler: KI-Stimme“.
- Schon in der Lobby lässt die Host-Seite alle festen Ansagen vorbereiten. Der Mac speichert jeden Satz,
  ab dem zweiten Abend kommen sie also sofort. Sätze mit Namen entstehen live in wenigen Sekunden.
- Ist 20 Minuten lang keine Host-Seite mehr offen (oder dort nichts passiert), beendet sich die Stimme von selbst. Solange sie arbeitet, schläft der Mac nicht ein.
  Log: `~/.spieleabend-stimme/stimme.log`. Nach einem Update der Stimme `App-einrichten.command` nochmal doppelklicken.
- Ohne App geht es auch: `stimme/Spieleabend-Stimme.command` doppelklicken und das Fenster offen lassen.

Stimme wechseln: in `~/.spieleabend-stimme/config.json` bei `"stimme"` einen Buchstaben eintragen und die Stimme neu starten
(läuft sie gerade, im Log nachsehen und 20 Minuten warten oder `pkill -f "stimme.py --app"`).
Standard ist h (Kiez-Boss mit arabischem Akzent, tief und rau, passt zu den Straßendeutsch-Ansagen).
Weitere: g = junger Neuköllner, locker, i = aufgedrehter Hype-Typ, a = lockerer Showmaster, b = fröhliche Moderatorin, c = tiefe Radiostimme.
Hörproben: `stimme/Spieleabend-Stimme.command --probe "Ein Satz"` legt WAV-Dateien in `~/.spieleabend-stimme/proben/`.
Lokal ohne Render: `VOICE_KEY=geheim node server.js` und das Programm mit
`SPIELEABEND_SERVER=http://localhost:3000 VOICE_KEY=geheim stimme/Spieleabend-Stimme.command` starten.

## Keine Wiederholungen
Der Host-Browser merkt sich, welche Fragen, Begriffe und Kategorien schon dran waren, auch über Neustarts hinweg.
Erst wenn eine Liste komplett durch ist, fängt sie von vorne an. Wer das zurücksetzen will: Browserdaten der Seite löschen.
