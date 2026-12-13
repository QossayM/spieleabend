#!/bin/sh
# Doppelklick startet die KI-Stimme (Qwen3-TTS) für den Spieleabend.
# Fenster offen lassen, solange gespielt wird. Der Mac schläft in der Zeit nicht ein.
# Bequemer: „Stimme-Autostart.command“ einmal doppelklicken, dann läuft sie immer von selbst.
cd "$(dirname "$0")"
DIR="$HOME/.spieleabend-stimme"
PY="$DIR/bin/python"
LABEL="de.spieleabend.stimme"
if [ ! -x "$PY" ]; then
  echo "Die Stimme ist noch nicht eingerichtet. Bitte zuerst „einrichten.command“ doppelklicken."
  read -r _; exit 1
fi
# Autostart ist an: neueste Version übernehmen, Stimme neu starten und zeigen, was sie macht
if [ $# -eq 0 ] && launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1; then
  rm -rf "$DIR/app/stimmen"
  cp stimme.py "$DIR/app/" && cp -R stimmen "$DIR/app/"
  launchctl kickstart -k "gui/$(id -u)/$LABEL"
  echo "Die Stimme läuft schon automatisch im Hintergrund (gerade neu gestartet)."
  echo "Hier siehst du, was sie macht. Dieses Fenster kannst du einfach schließen."
  echo
  sleep 2
  exec tail -n 5 -f "$DIR/stimme.log"
fi
# technische Lademeldungen ausblenden
export TRANSFORMERS_VERBOSITY=error HF_HUB_DISABLE_PROGRESS_BARS=1 TQDM_DISABLE=1 PYTHONWARNINGS=ignore
exec caffeinate -i "$PY" stimme.py "$@"
