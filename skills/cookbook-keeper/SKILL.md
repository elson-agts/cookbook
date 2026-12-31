---
name: cookbook-keeper
description: 把食譜連結（Threads、Facebook、YouTube 或其他網頁）整理後寫入 elson-agts/cookbook 服務的 Google Sheet（recipes 分頁），供 https://elson-agts.github.io/cookbook/ 顯示。只在使用者明確要求把食譜加入這個 cookbook Sheet、或建立符合此格式的新 Sheet 時使用；一般食譜問答、其他食譜服務或其他 Sheet 不適用。
---

# cookbook-keeper

把一道食譜整理成一列，寫進 cookbook 格式的 Google Sheet。網站只讀這張表的格式；格式對了，食譜就會出現在網站上。

## 範圍（避免與其他 skill 打架）

- 本 skill 只管 cookbook 格式的 Sheet（`_cookbook_meta` / `recipes` / `contributors` / `editors` / `menu` / `menu_history` / `marks` / `comments` 分頁）。不處理其他食譜服務、其他資料庫或一般料理問答。
- 名稱刻意用 `cookbook-keeper` 而非通用的 `cookbook`，避免與其他食譜 skill 撞名或誤觸發。
- 只做 append 新增與查重；不覆蓋、不刪除、不搬移既有列。封存（`archived`）、菜單（`menu` 分頁）、已存菜單（`menu_history` 分頁）與標記（v2 `marks` 一列一反應；v1 一人一列雙讀）與留言（`comments` 分頁，一則一列）由網站管理，agent 不要手動改、不要刪列。
- 多個 agent 同時寫同一張表靠 append-only + UUID 避開列衝突，但 Sheets 沒有唯一索引／原子 CAS，查重後 append 不是 exactly-once；必須依下方 canonical 來源與逾時讀回規則處理，不能宣稱絕不重複。

## 前提與能力預檢

公開導入文件：https://github.com/elson-agts/cookbook/blob/main/docs/agent-onboarding.md 。文件優先順序：`schema.json` ＞ 本 skill ＞ onboarding ＞ README；衝突時停下回報。

寫入前先確認：能抓最新 `schema.json`（抓不到就停止，不用舊快取）；能讀目標 Sheet 標題／ID／分頁／表頭並回報請使用者確認不是錯表；能 RAW append 並寫後讀回逐格比對；能分段讀完整個 `recipes`；能完整讀來源（影片含畫面與字幕／旁白，讀不到就說明並請使用者貼內容，不憑標題補）。圖片工具可有可無，失敗留空告知。任一必要能力沒有就明說，不要假裝成功、不要另建表冒充原表。

- 使用者提供 Sheet 連結，且已把該 Sheet 分享編輯權限給你使用的帳號；唯讀／無權限／不存在／錯 ID 分開回報，請他分享或確認，不要猜其他表。網站 Picker 選表與 agent 編輯權限是兩件事。
- 新表先確認擁有者與建立後分享給使用者哪個帳號（編輯權限）。

## 版本與寫入前檢查（schema v2 / contract 2.0.0）

機器可讀規格：https://raw.githubusercontent.com/elson-agts/cookbook/main/schema.json

