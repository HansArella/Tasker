# Due Sheet

Task planner that turns Canvas assignment emails into tasks. Live site: https://hansarella.github.io/Tasker/ (GitHub Pages from `main`, so a push to `main` goes live).

## Files
- `docs/`: the website. Edit files here. Until GitHub Pages is switched to `/docs`, the root holds an identical copy that Pages still serves: copy changes over, and delete the root copies after the switch.
- `docs/index.html`: the whole client. The first inline `<script>` is the login room, server sync and admin dashboard (`room`, `boot`, `adminApp`) and the import of old browser tasks (`DSOLD`). The `text/plain` block `#ds-app` is the task app; it is only started after sign-in.
- `docs/duesheet-skin.js`: themes, including Artwork. The login page reads its background shader from here, so keep `const FS=` intact.
- `docs/google-config.json`: Google web client ID (public, not a secret).
- `server/worker.js`, `server/schema.sql`: Cloudflare Worker `api` with D1 database `duesheet`. Pushing does NOT deploy it; deploy separately. See `server/README.md`.
- `desktop/`: Electron Mac app (Apple Silicon). `scripts/prepare.js` copies `docs/` into it. `.github/workflows/mac-app.yml` builds, tests and zips it. Gmail sign-in is stored with `safeStorage` (Keychain), one file per account.

## Test
`node tests/desktop.mjs` drives the real Mac app code (first `npm ci && npm run prepare-app` in `desktop/`; on Linux prefix `xvfb-run -a`).

`node tests/admin.mjs` checks that admins get the whole app plus the dashboard, the Google connect flow with a stand-in Google, and failed loads. The four test files use different ports, so they can run at the same time.

`node tests/import.mjs` checks the import of tasks saved by the old offline version. It creates its data with the real old page from commit `9eb7bbd`, so it needs full git history.

`node tests/limits.mjs` checks the limits on wrong passwords and admin codes (no browser needed). `tests/harness.mjs` builds the test database from `server/schema.sql`.

`node tests/e2e.mjs` (Node 22+, `npm i -g playwright`, then `npx playwright install chromium`). It runs the real Worker code on in-memory SQLite and drives the real page. Also check the UI at 1440px and 390px.

## Rules
- This repo is public. Never commit passwords, the admin code, their hashes, or `google-desktop.json`.
- Passwords are stored only as salted hashes and are never shown. Admins can reset them.
- Gmail is read-only, only reads mail from instructure.com, and its tokens stay in the user's browser.
- "View as" is read-only and for student accounts only; the server refuses it for other admins.
- Never start the app with an empty or cached list when loading from the server fails. The next save would overwrite the real tasks.
- The admin dashboard shares a page with the task app CSS. Use `a-` class names; generic ones like `.gh` or `.list` collide and vanish on phones.
- Keep the Mona Lisa as drawn: short neck, small eyes and mouth, no lines above or under the eyes, visible hand. No brown backgrounds.
- Keep the Artwork look. Avoid generic AI styling: stock gradients, glass cards, sparkle icons, emoji, buzzwords.
- UI text is English. When writing Chinese, use Traditional Chinese.
- Ask questions in numbered rounds with a recommended answer before big design changes.
- After code changes, update `HANDOFF.md` (Traditional Chinese, 4 short sections).
