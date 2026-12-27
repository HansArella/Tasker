# Due Sheet

Task planner that turns Canvas assignment emails into tasks. Live site: https://hansarella.github.io/Tasker/ (GitHub Pages, served from the root of `main`, so a push to `main` goes live).

## Files
- `index.html`: the whole client. The first inline `<script>` is the login room, server sync and admin dashboard (`room`, `boot`, `adminApp`) and the import of old browser tasks (`DSOLD`). The `text/plain` block `#ds-app` is the task app; it is only started after sign-in.
- `oops.js`: one page for every error, also used by `404.html`. Add new errors to `K` with a plain title, what happened, whether the tasks are safe, and what to click. Look at one with `#error-offline` (or another name from `K`) at the end of the address. Errors people can only wait out (`WAIT`) offer a small game in the frame; leave it off errors they can fix themselves. The Play tab runs the same game (`OOPS.play`).
- `sw.js`: keeps a copy of the app on the device for when there is no internet. The internet comes first, so updates show at once. Add every new file the page loads to `FILES` there.
- `duesheet-skin.js`: themes, including Artwork. The login page reads its background shader from here, so keep `const FS=` intact.
- `google-config.json`: Google web client ID (public, not a secret).
- `server/worker.js`, `server/schema.sql`: Cloudflare Worker `api` with D1 database `duesheet`. Pushing does NOT deploy it; deploy separately. See `server/README.md`.
- `main.js`, `preload.js`, `prepare.js`, `package.json`: Electron Mac app (Apple Silicon). These were flattened to the root and expect `desktop/`, `desktop/scripts/`, `desktop/build/icon.icns` and `docs/`, so the build does not run until that layout is restored. The last packaged app is the older offline version.

## Test
`node tests/admin.mjs` checks that admins get the whole app plus the dashboard, the Google connect flow with a stand-in Google, and failed loads. `node tests/security.mjs` checks hostile input, sign-up limits, sessions and password changes on the server (no browser needed). `node tests/client.mjs` checks the page: hostile saved tasks, faked Canvas emails and the password screens.

`node tests/requests.mjs` counts the requests the page makes: none on the login page, one to open the app, and saves only after a change.

`node tests/speed.mjs` checks that a refresh shows the last tasks at once, locked, and never saves before the server's copy is in.

`node tests/quick.mjs` checks that actions answer before the server does: sign-in, sign-out, the dashboard, Gmail checks, and the background on slow computers.

`node tests/calendar.mjs` checks the calendar and every date: 96 months in a time zone with summer time, week start, midnight, adding, and how Canvas due dates are read (add a line there for every new email format).

`node tests/glass.mjs` checks the Glass theme: measured text contrast, phones, browsers without the edge bend, and slow computers.

`node tests/errors.mjs` causes every error and checks its page.

`node tests/play.mjs` checks the Play tab.

`node tests/offline.mjs` checks opening without internet and how the copy is updated.

The test files use different ports, so they can run at the same time.

`node tests/import.mjs` checks the import of tasks saved by the old offline version. It creates its data with the real old page from commit `9eb7bbd`, so it needs full git history.

`node tests/limits.mjs` checks the limits on wrong passwords (no browser needed). `tests/harness.mjs` builds the test database from `server/schema.sql`.

`node tests/e2e.mjs` (Node 22+, `npm i -g playwright`, then `npx playwright install chromium`). It runs the real Worker code on in-memory SQLite and drives the real page. Also check the UI at 1440px and 390px.

## Rules
- Everything runs on Taiwan time (`window.Date` is replaced on devices in other time zones, first script in `index.html`) and weeks start on Monday (`WK`). Use `openPick` and `timeBox` to choose dates and times, never the browser's own date or time inputs.
- Dates are local calendar days. Use `dayOf`, `ymd` and `daysTo`; never add 24 hours to get the next day. `parseDue` returns nothing when a date is unclear, it never guesses. Raise `MAILV` when emails are read differently.
- Keep the animations (door, page wipe, moving background) at their full length. Make things quick by loading behind them, not by cutting them.
- Show the result of an action at once and let the server catch up; undo it and say so if the server refuses.
- Ask the server only when needed. Saves go through `pushState`, which skips unchanged data. Do not add polling.
- Tasks loaded from anywhere go through `tidy` before they reach the page, because the templates put ids and minutes straight into HTML. Escape text with `esc`.
- Canvas emails only count when the real sender address is at instructure.com (`fromCanvas`).
- This repo is public. Never commit passwords, their hashes, or `google-desktop.json`.
- Passwords are stored only as salted hashes and are never shown. Admins can reset them.
- Sign-up only makes students. Do not add a way to create admins in the page or the API.
- Gmail is read-only, only reads mail from instructure.com, and its tokens stay in the user's browser.
- "View as" is read-only and for student accounts only; the server refuses it for other admins.
- A refresh shows this browser's cached list at once, but locked (`inert`) and with saving off (`ready` is false) until the server's copy replaces it. Never unlock or save from an empty or cached list, also when loading fails: that would overwrite the real tasks.
- The database is in eastern North America and may be far from the users. Keep `GET /api/state` to one query.
- The admin dashboard shares a page with the task app CSS. Use `a-` class names; generic ones like `.gh` or `.list` collide and vanish on phones.
- Keep the Mona Lisa as drawn: short neck, small eyes and mouth, no lines above or under the eyes, visible hand. No brown backgrounds.
- Keep the Artwork look. Avoid generic AI styling: stock gradients, glass cards, sparkle icons, emoji, buzzwords. The one exception is the Glass theme, which the owner asked for on purpose: liquid glass everywhere (background, panels, letters), only in that theme. Artwork stays the default.
- UI text is English. When writing Chinese, use Traditional Chinese.
- Ask questions in numbered rounds with a recommended answer before big design changes.
- After code changes, update `HANDOFF.md` (Traditional Chinese, 4 short sections).
