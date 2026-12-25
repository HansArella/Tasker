# Due Sheet

Make today count. Due Sheet is a task planner that reads the assignment emails Canvas sends to your Gmail and turns each one into a task that waits for your OK. It also works on its own as a normal task sheet with a calendar, reminders and charts.

- **Website:** `docs/` is the whole web app. Turn on GitHub Pages and it is live.
- **Mac app:** `desktop/` wraps the same page in a real Mac app (Apple Silicon).

## Privacy

- Your tasks are stored in your Due Sheet account on the server. They are **not** end-to-end encrypted: an admin can view a student's tasks, and so can whoever runs the server. Your password is stored only as a salted hash.
- Your Gmail access stays on your device and is never sent to the Due Sheet server.
- Gmail access is **read-only** and only used to find emails from `instructure.com` (Canvas). The app never sends, deletes or changes mail.
- Your Google keys are never in this repository. You paste your own into the app.

## Put the website online (GitHub Pages)

1. Push this repository to GitHub.
2. Repository **Settings → Pages → Build and deployment → Deploy from a branch**. Choose branch `main` and folder `/docs`, then Save.
3. After a minute the site is at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

## Login room

Both the website and the Mac app open on a login page in the Artwork theme: a framed Mona Lisa on the left, the login panel on the right.

- **Name** and **Password**. The first time, you create an account; after that you sign in with it on any device.
- Her eyes close while you type the password (Show password makes her peek) and open again when you leave the bar. A wrong name or password opens her eyes, flattens her smile and shakes the panel.
- A correct login turns the white panel into an ornate gold gallery door, which opens.
- If Gmail is not connected yet, the doorway shows **Connect to Google**. It opens Google's account chooser and connects Gmail by itself. If Gmail is already connected, the door opens and takes you straight in.
- The painting is an illustration drawn for this project (the original is public domain).

## Accounts and passwords

- Forgot your password? An admin can reset it from the dashboard. Nobody can read it.
- After 5 wrong passwords, that name is locked on that network for 15 minutes. More limits are listed in `server/README.md`.
- Admins use the whole app like everyone else, plus a dashboard: list accounts, view a student's tasks (read-only), reset passwords, delete accounts.
- Tasks saved by the old offline version stay in that browser until you import them, when you sign in or under **Accounts → Old tasks**. You need the old password.
- In the Mac app, the Gmail sign-in and Google keys are encrypted with a key kept in the macOS Keychain. Each Due Sheet account has its own Gmail sign-in. After an update, macOS may ask to allow access to "Due Sheet Safe Storage".

## One-click "Connect Google"

You make the Google keys **once**, put them where the app can find them, and from then on connecting is a single click.

1. [Google Cloud Console](https://console.cloud.google.com) → create a project → **APIs & Services → Library → Gmail API → Enable**.
2. **OAuth consent screen**: External, add your own Gmail as a **Test user**, and add the scope `https://www.googleapis.com/auth/gmail.readonly`.
3. **Credentials → Create credentials → OAuth client ID**. Make one of each type you need:

| For | Type | Where the key goes |
| --- | --- | --- |
| The website | **Web application**, with the authorized JavaScript origin `https://YOUR-USERNAME.github.io` (no path, no trailing slash) | `docs/google-config.json` → `"webClientId"` (a client ID is public, it is safe to commit) |
| The Mac app | **Desktop app** | `desktop/google-desktop.json` → `"clientId"` and `"clientSecret"` (copy `google-desktop.example.json`; the real file is git-ignored) |

After that, **Accounts → Connect Google** is the only step. The website opens Google's account picker; the Mac app opens your normal browser, then comes back and starts reading your Canvas emails. The Mac app stays connected and checks Gmail by itself.

No key file? Both apps still work: **Accounts** shows boxes where you can paste the keys once, and the Mac app remembers them.

The app built on GitHub contains no Google secret, because this repository is public. Paste your Desktop client ID and secret into the app once.

While the Google project is in Testing mode, Google ends the sign-in after about 7 days. Tap **Connect Google** again.

## Build the Mac app

On GitHub: **Actions → Build Mac app**, open the newest run and download **Due-Sheet-mac-arm64** (you need to be signed in to GitHub). A new build starts whenever `desktop/` or `docs/` changes on `main`, or with **Run workflow**. Builds are kept for 30 days.

On your own Mac:

```bash
cd desktop
npm ci
npm run package          # creates desktop/out/Due Sheet-darwin-arm64/Due Sheet.app
codesign --force --deep --sign - "out/Due Sheet-darwin-arm64/Due Sheet.app"
```

If macOS blocks a downloaded copy, run once: `xattr -cr "/Applications/Due Sheet.app"`.

To try it without packaging: `cd desktop && npm install && npm start`.

## Where things are

| Path | What |
| --- | --- |
| `docs/index.html` | the app (HTML, CSS and JavaScript) |
| `docs/duesheet-skin.js` | the visual skin and animated background |
| `docs/google-config.json` | your public Web client ID for the website |
| `desktop/main.js` | Mac app: window, backup file, Gmail sign-in |
| `server/` | the server: Cloudflare Worker and database schema |
| `tests/` | automated tests |
| `desktop/scripts/prepare.js` | copies `docs/` into the Mac app and bundles the fonts |
