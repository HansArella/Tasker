# HANDOFF：Due Sheet v1.5（後端 + 管理員）

## 目前目標
加入雲端後端與管理員功能。學生用「名字＋密碼」登入伺服器，任務同步到雲端；管理員可看所有使用者、唯讀檢視其畫面、重設密碼、刪除帳號。註冊只能建立學生帳號，已無法從網頁或 API 建立管理員。

## 修改的檔案與原因
- `server/worker.js` + Cloudflare D1 `duesheet`：帳號、登入、任務同步、管理員 API（清單／唯讀檢視／重設／刪除）。API：https://api.duesheet.workers.dev
- `index.html`：登入室改為連到伺服器驗證；新增管理員後台；密碼只留在使用者的裝置，伺服器只存單向雜湊，資料存在伺服器。
- `server/worker.js`、`server/schema.sql`：限制密碼的錯誤次數（同一名字＋同一網路錯 5 次鎖 15 分鐘；另有整個網路、整個名字的上限）。新增 `limits` 資料表，只存加密雜湊，不存 IP 或名字；管理員重設密碼會解除該名字的鎖定。**已於 2026-12-25 部署。**
- `index.html`：學生可匯入舊版存在瀏覽器的任務（`ds_data`、`ds_lock`）。登入時先試剛輸入的密碼，不符才詢問舊密碼；選「Not now」後可在 Accounts 頁匯入。伺服器確認儲存後，才詢問是否刪除舊資料。**已於 2026-12-25 上線。**
- `index.html`：管理員現在可使用完整 App（任務、日曆、Google 連接、匯入舊任務），上方「Admin」按鈕開啟後台，「My tasks」返回。讀取任務失敗時顯示「Try again」，不再以空白清單開啟。**已於 2026-12-25 上線。**
- `server/worker.js`：「View as」只限學生帳號，不能查看其他管理員的任務。**已於 2026-12-25 部署。**
- `tests/admin.mjs`：以上功能的測試（21 項通過），Google 以模擬方式測試。
- `tests/import.mjs`：用真正的舊版頁面產生資料來測試匯入（34 項通過）。
- `tests/limits.mjs`、`tests/harness.mjs`：錯誤次數限制的測試（32 項通過）。
- `server/worker.js`、`server/schema.sql`（**已於 2026-12-25 部署**）：使用者清單改由資料庫計算數量，單一異常帳號不再使後台失效；限制新帳號數量（同一網路每小時 40 個、全部每天 200 個）與輸入長度；每個帳號保留最新 10 個登入；重設密碼時同時進行的登入會失效；新增 `/api/password`；管理員重設的密碼為臨時密碼。新增 `temp_passwords` 資料表。
- `index.html`（**已於 2026-12-25 上線**）：載入的任務先經 `tidy` 清理，避免執行惡意內容；只接受真正來自 instructure.com 的信件，驗證失敗的信件不能更改截止日期；過大的信件不再使頁面停住；Accounts 可更改密碼；管理員重設後須自選新密碼。
- `README.md`：更正隱私說明（任務存在伺服器，管理員看得到）。
- `tests/security.mjs`（49 項）、`tests/client.mjs`（27 項）：以上修正的測試。
- `index.html`、`server/worker.js`（**已於 2026-12-25 上線**）：只在需要時連線伺服器。登入頁不再連線；開啟 App 由兩次請求減為一次；內容沒變就不儲存；斷線時重試間隔逐次加長；伺服器拒絕儲存時會提示且不重複送出。移除畫面上建立管理員的選項。
- `tests/requests.mjs`（16 項）：計算網頁送出的請求數。
- `index.html`、`server/worker.js`（**已於 2026-12-25 上線**）：重新整理變快。先立即顯示此瀏覽器上次的任務（鎖定、不能編輯也不會儲存），伺服器資料到了才解鎖；不再等待 Google 字型；開啟 App 的資料庫查詢由 4 次減為 1 次；重新整理不再嘗試開啟 Google 視窗。Worker 的 placement 已設為 `aws:us-east-1`，讓程式在資料庫旁執行。
- `tests/speed.mjs`（17 項）：以上功能的測試。
- `index.html`、`duesheet-skin.js`、`server/worker.js`（**已於 2026-12-25 上線**）：動作立即回應，動畫長度完全不變。登入回應直接帶回任務；登出立即回到登入頁，之後才通知伺服器（離線時於下次開啟補送）；後台、「View as」、刪除使用者立即顯示，刪除失敗會復原並提示；Gmail 一次讀取 8 封，之後只檢查新信件（按 Connect Google 會重新檢查 90 天）；後台開啟時暫停後方背景，速度慢的電腦自動降低背景解析度。
- `tests/quick.mjs`（30 項）：以上功能的測試。
- `index.html`、`duesheet-skin.js`（分支 `claude/calendar`，**尚未上線**）：重做日曆。桌面版月曆與當日清單並排，格子內顯示任務名稱，當日清單顯示截止時間；新增 Today 按鈕、鍵盤操作、前後月份日期；每週起始日依地區設定；換月時當日清單跟著換；過午夜自動換到新的一天。修正 Canvas 信件日期：24 小時制、數字日期的 PM、「30 Dec」、「Wed, Dec 30」、中午、跨年，以及不存在的日期不再亂猜。更新後第一次檢查 Gmail 會重讀 90 天的信件以更正日期。任務表格輸入日期不再被打斷。
- `tests/calendar.mjs`（88 項）：以上功能的測試。
- `duesheet-skin.js`（分支 `claude/glass`，包含 `claude/calendar`，**尚未上線**）：新增 Glass 主題，背景、面板、文字全部為液態玻璃。背景是緩慢流動、互相融合的玻璃水滴；標題、數字、日期、任務名稱與選單文字以 SVG 濾鏡做成玻璃字（`cast`）；首頁的球會隨完成進度注水。Chrome 與 Edge 會折射面板邊緣；電腦太慢時自動關閉折射。文字對比以實際畫面測量，請勿調淡。Artwork 仍為預設。首頁「今天」的數字在 Artwork 改為白色。
- `tests/glass.mjs`（19 項）：以上功能的測試。
- `index.html`、`duesheet-skin.js`（分支 `claude/date-picker`，包含 `claude/glass` 與 `claude/calendar`，**尚未上線**）：自製日期與時間選擇器，取代瀏覽器內建視窗，四種主題各有樣式；有任務的日子有圓點，可直接點選常用時間或輸入。每週一律從星期一開始；全站使用台灣時間，國外裝置亦同。
- `google-config.json`：已填入 Web client ID，網站按一下即可選 Google 帳號。

