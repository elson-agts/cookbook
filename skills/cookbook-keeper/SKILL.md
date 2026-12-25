---
name: cookbook-keeper
description: 把食譜連結（Threads、Facebook、YouTube 或其他網頁）整理後寫入 elson-agts/cookbook 服務的 Google Sheet（recipes 分頁），供 https://elson-agts.github.io/cookbook/ 顯示。只在使用者明確要求把食譜加入這個 cookbook Sheet、或建立符合此格式的新 Sheet 時使用；一般食譜問答、其他食譜服務或其他 Sheet 不適用。
---

# cookbook-keeper

把一道食譜整理成一列，寫進 cookbook 格式的 Google Sheet。網站只讀這張表的格式；格式對了，食譜就會出現在網站上。

## 範圍（避免與其他 skill 打架）

- 本 skill 只管 cookbook 格式的 Sheet（`recipes` / `editors` / `menu` / `menu_history` / `marks` / `comments` 分頁）。不處理其他食譜服務、其他資料庫或一般料理問答。
- 名稱刻意用 `cookbook-keeper` 而非通用的 `cookbook`，避免與其他食譜 skill 撞名或誤觸發。
- 只做 append 新增與查重；不覆蓋、不刪除、不搬移既有列。封存（`archived`）、菜單（`menu` 分頁）、已存菜單（`menu_history` 分頁）與標記（`marks` 分頁，一人一列）與留言（`comments` 分頁，一則一列）由網站管理，agent 不要手動改、不要刪列。
- 多個 agent 同時寫同一張表靠 append-only + UUID 避開衝突：每道食譜一個新 UUID，永遠新增一列，不搶同一列。

## 前提

- 使用者提供 Sheet 連結，且已把該 Sheet 分享編輯權限給你使用的帳號；沒有權限就直接告訴使用者，請他分享，不要猜其他表。
- 你需要有 Google Sheets 存取能力；沒有就明說，不要假裝寫入成功。

## 版本與寫入前檢查（表頭指紋，schema v1）

資料格式的機器可讀規格在 repo 根目錄 `schema.json`（目前 schemaVersion 1）：
https://raw.githubusercontent.com/elson-agts/cookbook/main/schema.json

Sheet 裡不另設版本分頁，版本靠**表頭指紋**辨識：讀每個已知分頁的第一列，和 `schema.json` 裡該分頁的 `headers`／`legacyHeaders` 比對。

**每次寫入前都要做這個檢查**（不要用快取的舊規格，每次抓最新 `schema.json`）：

1. 讀 `recipes`、`editors`、`menu`、`menu_history`、`marks`、`comments` 各分頁第一列表頭（分頁不存在也是一種狀態，記下來）。
2. 逐分頁分類：
   - 表頭與 `headers` 完全相同 → 目前版本，照常寫入。
   - 缺 optional 分頁，或表頭只缺選填尾端欄位（v1 只有 recipes 缺 `archived`；缺必填欄位算異常）→ 舊版新增型差異。**直接自動補齊、不需先問使用者**：建缺少的分頁並寫表頭，或在尾端補上缺的表頭欄位；不動任何資料列。補完在回報裡說明補了什麼。
   - 表頭符合 `legacyHeaders`（例如 menu_history 舊版 8 欄有 `name`）→ 已知舊版，網站會在寫入時自動遷移，agent 不要手動改、不要刪列。
   - 表頭不符合任何已知版本（改名、調序、中間缺欄）→ 異常。**停止，不要自動修改、不要覆寫或刪除任何資料列**，把實際表頭回報給使用者，請他確認後再處理。
3. 不認識的分頁與尾端多出的欄位一律保留，不要刪除、不要覆寫整表——新舊 agent 混用同一張表時，靠這條互不破壞。
4. 破壞型變更（改名、搬移、刪除欄位、改型別）永遠先問使用者同意、備份後才做；新增型補齊不需要。

## recipes 分頁欄位（12 欄，順序固定，不要改表頭）

1. `id`：UUID（例如 `crypto.randomUUID()`），不可與現有列重複；無法產生 UUID 才用 `r` + 日期 + 隨機字串。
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
9. `added_date`：加入日期與時間，格式 `YYYY-MM-DD HH:mm`（24 小時制；舊資料只有日期也可讀）。
10. `image_url`：代表料理的圖片，base64 data URI 直接存這一格。生成一張最能代表該料理的圖片，裁正方形、縮到 400×400 以內、JPEG 品質約 65，轉成 `data:image/jpeg;base64,...`，總長度不超過 45,000 字元（Sheets 單格上限 50,000）。無法生成或轉換就留空並告訴使用者。
11. `editor`：請你寫入這道食譜的人的名字。
12. `archived`：網站封存標記，寫入新食譜時留空，不要填。

