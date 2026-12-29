# Online parts: accounts, leaderboard, web host

- `database/schema.sql` tables and rules. `make-levels.js` writes `levels.sql` (score limits per level, gear list) and `send-it-database.sql` (all three, to paste). `ghosts.sql` adds the saved flight paths friends race. Run it whenever a level, wing or motor is added or changed: a level or gear the database doesn't know can't post scores.
- `email/sign-in-email.html` the sign-in email. `host/` files for the repository: `wrangler.jsonc` in the top folder; `_headers` and `.assetsignore` inside `game/`.
- The game's side is `game/account/`. `config.js` holds the address and public key. While it's empty, only this phone's flights show.
- Take a cheater off the boards: `update send_it.players set hidden = true where name = '...'`.
- **Friends**: `code` is what's in a player's share link and adds at once; `tag` is what search and boards hand out and can only ask. Neither may ever be returned in place of the other. After a no or a removal, only the one who said it can start again, and the other still reads 'asked'. Searches, asks and links used: 150 an hour each player.
- **Share links**: `worker/worker.js` runs only for `/f/...`, `/g/...` and `/live/...` (`host/wrangler.jsonc`); the last two are group flights, in `worker/rooms.js`. In the repository it stays at `online/worker/worker.js`, and `sync.sh` copies both. It sets the `_headers` values itself, so change both together. `worker/make-previews.js` draws `game/links/`. Try it for real: `npx wrangler dev --local --var DATA:http://localhost:8100` with gate.js running.
- Tests: `game-tests/online/`. `node friends-api.js` and `node friends-ui.js` cover friends. `bash up.sh` starts the real Supabase database, sign-in and API software in Docker, `node gate.js` serves the game with them, then `node api.js` (rules) and `node ui.js` (screens).
- The daily flight is one level, `daily`, whose rows keep the day in `week`; `post_score` and `board` take `p_day`. Its limit is the widest of the next year of flights, so rerun `make-levels.js` after level edits, a new line in `DRAW` (daily.js), or once a year.
- **Notes about flights and errors**: `database/notes.sql` (after schema.sql, safe to run again). Tables `flights`, `visits`, `errors`; `note()` is open to everyone, with every field checked, at most 6,000 flights and 6,000 visits a day and 1,000 different errors, and everything deleted after 90 days. `stats()` answers only accounts in `send_it.watchers`. `sync.sh` must stamp the release into `game/notes.js`: `sed -i "s/const VERSION = 'dev'/const VERSION = '$(date -u +'%Y-%m-%d %H:%M')'/" game/notes.js`. Test: `game-tests/online/notes.js`.
- **PostHog**: `database/posthog.sql` (after notes.sql, safe to run again) copies the notes to PostHog every five minutes, from the database, never from the game. Off until `send_it.posthog` has a row; the top of the file says how to start and stop. Events: `game opened`, `flight ended`, `$exception`. `own` marks Chris's devices. App notes are left out unless `send_it.posthog.app` is true. The app's Privacy link opens the page on the website, so that page is the one to keep right. Waiting or refused events sit in `send_it.outbox`. Test: `game-tests/online/posthog.js`.

- **Name filter**: the one word list is `worker/names.js` (`PART`: blocked anywhere in a word; `WHOLE`: only as its own word). Rooms use it directly; `node database/make-names.js` turns it into `names.sql` for the database. To block or free a word: change the list, run make-names.js, run `node names-check.js` in game-tests/online, run names.sql on the live database, publish. Freeing a word also needs `delete from send_it.blocked_words where word = '...'`. A refused name becomes 'Pilot 1234' and the game says so (News `name refused`). Existing names are only checked when they're next saved. Screen check: `names-ui.js`.

## Apple on the website

`Online.apple` in `account/online.js` uses Apple's own script in a pop-up, so there is no secret key and nothing to renew. The Services ID is `apple` in `account/config.js`; without it the button isn't drawn. Every web address the game runs at has to be listed on that Services ID in Apple's developer site, and Supabase's Apple Client IDs must hold both it and the iPhone app's bundle ID. Test: `apple-ui.js`.

Connect Apple (in the account window, website only) makes Apple open the pilot that's signed in. If Apple already opens another pilot, that one is joined in and deleted: `online/database/join.sql`, all in one step. It asks first when the other pilot has scores or friends. It doesn't use Supabase's "Allow manual linking", so that stays off. Tests: `join-api.js`, `connect-ui.js`.

Deleting an account also cancels its Apple sign-in, which Apple requires of apps. The Supabase function `apple` (`online/functions/apple/index.ts`) does it, with `database/apple.sql`. It needs one secret, set only in Supabase: `APPLE_KEY`, the whole .p8 file of the Sign in with Apple key "Send It account deletion" (its ID is in the function). The key doesn't expire. Without it, accounts are still deleted and the player is told how to cancel in Settings. Test: `delete-api.js`, `delete-ui.js`; gate.js has a pretend Apple. A new web address must be added to `SITES` in the function too.

## Emailed sign-in

Hidden until Supabase can send the emails. To turn it on: set up the sender and the template in `email/`, put `email: true` in `account/config.js`, say again in `account/privacy.html` who sends the emails, and change "Been here before with Google?" in boards.js.

## Reporting and blocking

`database/safety.sql` (after schema.sql, names.sql, ghosts.sql and notes.sql), with the `blocks` table and the checks for it in schema.sql. The game's side is `game/account/safety.js`. Reports show on `/stats/`, for `send_it.watchers` only: close it, take a name down, suspend a player, or keep a phone out of group flights, and let either back in. Nothing happens to anyone until someone there decides.

- Boards and friends know a player by tag. Group flights know a phone by `id`, a print of a secret pass the phone keeps (`print` in `worker/rooms.js`). The two are never matched, so suspending a player doesn't keep them out of a group, and the other way round.
- The room asks `may_group` once for each phone that comes in. If the database can't answer in 1.5 seconds, it lets them in.
- To release: in one go on the live database, `begin;` schema.sql, safety.sql, join.sql `commit;`, and only then publish the game. The other way round, reports fail and boards still work.
- The email to Chris: `worker/alerts.js` runs every 15 minutes, asks `report_alert`, and emails hello@senditppg.com about a new report, plus a reminder at 14:00 UTC each day while any is waiting. The address must stay verified under Email Routing, Destination addresses, in Cloudflare. No key involved. To turn it off, take `triggers` out of wrangler.jsonc. Test: `game-tests/online/alerts.js`.
- A suspended player who deletes the account and signs in again starts clean.
- Tests: `safety-api.js`, and `safety-ui.js` (needs wrangler dev on 8787 with `--var DATA:http://localhost:8100`).
