#!/bin/bash
# Ganze Testreihe. Ausgabe knapp: pro Test eine Zeile, Details nur bei Fehlern.
#   tests/run.sh            alle Tests
#   tests/run.sh roles e2e  nur diese
#   NODE=/pfad/zu/node tests/run.sh
cd "$(dirname "$0")/.." || exit 1
N=${NODE:-$(command -v node || echo /Users/qossay/.local/node-v24.22.3-darwin-arm64/bin/node)}
TMP=${TMPDIR:-/tmp}/spieleabend-tests; mkdir -p "$TMP"
ALL="klang musik dran bilder fanus roles rollen mafia eyes narrsync mafton mafwahl mafzufall mafbild passt tag full avtest stirn wortbombe randfaelle waketest endtest e2e"
WANT=${*:-$ALL}
PORT=3011 VOICE_KEY=testkey "$N" server.js >/dev/null 2>&1 & P1=$!
PORT=3012 VOICE_KEY=testkey "$N" server.js >/dev/null 2>&1 & P2=$!
AI_MOCK=1 PORT=3997 "$N" server.js >/dev/null 2>&1 & P3=$!
trap 'kill $P1 $P2 $P3 2>/dev/null' EXIT
sleep 1.5
fails=0
for t in $WANT; do
  f=tests/$t.js; [ "$t" = tag ] && f=tests/tagtest.js
  rm -rf "$TMP"/chrome-*
  out=$("$N" "$f" 2>&1); code=$?
  sum=$(echo "$out" | grep -E 'bestanden|OK, ' | tail -1)
  if [ $code -ne 0 ] || echo "$out" | grep -qE '^FAIL|^  ✗|ABBRUCH|, [1-9][0-9]* FEHLER'; then
    fails=$((fails+1)); echo "✗ $t: ${sum:-Exit $code}"; echo "$out" | grep -E '^FAIL|✗|ABBRUCH|Error' | head -15 | sed 's/^/    /'
  else echo "✓ $t: $sum"; fi
done
echo; [ $fails -eq 0 ] && echo "Alle grün." || echo "$fails Test(s) rot."
exit $fails
