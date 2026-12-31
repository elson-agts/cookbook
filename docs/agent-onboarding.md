# cookbook 新 agent 導入與故障復原（schema v2 / contract 2.0.0）

這是給不支援專用 skill、第一次接觸 cookbook 的 agent 的公開入口。文件優先順序：`schema.json`（機器可讀契約）＞ `skills/cookbook-keeper/SKILL.md`（寫入規則）＞ 本文件（流程與範例）＞ README。任一文件與 `schema.json` 衝突時停下回報，不要自行挑一份硬寫。

- 契約：https://raw.githubusercontent.com/elson-agts/cookbook/main/schema.json
- 寫入規則：https://github.com/elson-agts/cookbook/blob/main/skills/cookbook-keeper/SKILL.md
- 網站：https://elson-agts.github.io/cookbook/

## 0. 能力預檢與權限（寫入前必做）

先確認並向使用者回報以下能力；任一項沒有就停下，不要假裝成功、不要另建一張表冒充原表：

1. 能抓取公開 `schema.json`；抓不到就停止寫入，不用舊快取。
2. 能存取使用者指定的 Google Sheet，並讀出標題、Sheet ID、分頁清單與各分頁表頭；回報標題與 ID 請使用者確認不是錯表（格式正確但選錯表，規格檢查擋不住）。
3. 能以 RAW／字面值 append／update，並在寫後讀回同一列逐格比對。
4. 能分段讀完整個 `recipes`（依 grid 列數，不要只讀前 1000 列）；任一段失敗就停止查重。
5. 能完整讀來源內容；影片要看畫面與字幕／旁白。登入牆、字幕缺失、來源已刪除或只能看到標題時，說明讀不到哪部分並請使用者貼內容，不要憑標題補食譜。
6. 圖片工具可有可無；不能生成／裁切／壓縮時 `image_url` 留空並告知，不影響食譜寫入。
7. 既有表必須已分享編輯權限給 agent 使用的帳號。唯讀、無權限、Sheet 不存在、錯 ID 都要分開回報；不要猜其他表。網站 Picker 選表授權與 agent 的 Sheet 編輯權限是兩件事，兩邊都要有。
8. 新表先確認由誰擁有、建立後分享給使用者哪個 Google 帳號（編輯權限）；只回報連結但使用者打不開不算完成。

## 1. 版本判定

每次寫入前重新抓 `schema.json`，再讀目標表 `_cookbook_meta`：

- meta 缺失或 `schema_version=1`：既有 v1。agent **不要自行遷移、切版或寫 v2 欄位**；預設停下回報「此表為 v1，需先備份遷移」。只有使用者明確指示 legacy append 時，才依 v1 `recipes` 12 欄 append 一列，不建 meta／contributors、不補 v2 欄位。
- meta 為 v2 / contract `2.0.0`：逐鍵驗證（key 不重複、不空白；`schema_version`、`contract_version`、`created_at`、`migrated_at` 四個 key 必須存在，`migrated_at` value 可空白；時間須為可解析的 ISO 8601 帶時區）。任一不符、契約不支援或版本比 2 新：整體停寫。
- 表頭逐格比對：已知欄位完整＋尾端自訂欄可只寫已知範圍並保留尾欄；缺必填欄、重排、重名、legacy 表頭、或新表頭混入舊格式列：該分頁停寫，不覆寫、不刪列。欄位層級必填／選填見 `schema.json` 各分頁 `notes` 與 skill；沒有明列可補的尾欄就不要自動補。
- 既有 v2 表缺 optional 分頁（`menu`／`menu_history`／`marks`／`comments`）時，agent 寫食譜不需要補建，網站需要時會建；缺 `_cookbook_meta`／`recipes`／`contributors` 則停下回報。

## 2. 從零建立 v2 Sheet

順序很重要：**meta 最後寫**，避免半成品被誤認完整 v2。

