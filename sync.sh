#!/bin/bash
# Brings the project's shared folder into this repository. Usage: bash sync.sh [sharedFolder]
set -e
S=${1:-/mnt/project-files}; cd "$(dirname "$0")"
T=$(mktemp -d); cp -r game/_headers game/.assetsignore game/.well-known "$T/"
test -f "$S/game/index.html"
rm -rf game game-tests
cp -r "$S/game" game; cp -r "$S/game-tests" game-tests; cp -r "$T/_headers" "$T/.assetsignore" "$T/.well-known" game/
cp -r "$S/online/database" "$S/online/email" online/
cp -r "$S/online/worker" "$S/online/functions" online/; cp "$S/online/host/wrangler.jsonc" .   # share links

# The private test link has parts that must never be public: everything in game/preview/, and the shortcut that opens all gear.
rm -rf game/preview; sed -i '/preview\//d' game/index.html
sed -i '/let taps = \[\], word;/d' game/screens.js
sed -i "s/ all = !!localStorage.getItem('sendit-open-all');//" game/player/player.js
sed -i '/For testing before launch/d; /^ *openAll: () =>/d' game/player/player.js
sed -i "s/const VERSION = 'dev'/const VERSION = '$(date -u +'%Y-%m-%d %H:%M')'/" game/notes.js   # so error reports say which release they came from
rm -f game-tests/people.js
if grep -rniE "openAll|open-all" game --include=*.js --include=*.html --include=*.css; then echo "STOP: something private is still in the public copy"; exit 1; fi
for f in $(find game -name '*.js'); do node --check "$f"; done
echo "Public copy is ready"
