# cookbook — 我的食譜

個人食譜蒐集網站。食譜資料存在 Google Sheets，網站以 Google 登入（OAuth）存取使用者透過 Picker 選的 Sheet（drive.file＋userinfo.email＋userinfo.profile，email 用來區分標記與留言是誰寫的、名字與帳號圖用來在點反應藥丸時列出點反應的人與標示留言作者）；
封存、菜單、已存菜單、標記與留言同步會寫入該 Sheet（需編輯權限，唯讀分享者寫入會失敗）；
只有被分享該 Sheet 的 Google 帳號能存取，程式碼公開不影響資料權限。

- Sheet 分頁（schema v2）：`_cookbook_meta`（版本標記）、`recipes`（16 欄，含 source_platform / source_author_id / source_author_name / contributor_id）、`contributors`（穩定收錄者身分，不存明文 email）、`menu`、`menu_history`（已存菜單，沒有名稱欄，日期與餐別記在 uses；舊 8 欄格式停止自動遷移與寫入，需獨立備份處置）、`marks`（一列一反應，取消保留列與時間戳）、`comments`（留言，一則一列，parent_id 是引用回覆的原留言 id，刪除以 status=deleted 同步墓碑）；`editors` 為 v1 legacy 備份，不再作身分 key。完整表頭見 `schema.json`。
- 一道食譜一列；ingredients、steps、notes 內以換行分項；tags 以逗號分隔。
- 詳細頁留言區上方有「相似料理」：開啟時即時以權重計算（名稱共同詞組最重，主食材、烹調方式與其他標籤次之），不另存關聯欄位，已封存料理不列入，點按進該料理詳細頁。

## 資料格式版本（schema v2 / contract 2.0.0）

- 唯一機器可讀規格是 `schema.json`；文件優先順序：`schema.json` ＞ `skills/cookbook-keeper/SKILL.md` ＞ `docs/agent-onboarding.md` ＞ 本 README。衝突時停下回報，不要挑一份硬寫。
- `_cookbook_meta` 明確標版本；meta 缺失的既有表視為 v1 雙讀，agent 不自行遷移或切版（見 onboarding 的 v1 寫入政策）。meta 損壞、契約不支援或版本較新時整體停寫；未知／legacy 表頭該分頁停寫、pending 保留；已知欄位完整加自訂尾欄可只寫已知範圍並保留尾欄。
- 日期新寫入 ISO 8601 帶時區，舊 naive 視為 Asia/Taipei；文字以 RAW／字面值寫入並寫後讀回。破壞型變更需備份、明確遷移、驗證與使用者同意。
- 新 agent（不支援專用 skill 也可）從 `docs/agent-onboarding.md` 開始：能力預檢、建表順序（meta 最後寫）、標準範例、查重與故障回報格式都在那裡。

## 檔案

- `index.html`：App 本體（列表、搜尋、標籤、詳細頁、離線快取）
- `schema.json`：Sheet 資料格式規格（schema v2 / contract 2.0.0）
- `docs/agent-onboarding.md`：新 agent 導入、能力預檢、標準範例與故障復原
- `skills/cookbook-keeper/SKILL.md`：給共編 agent 的寫入規則（含寫入前表頭檢查）
- `config.js`：GOOGLE_CLIENT_ID 與 DEFAULT_SHEET_ID
- `manifest.webmanifest`、`sw.js`、`icons/`：安裝到主畫面與離線殼層
- `docs/roadmap.md`：未完成與延後項目索引（issues 管要做的事、文件管計劃與決策）
- `docs/future-risks.md`：未來可能的問題與應變計劃（觸發條件／屆時計劃／現在不做的原因）

## 一般使用者

開啟網站登入，在 Picker 選自己的 cookbook Sheet（或先用網站「建立自己的」提示詞請 agent 建表）；想共編，把 Sheet 分享編輯權限給對方帳號，再傳網站連結（可帶 `?sheet=<Sheet ID>`）。iPhone 可用 Safari 分享 → 加入主畫面。

## 自架維護者設定

1. Google Cloud：建專案、啟用 Google Sheets／Picker API、設定 OAuth 同意畫面、建立「網頁應用程式」OAuth 用戶端，授權 JavaScript 來源填網站網域。
2. 把用戶端 ID 填入 `config.js` 的 GOOGLE_CLIENT_ID。
3. 部署靜態檔案到 HTTPS 網站；資料契約與 agent 流程見 `docs/agent-onboarding.md`。

## 分享給別人

1. 在 Google Sheets 把食譜 Sheet 分享給對方的 Google 帳號（檢視權限可讀；要封存/菜單/已存菜單同步需編輯權限）。
2. 傳網站網址給對方（可帶 `?sheet=<Sheet ID>`）；對方用自己的帳號登入並在 Picker 選該 Sheet 即可存取。
   每一頁有獨立 hash 網址（例如 `#/recipe/<食譜 id>`、`#/menu`、`#/saved`），支援瀏覽器上一頁／下一頁、重新整理停在原頁；分享指定頁可用 `?sheet=<Sheet ID>#/recipe/<食譜 id>`，對方登入選表後會停在該頁（仍需該 Sheet 的分享權限）。
   取消 Sheet 分享後，對方立即無法再讀取（離線快取除外）。

## 第三方授權

「再挑戰」反應 icon 使用 Lucide `rotate-ccw`（ISC 授權），聲明見 `THIRD_PARTY_NOTICES.md`。