## editors 分頁

- 一人一列：`editor`, `editor_avatar`。頭像不要逐道食譜重複存。
- 寫入前先看 editors 有沒有這位編輯者；沒有就新增一列，`editor_avatar` 填 Google 帳號頭像網址或 base64 data URI（正方形、96×96 以內），拿不到就留空，網站會用名稱首字產生頭像。

## menu 分頁

- 表頭：`recipe_id, added_at, added_by, updated_at, status`。網站同步菜單用，agent 不要手動改動。

## menu_history 分頁（已存菜單）

- 表頭：`content_id, recipe_ids, titles, uses, created_at, updated_at, status`。網站同步已存菜單用，一份已存菜單一列，同一份 Sheet 的人共有。沒有名稱欄：儲存時選的日期與餐別是記錄哪一餐使用，記在 `uses`，不是命名。
- `content_id` 是網站依菜單食譜 ID 排序後算出的 hash，同一份搭配只存一份，重複儲存只加使用日期；`uses` 是使用紀錄（日期＋餐別）JSON。
- 刪除是 `status` 改 `deleted` 的 tombstone 標記，不是刪列。agent 不要手動改動、不要刪列，也不要為了清殭屍資料刪歷史列；食譜列被刪後，歷史靠 `titles` 快照顯示並標示已刪除。
- 舊 Sheet 沒有這個分頁是正常的，網站第一次需要寫入時會自己建立；建立新 Sheet 時可一併建好。舊版表頭若有 `name` 欄（8 欄），網站會相容讀取並在需要寫入時自動遷移成新 7 欄，agent 不要手動改。

## marks 分頁（標記）

- 表頭：`person, marks, updated_at`。網站同步標記用，一人一列：person 是登入帳號 email，marks 是該人全部標記的 JSON（以食譜 ID 與已存菜單內容 ID 對應，另含該人的 Google 名字與帳號圖 profile）。六種料理標記多人加總，已存菜單只有「喜歡」。agent 不要手動改動、不要刪列；舊 Sheet 沒有這個分頁是正常的，網站需要時會自己建立。

## comments 分頁（留言）

- 表頭：`id, target_type, target_id, parent_id, author_email, author_name, author_avatar, body, created_at, updated_at, deleted_at, status, client_mutation_id`。網站同步留言用，一則留言一列：料理（`target_type=recipe`）與已存菜單（`saved_menu`）共用，`parent_id` 是引用回覆指向的原留言 id，回覆本身依時間接在最新訊息後。刪除是 `status=deleted` 同步墓碑（body 清空、畫面完全消失，引用它的回覆顯示原留言已刪除），不是刪列。agent 不要手動改動、不要刪列；舊 Sheet 沒有這個分頁是正常的，網站需要時會自己建立，讀取以 1000 列分段連續讀。

## 工作流程

1. 打開食譜連結分析內容；影片要看完畫面與字幕／旁白，食材份量常只出現在畫面文字裡，不要只看標題或簡介猜。
2. 寫入前先做上方「版本與寫入前檢查」：抓最新 `schema.json`、讀各分頁表頭比對，新增型差異自動補齊，異常就停下來回報。
3. 寫入前先讀現有列查重（看 `source_url` 與 `title`）；重複就告訴使用者，不要重複寫。
4. 用 append 新增一列寫入，不覆蓋、不刪除既有資料。
5. 寫完回報：料理名稱、來源、哪些份量是來源沒給的、圖片有沒有處理；若有自動補齊分頁或表頭，一併說明。

## 從零建立新 Sheet（使用者還沒有表時，依 schema v1）

1. 新建 Google 試算表，名稱 `cookbook`。
2. 建 `recipes` 分頁，表頭依上方 12 欄。
3. 建 `menu` 分頁，表頭 `recipe_id, added_at, added_by, updated_at, status`。
4. 建 `menu_history` 分頁，表頭 `content_id, recipe_ids, titles, uses, created_at, updated_at, status`。
5. 建 `marks` 分頁，表頭 `person, marks, updated_at`。
6. 建 `comments` 分頁，表頭 `id, target_type, target_id, parent_id, author_email, author_name, author_avatar, body, created_at, updated_at, deleted_at, status, client_mutation_id`。
7. 建 `editors` 分頁，表頭 `editor, editor_avatar`，把使用者加進去。
8. 回報 Sheet 連結與網站連結 `https://elson-agts.github.io/cookbook/?sheet=<新 Sheet 的 ID>`，提醒使用者開啟後登入並在 Google 檔案選擇器裡選這張表。