## 已知 bug / 風險
- 2026-12-25 已刪除「建立管理員」功能（網頁、伺服器、資料庫中的雜湊、測試）。唯一的管理員是 HansArella；若忘記其密碼或要新增管理員，只能直接修改 D1 資料庫。
- 分支 `claude/mac-app` 仍含舊的建立管理員程式碼，合併時請以 `main` 為準。
- 日後部署時請先執行 `server/schema.sql`，再部署 `server/worker.js`，最後才推送網頁。
- 分支 `claude/mac-app` 尚未合併，會把網頁複製到 `docs/`；合併前必須先納入本次的 `index.html` 修正。
- 真正的 Google 登入尚未測試（自動測試使用模擬的 Google），需你在自己的瀏覽器確認。
- 依你的決定，資料改為伺服器可讀（非端對端加密）：管理員與伺服器端看得到任務內容；密碼仍只存雜湊、永不可讀。
- Google 網頁用戶端需把 `https://hansarella.github.io` 列為授權的 JavaScript 來源；專案若為測試模式，需把你的 Gmail 加入測試使用者。
- 舊任務在匯入前只存在原本的瀏覽器，請勿清除瀏覽器資料；忘記舊密碼就無法救回。
- 檔案被攤平在根目錄，需還原資料夾結構才能打包 Mac app。
- Mac app 尚未用新版 `index.html` 重新打包。
- 重新打包 Mac app 前，必須先修正 `main.js` 的安全問題（本次只修正網站與伺服器）。
- 用新登入重新打包 Mac app 時，必須同時修正 Gmail：舊登入會提供加密金鑰，新登入沒有，Gmail 登入會無法儲存。已決定改用 macOS 鑰匙圈。
- 2026-12-25 07:20 UTC 有另一個工作階段部署過不同版本的次數限制，已被取代；D1 留下未使用的 `tries` 資料表。同一時間請只用一個工作階段處理本專案。
- 不要把密碼或金鑰寫進這個公開 repo。

## 下一步
- 請實測步驟 1：輸入一次錯誤密碼，再正常登入一次。
- 用管理員帳號匯入舊任務，並實測真正的 Google 連接。
- 步驟 3：還原 `docs/`、`desktop/` 並打包 Mac app 1.5.0。
- 你實測 https://hansarella.github.io/Tasker/ （更新後請用 Cmd+Shift+R）：學生註冊 → 進 App；點「I already have an account」以管理員身分登入 → 看後台。
- 需要時用新 `index.html` 重新打包 Apple Silicon Mac app。
