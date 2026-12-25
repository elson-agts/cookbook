# cookbook — 我的食譜

個人食譜蒐集網站。食譜資料存在 Google Sheets，網站以 Google 登入（OAuth）存取使用者透過 Picker 選的 Sheet（drive.file＋userinfo.email＋userinfo.profile，email 用來區分標記與留言是誰寫的、名字與帳號圖用來在點反應藥丸時列出點反應的人與標示留言作者）；
封存、菜單、已存菜單、標記與留言同步會寫入該 Sheet（需編輯權限，唯讀分享者寫入會失敗）；
只有被分享該 Sheet 的 Google 帳號能存取，程式碼公開不影響資料權限。

- Sheet 分頁：`recipes`（欄位 id / title / tags / ingredients / steps / notes / source_name / source_url / added_date / image_url / editor / archived）、`editors`、`menu`、`menu_history`（已存菜單，欄位 content_id / recipe_ids / titles / uses / created_at / updated_at / status，沒有名稱欄，日期與餐別記在 uses；舊表沒有時網站需要時建立，舊版有 name 欄時網站相容讀取並在寫入時遷移）、`marks`（標記，一人一列 person / marks / updated_at，六種料理標記多人加總、已存菜單「喜歡」，marks JSON 另含該人的 Google 名字與帳號圖，舊表沒有時網站需要時建立）、`comments`（留言，一則一列 id / target_type / target_id / parent_id / author_email / author_name / author_avatar / body / created_at / updated_at / deleted_at / status / client_mutation_id，料理與已存菜單共用對話模式，parent_id 是引用回覆的原留言 id、回覆接在最新訊息後，刪除清空 body 並以 status=deleted 同步墓碑、畫面完全消失，舊表沒有時網站需要時建立，讀取以 1000 列分段連續讀）
- 一道食譜一列；ingredients、steps、notes 內以換行分項；tags 以逗號分隔。
- 詳細頁留言區上方有「相似料理」：開啟時即時以權重計算（名稱共同詞組最重，主食材、烹調方式與其他標籤次之），不另存關聯欄位，已封存料理不列入，點按進該料理詳細頁。

## 資料格式版本（schema v1）

- 機器可讀規格在 `schema.json`（schemaVersion 1），網站、cookbook-keeper skill 與分享提示詞共用同一份定義，改格式時三處一起改並升版本。
- 版本靠**表頭指紋**辨識，不另設版本分頁：讀各分頁第一列與 `schema.json` 的 `headers`／`legacyHeaders` 比對。表頭相同＝目前版本；缺 optional 分頁或只缺選填尾欄（v1 只有 `recipes.archived`）＝舊版新增型差異，App／agent 自動補齊不需先問；符合 legacy 表頭（如 `menu_history` 舊版有 `name` 欄）網站寫入時遷移；不符合任何已知版本＝異常，不自動修改、不刪資料列，先回報確認。
- 變更原則：新分頁／新欄位只加尾端且選填（新增型）；同欄位換寫法雙讀漸進（格式型）；改名、搬移、刪除欄位是最後手段（破壞型），需備份、遷移步驟與使用者同意。不認識的分頁與尾端多出的欄位一律保留，新舊 agent 混用互不破壞。
- agent 每次寫入前先抓最新 `schema.json` 做表頭檢查，不要用快取舊副本。

## 檔案

- `index.html`：App 本體（列表、搜尋、標籤、詳細頁、離線快取）
- `schema.json`：Sheet 資料格式規格（schema v1）與表頭指紋規則
- `skills/cookbook-keeper/SKILL.md`：給共編 agent 的寫入規則（含寫入前表頭檢查）
- `config.js`：GOOGLE_CLIENT_ID 與 DEFAULT_SHEET_ID
- `manifest.webmanifest`、`sw.js`、`icons/`：安裝到主畫面與離線殼層
- `docs/roadmap.md`：未完成與延後項目索引（issues 管要做的事、文件管計劃與決策）
- `docs/future-risks.md`：未來可能的問題與應變計劃（觸發條件／屆時計劃／現在不做的原因）

## 設定

1. Google Cloud：建專案、啟用 Google Sheets API、設定 OAuth 同意畫面（測試模式，加入使用者 email）、
   建立「網頁應用程式」OAuth 用戶端，授權的重新導向 URI 填網站網址。
2. 把用戶端 ID 填入 `config.js` 的 GOOGLE_CLIENT_ID。
3. iPhone Safari 開啟網站 → 分享 → 加入主畫面。

## 分享給別人

1. 在 Google Sheets 把食譜 Sheet 分享給對方的 Google 帳號（檢視權限可讀；要封存/菜單/已存菜單同步需編輯權限）。
2. 傳網站網址給對方（可帶 `?sheet=<Sheet ID>`）；對方用自己的帳號登入並在 Picker 選該 Sheet 即可存取。
   每一頁有獨立 hash 網址（例如 `#/recipe/<食譜 id>`、`#/menu`、`#/saved`），支援瀏覽器上一頁／下一頁、重新整理停在原頁；分享指定頁可用 `?sheet=<Sheet ID>#/recipe/<食譜 id>`，對方登入選表後會停在該頁（仍需該 Sheet 的分享權限）。
   取消 Sheet 分享後，對方立即無法再讀取（離線快取除外）。

## 第三方授權

「再挑戰」反應 icon 使用 Lucide `rotate-ccw`（ISC 授權），聲明見 `THIRD_PARTY_NOTICES.md`。
