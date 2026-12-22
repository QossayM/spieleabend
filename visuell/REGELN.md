# Sternenbühne · Regelblatt

Entwurf für TV und Handy. Auf der dunklen Bühne steht **eine Aufgabe** im Licht. Unbounded für Titel und große Zahlen, Figtree für Sätze und Tasten. Die vorhandenen Radien und die feste Unterkante der Tasten bleiben.

## Spiel erkennen

Im Kopf stehen Zeichen und Spielname in der Spielfarbe. Beide Geräte verwenden dasselbe einfarbige SVG. Ähnliche Töne unterscheidet man am Umriss und am Namen. Der Akzent kennzeichnet ausschließlich das Spiel, nie Personen, Teams, Modus oder Ergebnis.

| Spiel | Akzent | Zeichen | Startmotiv |
|---|---|---|---|
| Schätz-Duell | Cyan `#65e6fa` | Waage | Klarinette pendelt |
| Leopardy | Königsblau `#8db7ff` | Trompete | Quizfanfare mit Pauke |
| Erklären / Pantomime / Zeichnen | Rosa `#ff9ddd` | Zirkuszelt | Fagott und freche Flöte |
| Stadt-Land-Fluss | Himmelblau `#74d1ff` | Zug | Klavierfahrt und Bahnhofsglocke |
| Bluff | Orchidee `#d398ff` | Zwinkern | Gedämpfte Trompete im Swing |
| Wer bin ich | Perlrosa `#fbd0ef` | Fragezeichen im Spiegel | Offene Flötenfrage über Harfe |
| Spion | Stahlblau `#90becd` | Lupe | Leise Schritte im Bass |
| Stirnraten | Pfirsich `#ffbda2` | Stirnkarte | Zwei Klopfer nach dem Xylofon |
| Wortbombe | Pink `#ff78d2` | Bombe mit Zündschnur | Immer schnelleres Ticken |
| Mafia | Mondviolett `#a9a4ff` | Glocke | Totenglocke und tiefes Horn |

Kontrast der zehn Akzente nach relativer sRGB-Leuchtdichte, jeweils der kleinste Wert, abgerundet. Auf `--bg` mindestens 7,3∶1, auf `--panel` 6,3∶1, auf `--raise` 5,3∶1, auf `--bg-hi` 4,6∶1. Hinter kleinen Zeichen und Texten bleibt die Fläche ruhig und deckend.

## Bedeutung vor Schmuck

- **Gold** markiert den eigenen Zug oder das Wichtigste, etwa „Tipp abgeben“. Eine Hauptaktion pro Ansicht. Vorzeitig auflösen bleibt nachrangig, solange Tipps fehlen.
- **Grün** mit Haken und „Richtig“, **Rot** mit Kreuz und „Falsch“. Kleine rote Schrift nur auf Grund oder Panel. Abgegeben heißt noch nicht richtig.
- **Lila** trägt Grund, Flächen und Nebentasten. Helle Schrift auf Lila, dunkle auf Gold und auf der hellen Fragetafel. Keine zusätzliche Schmuckfarbe. Bei den drei Aktionsarten steht der Modus im Wortlaut neben dem gemeinsamen Spielzeichen.

## Bewegung

| Anlass | Zeit und Kurve | Wirkung |
|---|---|---|
| Tippen | 100 ms · `--press` | Taste sinkt 3 px in die Unterkante. |
| Wechsel | 300 ms · `--ease-soft` | Neuer Inhalt blendet von 8 px weiter unten ein. Kopf und Taste bleiben stehen. |
| Auflösung oder Sieg | 800 ms · `--ease-soft` | Ergebnis wächst einmal von 92 auf 100 %, Strahlen klingen aus. |

Bei `prefers-reduced-motion: reduce` sofort den Endzustand zeigen. Tastendruck über die Kante bestätigen. Keine Schleifen und keine Wartezeit für Animationen.

## Auf beiden Geräten

**Handy** · Oben Spielzeichen, Spielname und eigener Avatar. Direkt darunter steht die Aufgabe. Im scrollbaren Mittelteil bleiben Wert und Einheit zusammen. Unten bleibt eine beschriftete Haupttaste über Tastatur und sicherem Bildschirmrand frei. Nach Abgabe ersetzt eine Bestätigung die Taste und nennt den nächsten Schritt.

**TV** · Große Frage, gut sichtbarer gemeinsamer Fortschritt, kein Scrollen. Private Eingaben bleiben am Handy.

**Spion und Mafia** · In geheimen Phasen sehen alle außen denselben Zustand. Farbe, Bewegung, Pose und Zeitpunkt wechseln nur für die ganze Gruppe. Keine Einzelmarkierung, Abgabespur oder Zugmeldung. Private Texte am Handy verdecken und beim Loslassen wieder verbergen.

## Vorschlag für style.css · noch nicht eingetragen

```css
--sch:#65e6fa; --leo:#8db7ff; --act:#ff9ddd; --slf:#74d1ff; --blf:#d398ff;
--who:#fbd0ef; --spy:#90becd; --stn:#ffbda2; --wb:#ff78d2; --maf:#a9a4ff;
--dur-tap:100ms; --dur-move:300ms; --dur-big:800ms;
--ease-soft:cubic-bezier(.22,1,.36,1);
```
