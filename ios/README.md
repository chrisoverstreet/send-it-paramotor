# The iPhone app

A small Swift app around the same game. There is no second copy of the game to look after: every build packs `game/` into one page.

- `web/bundle.py` puts `game/index.html` and all its scripts, styles and fonts in one page. Xcode runs it on each build. It stops with a message if the game starts loading a separate file.
- `SendIt/Game.swift` opens that page **at the website's own address**, without asking the network for it. So the game works offline, and sign-in, share links and group flights work as they do on the website, with no change to the game or the server.
- `web/before.js` and `web/after.js` run around the game: vibration, keeping the screen awake while tilting, a copy of progress outside the page, and the Apple button. They only listen to `News`, so game threads don't need to think about the app.
- `SendIt/Haptics.swift` is what each moment feels like.
- iPhone only, portrait only (Chris, 2026-12-28), iOS 17 and up.

## Checks

- `node ios/check-page.js [out.png]`: the packed page in Chromium, offline, with the app's side imitated. Works anywhere, takes seconds. Run it after changing `index.html` or adding a file to the game.
- `bash ios/simulator.sh [folder]`: builds the app, opens it in Apple's simulator, runs `simulator-check.js` inside it and takes pictures. Needs Xcode 26 or later. GitHub runs it on a cloud Mac for each push to `iphone-app` that touches `ios/`.
- Only a real iPhone can show: tilt, vibration, sound with the silent switch on, smoothness.

## Things to know

- **The website changes at once, the app only with a new version.** A level, wing or motor that is only on the website makes the app's daily flight differ from the website's on any day that uses it. Until there is a check for that, start new `DRAW` lines in `daily.js` after the app version that has them is out.
- Links can only open a share, group or daily address (`openLink`), never one that signs someone in.
- `game/preview/` must not be in the app, and `bundle.py` refuses to pack it.

## Before it can go to testers

1. `game/.well-known/apple-app-site-association` has to be on the website (it goes live with a merge to `main`), so share links open the app.
2. Supabase, Authentication, URL Configuration: add `sendit://signed-in` to the redirect addresses, or Google sign-in lands on the website instead of in the app.
3. Supabase, Authentication, Providers: turn on Apple with the client ID `com.chrisoverstreet.sendit`. The app needs no secret for signing in.

4. App Store Connect: the app itself, and an API key saved as the repository secrets `ASC_KEY`, `ASC_KEY_ID` and `ASC_ISSUER_ID`. Then pushing the version to send to the `testflight` branch builds, signs and uploads it (`testflight.sh`). The build number is GitHub's run number plus 100, because Apple needs it to keep rising and the first repository got to 6.

## Before the App Store

- A way to report a player's name and to block someone (guideline 1.2). Names already go through a word filter.
- Deleting an account must also cancel its Sign in with Apple token, which needs a key from the Apple account and a small server function.
- Emailed sign-in has to work, or be hidden in the app.
- `account/privacy.html` has to mention Apple sign-in and the app.
