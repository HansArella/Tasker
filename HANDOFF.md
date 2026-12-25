# HANDOFF：Due Sheet v1.5（後端 + 管理員）

## 目前目標
加入雲端後端與管理員功能。學生用「名字＋密碼」登入伺服器，任務同步到雲端；管理員可看所有使用者、唯讀檢視其畫面、重設密碼、刪除帳號。建立管理員需要一組「管理員密碼」（只有你知道，未寫入任何檔案）。

## 修改的檔案與原因
- `server/worker.js` + Cloudflare D1 `duesheet`：帳號、登入、任務同步、管理員 API（清單／唯讀檢視／重設／刪除／封鎖建立管理員）。API：https://api.duesheet.workers.dev
- `index.html`：登入室改為連到伺服器驗證；新增管理員後台與「Create an admin account（輸入管理員密碼）」選項；密碼只留在使用者的裝置，伺服器只存單向雜湊，資料存在伺服器。
- `server/worker.js`、`server/schema.sql`：限制密碼與管理員密碼的錯誤次數（同一名字＋同一網路錯 5 次鎖 15 分鐘；另有整個網路、整個名字、管理員密碼的上限）。新增 `limits` 資料表，只存加密雜湊，不存 IP 或名字；管理員重設密碼會解除該名字的鎖定。**程式已完成並測試，尚未部署。**
- `tests/limits.mjs`、`tests/harness.mjs`：錯誤次數限制的測試（32 項通過）。
- `google-config.json`：已填入 Web client ID，網站按一下即可選 Google 帳號。

## 已知 bug / 風險
- 此環境連不到 workers.dev，實際「瀏覽器 ↔ 伺服器」的連線需你在真機測試（本地已用真 client ＋真 worker 邏輯跑過 13 項測試通過）。
- 依你的決定，資料改為伺服器可讀（非端對端加密）：管理員與伺服器端看得到任務內容；密碼仍只存雜湊、永不可讀。
- 改版前存在瀏覽器裡的舊任務尚未匯入新帳號（資料還在該瀏覽器，請勿清除）。
- 檔案被攤平在根目錄，需還原資料夾結構才能打包 Mac app。
- Mac app 尚未用新版 `index.html` 重新打包。
- 用新登入重新打包 Mac app 時，必須同時修正 Gmail：舊登入會提供加密金鑰，新登入沒有，Gmail 登入會無法儲存。已決定改用 macOS 鑰匙圈。
- 管理員帳號只看得到後台，舊任務要匯入另一個學生帳號。
- 你說「Done」後，我會呼叫 `/api/admin/seal` 封鎖建立新管理員，並把「Create admin」從登入畫面移除。
- 不要把管理員密碼或金鑰寫進這個公開 repo。

## 下一步
- 你同意後部署步驟 1：先在 D1 建立 `limits` 資料表，再上傳 Worker，最後設定每小時清理。
- 步驟 2：匯入舊任務。步驟 3：還原 `docs/`、`desktop/` 並打包 Mac app 1.5.0。
- 你實測 https://hansarella.github.io/Tasker/ （更新後請用 Cmd+Shift+R）：學生註冊 → 進 App；點「I already have an account」以管理員身分登入 → 看後台。
- 需要時用新 `index.html` 重新打包 Apple Silicon Mac app。
- 你說「Done」→ 封鎖建立管理員並確認檔案中不再出現該選項。
