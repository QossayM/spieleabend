#!/bin/sh
# Doppelklick startet die KI-Stimme (Qwen3-TTS) für den Spieleabend.
# Fenster offen lassen, solange gespielt wird. Der Mac schläft in der Zeit nicht ein.
cd "$(dirname "$0")"
PY="$HOME/.spieleabend-stimme/bin/python"
if [ ! -x "$PY" ]; then
  echo "Die Stimme ist noch nicht eingerichtet. Bitte zuerst „einrichten.command“ doppelklicken."
  read -r _; exit 1
fi
# technische Lademeldungen ausblenden
export TRANSFORMERS_VERBOSITY=error HF_HUB_DISABLE_PROGRESS_BARS=1 TQDM_DISABLE=1 PYTHONWARNINGS=ignore
exec caffeinate -i "$PY" stimme.py "$@"