1. 先讀 `_cookbook_meta`（表頭 `key,value`；必填列 `schema_version=2`、`contract_version=2.0.0`、`created_at`、`migrated_at`）。meta 缺失或 `schema_version=1`＝既有 v1：預設停下回報需先備份遷移，不自行遷移、切版或寫 v2 欄位；只有使用者明確指示 legacy append 時，才依 v1 recipes 12 欄 append，不建 meta／contributors。meta 存在時逐鍵驗證：key 不可重複或空白、必填不可缺、`schema_version` 須為正整數、`contract_version` 須為支援版本（v1=`1.0.0`、v2=`2.0.0`）、時間欄須可解析。任一不符或版本比 2 新＝停止寫入並回報。
2. 逐格比對表頭：已知欄位完整且尾端多自訂欄可保留尾欄、只寫已知範圍；缺必填、重排、重名、legacy＝該分頁停寫，不覆寫、不刪列。新表頭下混入舊格式列（`menu_history` 舊 8 欄列、`marks` 舊 JSON 列）或 `contributors` 重複 ID，同樣停寫。舊 `menu_history` 8 欄停止自動遷移，需獨立備份處置。
3. v2 表頭：
   - `_cookbook_meta`: `key,value`
   - `recipes`: `id,title,tags,ingredients,steps,notes,source_name,source_url,added_date,image_url,editor,archived,source_platform,source_author_id,source_author_name,contributor_id`
   - `contributors`: `contributor_id,display_name,avatar,updated_at`（不存 Google email）
   - `editors`: `editor,editor_avatar`（v1 legacy 備份）
   - `menu`: `recipe_id,added_at,added_by,updated_at,status`
   - `menu_history`: `content_id,recipe_ids,titles,uses,created_at,updated_at,status`
   - `marks`: `person_id,target_type,target_id,reaction,on,updated_at`
   - `comments`: `id,target_type,target_id,parent_id,author_email,author_name,author_avatar,body,created_at,updated_at,deleted_at,status,client_mutation_id`
4. 文字以 RAW／字面值寫入，寫後讀回驗證；逾時沿用同一 UUID 先讀回。破壞型變更先備份並經使用者同意。

## recipes 分頁欄位（v2 16 欄；v1 12 欄雙讀，順序固定）

1. `id`：每次新增意圖只產生一次 UUID（例如 `crypto.randomUUID()`）；逾時、重試沿用同一個 UUID 與同一列內容，不可換新 UUID。無法產生 UUID 才用 `r` + 日期 + 隨機字串，同樣只產生一次。
2. `title`：料理名稱。
3. `tags`：2–4 個標籤，逗號分隔。優先從網站五類詞彙挑，網站才能正確分組：
   - 主食材：豬肉、牛肉、雞肉、羊肉、海鮮、蝦、魚、貝類、蔬菜、蛋、豆腐、菇類
   - 烹調方式：煎、炒、煮、蒸、烤、炸、滷、涼拌、燉、燙
   - 菜式：湯、飯、麵、主菜、小菜、甜點、沙拉、粥、鍋物
   - 菜系風格：日式、台式、韓式、義式、泰式、中式、西式、法式
   - 情境：快炒、便當、下酒、宴客、家常、減脂、快速
4. `ingredients`：食材一行一項，有份量就寫份量；來源沒給的份量不要自己編，標明「原貼文未提供份量」。
5. `steps`：做法一行一步，照順序寫清楚。
6. `notes`：備註、訣竅、份量缺失提醒；沒有就留空。
7. `source_name`：來源平台與作者，例如「Threads @username（作者名）」。
8. `source_url`：原文連結（https）。
9. `added_date`：v2 用 ISO 8601 帶時區（例如 `2026-12-31T21:50:00+08:00`）；舊 naive 視為 Asia/Taipei。
10. `image_url`：代表料理的圖片，base64 data URI 直接存這一格。生成一張最能代表該料理的圖片，裁正方形、縮到 400×400 以內、JPEG 品質約 65，轉成 `data:image/jpeg;base64,...`，總長度不超過 45,000 字元（Sheets 單格上限 50,000）。無法生成或轉換就留空並告訴使用者。
11. `editor`：請你寫入這道食譜的人的名字。
12. `archived`：網站封存標記，寫入新食譜時留空；新寫入只用空白或 `TRUE`。
13. `source_platform`：`threads`／`facebook`／`youtube`／`instagram`／`web`／`unknown`。
14. `source_author_id`：平台穩定 ID 或規格化帳號（例如 `threads:@chef`）；拿不到留空，不猜。
15. `source_author_name`：作者顯示名，可更新，不作身分。
16. `contributor_id`：依下方「身分綁定」由使用者在網站登入的 Google email 算出固定 ID，再查 `contributors`；不可隨機產生。`editor` 保留顯示名快照。

## contributors / editors 分頁

