# Send It

A paramotor game for phones. Plain scripts, no build step.

- `game/` is the whole site. Cloudflare puts it online on every push to `main` (`wrangler.jsonc`). How the code is split: `game/README.md`.
- `online/` has the database rules, score limits and sign-in email for Supabase: `online/README.md`.
- `game-tests/` has the checks.
- `sync.sh` copies the shared project folder here and takes out what must not be public (test shortcut, `game/preview/`). Always use it; never copy `game/` by hand.

All rights reserved: you can read the code, but not reuse it. See `LICENSE`.