1. 新建試算表，名稱 `cookbook`；預設分頁改名或刪除，不要留下不明分頁。
2. 建立 `recipes`（16 欄）、`contributors`、`menu`、`menu_history`、`marks`、`comments`，表頭依 `schema.json`；新表不要建 v1 legacy `editors`。
3. 取得使用者在網站登入的 Google email（只在本機計算身分 ID，不寫入 Sheet、不在回報中重述）與顯示名；不知道就先問，不猜、不隨機產生 ID。依 skill 的 FNV-1a 64 雙 seed 演算法算 `contributor_id`，先用測試向量驗證實作，再寫入 `contributors` 一列（`updated_at` 用 ISO 8601 帶時區；頭像拿不到留空）。
4. 逐分頁讀回表頭與 contributors 列驗證。
5. 最後建立 `_cookbook_meta`（`key,value`），寫入 `schema_version=2`、`contract_version=2.0.0`、`created_at`（ISO 8601 帶時區）、`migrated_at`（key 存在、value 空白），再讀回驗證。
6. 把 Sheet 分享編輯權限給使用者帳號（若由 agent 帳號建立），回報 Sheet 連結與網站連結 `https://elson-agts.github.io/cookbook/?sheet=<Sheet ID>`，提醒使用者登入並在 Picker 選表。
7. 中途失敗：不要寫 meta；回報已完成步驟與半成品 Sheet 連結，請使用者決定續建或刪除，不要默默留下一張看似 v2 的表。

## 3. 標準範例（golden row）

以下是一筆合法 v2 `recipes` 列的形狀（值為合成範例，實際寫入換成真實內容與新 UUID）：

```json
["11111111-2222-4333-8444-555555555555","測試番茄蛋","蛋,蔬菜,炒,家常","番茄 2 顆\n蛋 3 顆","炒蛋盛起\n炒番茄後混合","來源未提供鹽量","Threads @testchef（測試廚師）","https://www.threads.net/@testchef/post/TESTCODE123","2026-12-31T23:45:00+08:00","","測試收錄者","","threads","threads:@testchef","測試廚師","f3d1d5ec-ba86-4bbf-a813-8ec8868c644f"]
```

約定：`tags` 逗號分隔不加空格、2–4 個優先用 skill 五類詞彙；`ingredients` 一行一項、份量缺失明寫不編造；`steps` 一行一步不加編號；`added_date` 用使用者時區的 ISO 8601 帶時區；`editor` 與 `contributors.display_name` 相同；`source_author_id` 拿不到留空不猜；`image_url` 失敗留空。範例中的 contributor ID 對應測試 email `person@example.com`，只作演算法向量，不要拿來寫真實資料。

## 4. 寫入、查重與讀回

1. 依 skill 的 canonical 來源規則查重（平台 ID 優先；未知平台規格化 URL）。canonical 相同回報既有料理不 append；只有標題相同先請使用者確認；短網址無法解析到最終來源時停下詢問，不要宣稱已查重。
2. 第一次 append 前固定 UUID 與整列內容；以 RAW append 一列，不覆蓋、不刪除既有列。`contributors` 需新增時先寫該列，之後 recipes 失敗就回報「contributors 已寫、recipes 未寫」，重試沿用同一 contributor 列與同一 recipe UUID，不要重建身分。
3. 寫後讀回該列，逐格比對 16 欄（圖片比對長度與前後段即可）；不一致或只寫入部分欄位時不要自行覆寫修正，回報待確認並附 UUID。
4. append 逾時或結果不明：完整讀回查同一 UUID，再查 canonical 來源；已存在回報成功不重送；完整讀回確定不存在才用同 UUID 重試（最多 2 次，間隔數秒）；讀回不完整就回報待確認，不再 append。
5. 寫完再掃一次 canonical 來源；並發重複只回報各列列號與 id，不自動刪除或合併。Sheets 無唯一索引，不能宣稱 exactly-once。

## 5. 故障回報格式

失敗時至少回報：階段（預檢／建表／查重／append／讀回）、Sheet 標題與 ID、recipe UUID、canonical 來源、已完成步驟、未完成步驟、是否可能已寫入、使用者下一步。唯讀／無權限請使用者分享編輯權限；規格抓不到就停止；來源讀不到請使用者貼內容；圖片失敗留空照常寫並告知；寫後驗證失敗依第 4 節處理，不換 UUID、不盲目重送。