- v2 `contributors` 一人一列：`contributor_id,display_name,avatar,updated_at`，不存明文 Google email。
- 身分綁定（網站與 agent 共用，不可各算各的）：先取得使用者在網站登入的 Google email（只用於本機計算，不寫入 Sheet；不知道就先問使用者，不可猜、不可改用隨機 UUID）。email 正規化為 trim＋小寫，逐字元（UTF-16 code unit）做兩次 FNV-1a 64：seed 分別 `1469598103934665603` 與 `1099511628211`，每字元 `h ^= code; h = (h * 1099511628211) mod 2^64`；兩段各輸出 16 位小寫 hex 串成 32 位，再格式化為 `xxxxxxxx-xxxx-4xxx-axxx-xxxxxxxxxxxx`（第 13 位固定 `4`、第 17 位固定 `a`，其餘依序取 hex，跳過被固定位覆蓋的原字元）。測試向量：`person@example.com` → `f3d1d5ec-ba86-4bbf-a813-8ec8868c644f`。`recipes.contributor_id` 與 `marks.person_id` 都用此 ID，改名只改 `display_name`。
- 用算出的 ID 查 `contributors`：已有列就沿用；沒有才以此 ID 新增一列。若同顯示名已有不同 ID，停下來請使用者確認（可能是舊隨機 ID 或同名不同人），不要新建第二列、不要自動合併或改寫既有列。
- 隱私邊界：不存明文 email 不等於匿名。此 ID 可跨裝置、跨 Sheet 連結同一人；知道或猜到 email 的人可重算驗證，所以它是假名、不是隱私保證。不要向使用者宣稱無法反推或無法連結。
- v1 `editors`（`editor,editor_avatar`）只作 legacy 顯示／備份，不作 v2 身分 key。

## menu 分頁

- 表頭：`recipe_id, added_at, added_by, updated_at, status`。網站同步菜單用，agent 不要手動改動。

## menu_history 分頁（已存菜單）

- 表頭：`content_id, recipe_ids, titles, uses, created_at, updated_at, status`。網站同步已存菜單用，一份已存菜單一列，同一份 Sheet 的人共有。沒有名稱欄：儲存時選的日期與餐別是記錄哪一餐使用，記在 `uses`，不是命名。
- `content_id` 是網站依菜單食譜 ID 排序後算出的 hash，同一份搭配只存一份，重複儲存只加使用日期；`uses` 是使用紀錄（日期＋餐別）JSON。
- 刪除是 `status` 改 `deleted` 的 tombstone 標記，不是刪列。agent 不要手動改動、不要刪列，也不要為了清殭屍資料刪歷史列；食譜列被刪後，歷史靠 `titles` 快照顯示並標示已刪除。
- 舊 Sheet 沒有這個分頁是正常的，網站第一次需要寫入時會自己建立；建立新 Sheet 時可一併建好。舊版表頭若有 `name` 欄（8 欄），網站相容讀取但停止自動遷移與寫入，需獨立備份處置，agent 不要手動改。

## marks 分頁（標記）

- v2 一列一反應：`person_id,target_type,target_id,reaction,on,updated_at`；`target_type=recipe|saved_menu`，取消保留列與時間戳，未知 reaction 保留不刪。profile 在 contributors。
- v1 `person,marks,updated_at` 一人一列只雙讀；meta 未切 v2 前網站仍寫 v1。agent 不要手動改。

## comments 分頁（留言）

- 表頭：`id, target_type, target_id, parent_id, author_email, author_name, author_avatar, body, created_at, updated_at, deleted_at, status, client_mutation_id`。網站同步留言用，一則留言一列：料理（`target_type=recipe`）與已存菜單（`saved_menu`）共用，`parent_id` 是引用回覆指向的原留言 id，回覆本身依時間接在最新訊息後。刪除是 `status=deleted` 同步墓碑（body 清空、畫面完全消失，引用它的回覆顯示原留言已刪除），不是刪列。agent 不要手動改動、不要刪列；舊 Sheet 沒有這個分頁是正常的，網站需要時會自己建立，讀取以 1000 列分段連續讀。

## 工作流程

