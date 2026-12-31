#!/bin/bash
# Builds the app, opens it in the iPhone simulator, checks it from the inside and takes pictures.   bash simulator.sh [outFolder]
# Needs a Mac with Xcode 26 or later. GitHub runs it too: .github/workflows/iphone-app.yml
set -eo pipefail
OUT=$(mkdir -p "${1:-shots}" && cd "${1:-shots}" && pwd); cd "$(dirname "$0")"; ID=com.chrisoverstreet.sendit
xcodebuild -version; plutil -lint SendIt.xcodeproj/project.pbxproj Info.plist SendIt/SendIt.entitlements SendIt/PrivacyInfo.xcprivacy
PHONE=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; l=[p for r in sorted(d) if 'iOS' in r for p in d[r] if p['name'].startswith('iPhone')]; print(next((p for p in reversed(l) if p['name'].endswith('Pro')), l[-1])['udid'])")
xcrun simctl boot "$PHONE" 2>/dev/null || true
xcodebuild -project SendIt.xcodeproj -scheme SendIt -configuration Debug -destination "id=$PHONE" -derivedDataPath build CODE_SIGNING_ALLOWED=NO build > "$OUT/build.log" 2>&1 || { grep -E "error:|warning:" "$OUT/build.log" | sort -u; tail -30 "$OUT/build.log"; exit 1; }
grep -E "warning:" "$OUT/build.log" | sort -u || true
xcrun simctl bootstatus "$PHONE" -b > /dev/null; xcrun simctl install "$PHONE" build/Build/Products/Debug-iphonesimulator/SendIt.app
# A copy of progress with nothing saved in the page yet: what a player has after the game's address changes
KEPT="$(xcrun simctl get_app_container "$PHONE" $ID data)/Library/Application Support"; mkdir -p "$KEPT"; echo '{"sendit-check-moved":"yes"}' > "$KEPT/progress.json"
FILE="$(xcrun simctl get_app_container "$PHONE" $ID data)/Documents/check.json"
# Opens the app, runs a script once the game is ready, waits for its answer (cloud Macs can be very slow) and takes a picture.   look name script
look() {
  rm -f "$FILE"; xcrun simctl launch --terminate-running-process --stdout="$OUT/$1.log" --stderr="$OUT/$1.log" "$PHONE" $ID -check "$(printf %s "$2" | base64 | tr -d '\n')" $3
  for i in $(seq 150); do [ -s "$FILE" ] && break; sleep 2; done; sleep 2; xcrun simctl io "$PHONE" screenshot "$OUT/$1.png"
  [ -s "$FILE" ] || { echo "WRONG: no answer from the game in \"$1\""; FAILED=1; }; grep "^APP" "$OUT/$1.log" || true
}
look flight "$(cat simulator-check.js)"; cp "$FILE" "$OUT/check.json" || true
look cut "return 'ok'" "-cut YES"   # the first load is cut off partway, and the app has to open the page again
look home "return 'ok'"; look signin "Panels.signIn(); return 'ok'"
look settings "document.getElementById('tab-help').click(); document.getElementById('tab-settings').click(); return 'ok'"
look first "sendIt.play('river', undefined, undefined, First.TRIP); await new Promise(ok => setTimeout(ok, 4000)); return sendIt.course.trip === First.TRIP && !sendIt.state.ground ? 'ok' : 'WRONG'"; ! grep -q WRONG "$FILE" || { echo "WRONG: the first flight didn't start in the air"; FAILED=1; }
look night "localStorage.setItem('sendit-sky', '\"night\"'); if (!sessionStorage.getItem('again')) { sessionStorage.setItem('again', '1'); location.reload(); return ''; } sendIt.play('flyin', 'pudding'); await new Promise(ok => setTimeout(ok, 6000)); return 'ok'"
look loop "sendIt.play('beach', 'pudding'); const C = sendIt.course, o = C.obstacles.find(o => o.type === 'loopCoaster'), p = C.points.find(p => p.s > o.s - 60); await new Promise(ok => setTimeout(ok, 1500)); Object.assign(sendIt.state, { ground: false, up: true, rise: 1, air: 20, x: p.x, y: p.y, z: p.z, heading: p.heading, speed: 10 }); await new Promise(ok => setTimeout(ok, 2500)); return 'ok'"
look safety "Safety.open(); return 'ok'"; xcrun simctl terminate "$PHONE" $ID
# Small copies in the log, for anyone who can read that but can't download files
if [ -n "$CI" ]; then for f in "$OUT"/*.png; do sips -s format jpeg -s formatOptions 60 -Z 1100 "$f" --out /tmp/small.jpg > /dev/null; echo "PICTURE $(basename "$f" .png) $(base64 -i /tmp/small.jpg | tr -d '\n')"; done; fi
cat "$OUT/check.json" && ! grep -q WRONG "$OUT/check.json" && [ -z "$FAILED" ]
