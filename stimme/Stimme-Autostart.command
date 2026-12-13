#!/bin/sh
# Doppelklick schaltet den Autostart der KI-Stimme ein (oder wieder aus).
# Eingeschaltet läuft die Stimme ab dem Anmelden unsichtbar im Hintergrund und startet sich nach einem Absturz neu.
# Das Modell belegt erst Speicher, wenn wirklich gesprochen wird, und wird nach 20 Minuten Pause wieder freigegeben.
cd "$(dirname "$0")"
DIR="$HOME/.spieleabend-stimme"
PY="$DIR/bin/python"
LABEL="de.spieleabend.stimme"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
DOM="gui/$(id -u)"

if [ ! -x "$PY" ]; then
  echo "Die Stimme ist noch nicht eingerichtet. Bitte zuerst „einrichten.command“ doppelklicken."
  read -r _; exit 1
fi

if [ -f "$PLIST" ]; then
  printf "Der Autostart ist an. Ausschalten? (j/n) "
  read -r a
  case "$a" in
    j*|J*)
      launchctl bootout "$DOM/$LABEL" 2>/dev/null
      rm -f "$PLIST"
      echo "Autostart aus. Ab jetzt wieder „Spieleabend-Stimme.command“ doppelklicken, wenn gespielt wird."
      ;;
    *) echo "Bleibt an." ;;
  esac
  sleep 2; exit 0
fi

# Kopie außerhalb von „Dokumente“: Hintergrundprogramme dürfen dort sonst nicht lesen
mkdir -p "$DIR/app" "$HOME/Library/LaunchAgents"
rm -rf "$DIR/app/stimmen"
cp stimme.py "$DIR/app/" && cp -R stimmen "$DIR/app/"

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>$PY</string><string>$DIR/app/stimme.py</string></array>
  <key>WorkingDirectory</key><string>$DIR/app</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>SPIELEABEND_LOG</key><string>$DIR/stimme.log</string>
    <key>TRANSFORMERS_VERBOSITY</key><string>error</string>
    <key>HF_HUB_DISABLE_PROGRESS_BARS</key><string>1</string>
    <key>TQDM_DISABLE</key><string>1</string>
    <key>PYTHONWARNINGS</key><string>ignore</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>ProcessType</key><string>Interactive</string>
  <key>StandardOutPath</key><string>$DIR/stimme-fehler.log</string>
  <key>StandardErrorPath</key><string>$DIR/stimme-fehler.log</string>
</dict>
</plist>
EOF

# läuft die Stimme gerade noch im Terminal? Dann dort beenden, sonst arbeiten zwei
pkill -f "caffeinate -i $PY stimme.py" 2>/dev/null
pkill -f "$PY stimme.py" 2>/dev/null

launchctl bootout "$DOM/$LABEL" 2>/dev/null
if launchctl bootstrap "$DOM" "$PLIST"; then
  echo "✅ Autostart an. Die Stimme läuft jetzt im Hintergrund, auch nach jedem Neustart."
  echo "   Du musst vor dem Spiel nichts mehr öffnen."
  echo "   Ausschalten: diese Datei nochmal doppelklicken."
  echo
  echo "Was die Stimme gerade macht (dieses Fenster kannst du einfach schließen):"
  sleep 3
  tail -n 5 -f "$DIR/stimme.log"
else
  echo "❌ Konnte den Autostart nicht einrichten."
  read -r _
fi