1. 打開食譜連結分析內容；影片要看完畫面與字幕／旁白，食材份量常只出現在畫面文字裡，不要只看標題或簡介猜。
2. 寫入前先做上方「版本與寫入前檢查」：抓最新 `schema.json`、讀各分頁表頭比對，新增型差異自動補齊，異常就停下來回報。
3. 查重與冪等（issue #12）：
   - 分段讀完整個 `recipes` 的 `id`／`title`／`source_url`（依分頁 grid 列數讀完，不要只讀前 1000 列；任一段失敗就停下來回報讀取不完整，不要把未讀到當不存在）。
   - 以 canonical 來源身分查重，原始連結仍存 `source_url`：YouTube 用影片 ID（`v`、`youtu.be/<id>`、`/shorts|live|embed/<id>`，忽略 `list`／`t`／`si` 等）；Instagram 用 `/reel|p|tv/<code>` 的 code；Threads 用 `/post/<code>` 或 `/t/<code>` 的 code（作者名不是身分）；Facebook 用 reel／video（`watch?v=`、`/videos/<id>`）／story（`story_fbid`）／photo（`fbid`）／post ID 並保留類型。未知平台規格化 HTTPS URL：主機小寫、移除 fragment 與 `utm_*`／`fbclid`／`gclid`／`igshid`／`si`／`feature`／`ref`／`spm` 等追蹤參數、其餘參數排序保留、尾斜線正規化；不要移除可能代表不同素材的 id／page 等有意義參數。短網址無法解析到最終來源時，明確回報無法確認 canonical 身分，不要宣稱已查重。
   - canonical 相同：回報既有料理名稱／列號／id，不再 append。只有標題相同或相似是疑似重複；同名不同版本先請使用者確認，不要一律拒絕，也不要只憑標題合併。
   - 每次意圖在第一次 append 前固定 UUID 與整列內容。append 逾時或結果不明時，先完整讀回查同一個 UUID、再查 canonical 來源：已存在就回報成功、不重送；完整讀回確定不存在才用同 UUID 重試；讀回不完整或無法判定就回報「待確認」並附 UUID／來源，不要再 append。
   - 多 agent 並發時，寫完再完整掃一次 canonical 來源；若出現重複列，只回報各列列號與 id 請使用者確認，不自動刪除、合併或改寫（既有列可能已有留言／標記）。
4. 用 append 新增一列寫入，不覆蓋、不刪除既有資料。
5. 寫完回報：料理名稱、來源、哪些份量是來源沒給的、圖片有沒有處理；若有自動補齊分頁或表頭，一併說明。

## 從零建立新 Sheet（使用者還沒有表時，依 schema v2）

1. 新建 Google 試算表，名稱 `cookbook`；預設分頁改名或刪除，不留不明分頁。
2. 先建 `recipes` 16 欄、`contributors` 4 欄、`menu`、`menu_history`、`marks`（v2 一列一反應）、`comments`，表頭依上方 v2 清單；新表不要建 v1 legacy `editors`。
3. 在 contributors 建立使用者一列（依上方身分綁定由登入 email 算出的固定 ID，不可隨機產生；顯示名先問使用者、與 recipes.editor 相同，頭像可空，updated_at 用 ISO 帶時區）。
4. 逐分頁讀回表頭與 contributors 列驗證後，**最後**建 `_cookbook_meta`（`key,value`），寫入 `schema_version=2`、`contract_version=2.0.0`、`created_at`（ISO 帶時區）、`migrated_at`（key 存在、value 空白），再讀回驗證。中途失敗不要寫 meta，回報已完成步驟與半成品連結請使用者決定續建或刪除。
5. 分享編輯權限給使用者帳號（若由 agent 帳號建立），回報 Sheet 連結與網站連結 `https://elson-agts.github.io/cookbook/?sheet=<新 Sheet 的 ID>`，提醒使用者登入並在檔案選擇器選表。

標準範例與故障回報格式見 onboarding 文件。失敗回報至少含：階段、Sheet 標題與 ID、recipe UUID、canonical 來源、已完成／未完成步驟、是否可能已寫入、使用者下一步。contributors 已寫但 recipes 失敗時明說，重試沿用同一 contributor 列與同一 recipe UUID。
