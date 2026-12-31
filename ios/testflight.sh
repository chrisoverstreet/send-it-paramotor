#!/bin/bash
# Builds the app for real iPhones, signs it and sends it to TestFlight. Usually run by GitHub: .github/workflows/testflight.yml
# Needs BUILD (a number higher than the last one) or GitHub's RUN number, ASC_KEY, ASC_KEY_ID and ASC_ISSUER_ID.
set -eo pipefail
cd "$(dirname "$0")"; BUILD=${BUILD:-${RUN:+$((RUN + 100))}}; for v in BUILD ASC_KEY ASC_KEY_ID ASC_ISSUER_ID; do [ -n "${!v}" ] || { echo "$v is missing"; exit 1; }; done
ASC_KEY_ID=$(tr -d "[:space:]" <<< "$ASC_KEY_ID"); ASC_ISSUER_ID=$(tr -d "[:space:]" <<< "$ASC_ISSUER_ID")   # a pasted secret can bring a space along
KEY=$(mktemp -d)/key.p8; trap 'rm -f "$KEY"' EXIT; (umask 077; printf '%s\n' "$ASC_KEY" > "$KEY")
SIGN=(-allowProvisioningUpdates -authenticationKeyPath "$KEY" -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER_ID")
# Archived without Apple's signature, because Xcode would sign an archive for development, which needs a phone registered with the account.
# The export signs it for the App Store. It takes the entitlements (Sign in with Apple, share links) from the app itself, so they're put in here.
APP=build/SendIt.xcarchive/Products/Applications/SendIt.app; rm -rf build/SendIt.xcarchive build/out
xcodebuild -project SendIt.xcodeproj -scheme SendIt -configuration Release -destination generic/platform=iOS -archivePath build/SendIt.xcarchive CURRENT_PROJECT_VERSION="$BUILD" CODE_SIGNING_ALLOWED=NO archive > build.log 2>&1 || { grep -E "error" build.log; tail -20 build.log; exit 1; }
codesign --force --sign - --entitlements SendIt/SendIt.entitlements "$APP"
# Once to look at, then once to send
sed 's/<string>upload</<string>export</' ExportOptions.plist > build/Look.plist
xcodebuild -exportArchive -archivePath build/SendIt.xcarchive -exportOptionsPlist build/Look.plist -exportPath build/out "${SIGN[@]}" 2>&1 | tail -20
unzip -q build/out/*.ipa -d build/look; codesign -d --entitlements - --xml build/look/Payload/SendIt.app 2>/dev/null | plutil -convert xml1 -o - - | tee build/entitlements.txt
grep -q applesignin build/entitlements.txt && grep -q applinks:senditppg.com build/entitlements.txt || { echo "Sign in with Apple or share links are missing from the signed app"; exit 1; }
xcodebuild -exportArchive -archivePath build/SendIt.xcarchive -exportOptionsPlist ExportOptions.plist -exportPath build/sent "${SIGN[@]}" 2>&1 | tail -20
