#!/bin/sh
# Einmalig: legt die Mac-App „Spieleabend“ an (in „Programme“, gern ins Dock ziehen).
# Ein Klick darauf startet die KI-Stimme im Hintergrund und öffnet die Host-Seite.
# Öffnest du die Host-Seite anders (z. B. Lesezeichen), weckt sie die Stimme beim ersten Klick selbst.
# Chrome fragt dabei beim ersten Mal „Spieleabend öffnen?“: Haken bei „Immer erlauben“ setzen.
# Ist 20 Minuten keine Host-Seite offen, beendet sich die Stimme von selbst. Nach einem Update der Stimme nochmal doppelklicken.
set -e
cd "$(dirname "$0")"
DIR="$HOME/.spieleabend-stimme"
PY="$DIR/bin/python"
if [ ! -x "$PY" ]; then
  echo "Die Stimme ist noch nicht eingerichtet. Bitte zuerst „einrichten.command“ doppelklicken."
  read -r _; exit 1
fi

# alter Autostart (falls je eingeschaltet): weg damit, die Stimme startet jetzt nur noch mit dem Spieleabend
launchctl bootout "gui/$(id -u)/de.spieleabend.stimme" 2>/dev/null || true
rm -f "$HOME/Library/LaunchAgents/de.spieleabend.stimme.plist"

# Kopie außerhalb von „Dokumente“: Programme im Hintergrund dürfen dort sonst nicht lesen
mkdir -p "$DIR/app"
rm -rf "$DIR/app/stimmen"
cp stimme.py "$DIR/app/" && cp -R stimmen "$DIR/app/"

cat > "$DIR/start-stimme.sh" <<'EOF'
#!/bin/sh
# startet die Stimme im Hintergrund (läuft sie schon, beendet sich der zweite Start sofort)
D="$HOME/.spieleabend-stimme"
export SPIELEABEND_LOG="$D/stimme.log" TRANSFORMERS_VERBOSITY=error HF_HUB_DISABLE_PROGRESS_BARS=1 TQDM_DISABLE=1 PYTHONWARNINGS=ignore
cd "$D/app" && nohup "$D/bin/python" stimme.py --app < /dev/null >> "$D/stimme-fehler.log" 2>&1 &
EOF
chmod +x "$DIR/start-stimme.sh"

SERVER=$("$PY" -c "import json; print(json.load(open('$DIR/config.json')).get('server', 'https://spieleabend-ynoa.onrender.com').rstrip('/'))")
APPS="/Applications"; [ -w "$APPS" ] || { APPS="$HOME/Applications"; mkdir -p "$APPS"; }
APP="$APPS/Spieleabend.app"
TMP=$(mktemp -d)
cat > "$TMP/app.applescript" <<EOF
on run
	startStimme()
	do shell script "open " & quoted form of "$SERVER/host?stimme=1"
end run
on open location u
	startStimme()
end open location
on startStimme()
	do shell script quoted form of (POSIX path of (path to home folder) & ".spieleabend-stimme/start-stimme.sh") & " < /dev/null > /dev/null 2>&1 &"
end startStimme
EOF
rm -rf "$APP"
osacompile -o "$APP" "$TMP/app.applescript"
rm -rf "$TMP"
PB=/usr/libexec/PlistBuddy
P="$APP/Contents/Info.plist"
$PB -c "Set :CFBundleIdentifier de.spieleabend.app" "$P" 2>/dev/null || $PB -c "Add :CFBundleIdentifier string de.spieleabend.app" "$P"
$PB -c "Add :CFBundleURLTypes array" "$P"
$PB -c "Add :CFBundleURLTypes:0 dict" "$P"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLName string Spieleabend-Stimme" "$P"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes array" "$P"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string spieleabend-stimme" "$P"
$PB -c "Add :LSUIElement bool true" "$P"   # kein Symbol im Dock aufblitzen lassen, wenn die Host-Seite die Stimme weckt
[ -f Spieleabend.icns ] && cp Spieleabend.icns "$APP/Contents/Resources/applet.icns"
codesign --force --deep -s - "$APP" 2>/dev/null
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$APP"

echo "✅ Fertig: „Spieleabend“ liegt in $APPS."
echo "   Am besten ins Dock ziehen. Ein Klick startet die Stimme und öffnet die Host-Seite."
echo "   Ist 20 Minuten keine Host-Seite offen, beendet sich die Stimme von selbst."
open -R "$APP"
sleep 2
