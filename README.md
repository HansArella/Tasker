# Due Sheet

Make today count. Due Sheet is a task planner that reads the assignment emails Canvas sends to your Gmail and turns each one into a task that waits for your OK. It also works on its own as a normal task sheet with a calendar, reminders and charts.

- **Website:** `docs/` is the whole web app. Turn on GitHub Pages and it is live.
- **Mac app:** `desktop/` wraps the same page in a real Mac app (Apple Silicon).

## Privacy

- Your tasks live only in your browser (or in the Mac app's own folder). Nothing is uploaded anywhere.
- Gmail access is **read-only** and only used to find emails from `instructure.com` (Canvas). The app never sends, deletes or changes mail.
- Your Google keys are never in this repository. You paste your own into the app.

## Put the website online (GitHub Pages)

1. Push this repository to GitHub.
2. Repository **Settings → Pages → Build and deployment → Deploy from a branch**. Choose branch `main` and folder `/docs`, then Save.
3. After a minute the site is at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

## Login room

Both the website and the Mac app open on a login page in the Artwork theme: a framed Mona Lisa on the left, the login panel on the right.

- Two bars: **Name** and **Password**. The first time, you create both (and repeat the password). After that, both must match. The name is a login name, not a secret.
- Her eyes close while you type the password (Show password makes her peek) and open again when you leave the bar. A wrong name or password opens her eyes, flattens her smile and shakes the panel.
- A correct login turns the white panel into an ornate gold gallery door, which opens.
- If Gmail is not connected yet, the doorway shows **Connect to Google**. It opens Google's account chooser and connects Gmail by itself. If Gmail is already connected, the door opens and takes you straight in.
- The painting is an illustration drawn for this project (the original is public domain).

## Password lock

- Your tasks and settings are encrypted on your device (AES-256, key made from your password with PBKDF2, 600,000 rounds). Without the password they are unreadable.
- In the Mac app the Gmail sign-in and your Google keys are encrypted with the same password.
- **Accounts → Security** has *Lock now*, *Change password* and *Lock after N minutes of no activity*. In the Mac app, **Cmd+L** locks too.
- After 3 wrong tries the button makes you wait, a little longer each time.
- **There is no password reset.** If you forget it, *Forgot password?* erases the tasks and the Gmail sign-in so you can start over. Keep a backup (File → Export Data in the Mac app).
- Limits: this protects data stored on the device. On the public website the page code itself is visible to everyone, and a very weak password can still be guessed offline. Pick a long one.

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

For GitHub-built releases, add the repository secrets `GOOGLE_DESKTOP_CLIENT_ID` and `GOOGLE_DESKTOP_CLIENT_SECRET` (Settings → Secrets and variables → Actions); the workflow writes `google-desktop.json` during the build. A Desktop client secret is not confidential in Google's model, but anyone who downloads a public release can read it from the app, so keep the release private if that bothers you.

While the Google project is in Testing mode, Google ends the sign-in after about 7 days. Tap **Connect Google** again.

## Build the Mac app

On GitHub: **Actions → Build Mac app → Run workflow**. To publish a download, push a tag such as `v1.1.1`; the zip is attached to the release.

On your own Mac:

```bash
cd desktop
npm install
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
| `desktop/main.js` | Mac app: window, saved history, Gmail sign-in |
| `desktop/scripts/prepare.js` | copies `docs/` into the Mac app and bundles the fonts |
