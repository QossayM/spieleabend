#!/bin/sh
# Doppelklick startet die KI-Stimme (Chatterbox) für den Spieleabend im Terminal.
# Fenster offen lassen, solange gespielt wird. Der Mac schläft in der Zeit nicht ein.
# Bequemer: einmal „App-einrichten.command“ doppelklicken, dann startet die App „Spieleabend“ die Stimme mit.
cd "$(dirname "$0")"
DIR="$HOME/.spieleabend-stimme"
PY="$DIR/bin/python"
if [ ! -x "$PY" ]; then
  echo "Die Stimme ist noch nicht eingerichtet. Bitte zuerst „einrichten.command“ doppelklicken."
  read -r _; exit 1
fi
# technische Lademeldungen ausblenden
export TRANSFORMERS_VERBOSITY=error HF_HUB_DISABLE_PROGRESS_BARS=1 TQDM_DISABLE=1 PYTHONWARNINGS=ignore
caffeinate -i "$PY" stimme.py "$@"
if [ $? -eq 3 ]; then   # läuft schon (aus der App): zeigen, was sie macht
  echo "Hier siehst du, was sie macht. Dieses Fenster kannst du einfach schließen."
  echo
  exec tail -n 5 -f "$DIR/stimme.log"
fi
