#!/bin/sh
# Einmalig: installiert die Spieleabend-Stimme (Chatterbox über mlx-audio). Braucht einen Mac mit Apple-Chip.
set -e
cd "$(dirname "$0")"
DIR="$HOME/.spieleabend-stimme"
if ! command -v uv >/dev/null; then
  if command -v brew >/dev/null; then brew install uv
  else echo "Bitte zuerst Homebrew installieren (https://brew.sh) und dann nochmal starten."; read -r _; exit 1; fi
fi
uv venv --allow-existing --python 3.12 "$DIR"
VIRTUAL_ENV="$DIR" uv pip install -U mlx-audio
echo "Lade das Sprachmodell (etwa 3 GB) …"
"$DIR/bin/python" -c "from mlx_audio.tts.utils import load_model; load_model('mlx-community/chatterbox-multilingual-v3')"
CFG="$DIR/config.json"
if [ ! -f "$CFG" ]; then
  printf '{"server": "https://spieleabend-ynoa.onrender.com", "key": "%s", "stimme": "h"}\n' "$(openssl rand -hex 16)" > "$CFG"
fi
echo
echo "Fertig eingerichtet. Einstellungen: $CFG"
echo "Den Schlüssel (\"key\") von dort bei Render unter Environment als VOICE_KEY eintragen."
echo "Danach „Spieleabend-Stimme.command“ doppelklicken."
