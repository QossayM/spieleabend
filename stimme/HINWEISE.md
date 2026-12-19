# Stimme und Mafia-Erzähler

Nur lesen bei Arbeit an `stimme/`, `public/pocket/`, `public/pack/` oder an Erzählersätzen (`mafNarration`, `MAF_EXPLAIN` in host.html).

`stimme/`: Python-App für den Mac (Qwen3-TTS 1.7B Base, Deutsch, klont Stimme „bruder“ = `stimmen/bruder.wav`),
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
