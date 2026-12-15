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

## Connect Gmail

You need your own free Google Cloud project (this app is not a public Google-verified app, so each person uses their own keys).

1. [Google Cloud Console](https://console.cloud.google.com) → create a project → **APIs & Services → Library → Gmail API → Enable**.
2. **OAuth consent screen**: External, add your own Gmail as a **Test user**, and add the scope `https://www.googleapis.com/auth/gmail.readonly`.
3. **Credentials → Create credentials → OAuth client ID**:
   - For the **website**: type **Web application**. Under *Authorized JavaScript origins* add `https://YOUR-USERNAME.github.io` (no path, no trailing slash). In the app, open **Accounts** and paste the client ID.
   - For the **Mac app**: type **Desktop app**. In the app, open **Accounts** and paste the client ID and the client secret. Sign-in opens your normal browser.

While the Google project is in Testing mode, Google ends the sign-in after about 7 days. Use **Reconnect** (Mac app) or sign in again (website).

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
| `desktop/main.js` | Mac app: window, saved history, Gmail sign-in |
| `desktop/scripts/prepare.js` | copies `docs/` into the Mac app and bundles the fonts |
