# cookbook roadmap（未完成與延後項目索引）

最後更新：2026-12-27（v416）

篩選面板重構（issue #14，阿點 P0）：三邊界照推薦（淡出段正常 sticky、按住不 settle 放開才跑、短列表手動關閉）；隔離 fixture `fixture-filter.html`（持久 shell、單一 q、單一背景、開關推擠過渡底邊同速、長／短列表、連按、Esc、reduced motion、模糊 A/B）；阿點複查兩 P0 已修 fixture：`overflow-anchor:none` 中段推擠、兩段 opacity（標籤先淡出面板再淡入、隱藏層 inert）、log ring buffer，真機驗證 P0 第一階段通過（中段真推擠、兩段淡化）；第二階段 fixture 已接 c 捲動收起（D probe 快照、重開歸零時機、inert 依 phase、reserve 定格、雙向慣性、c=D 邊界後 f 淡出）；真機發現收起快過捲動（shell 未 sticky 前 2 倍速）與半收合面板不能捲，阿點定序先修座標再交接：fixture 已修 effectiveY 只計 sticky 後位移＋舊 scroll rAF generation guard，並接 3a 面板原生交接（停捲／碰面板切 native panel-scroll 半收合可完整捲、再滑列表同 contentScroll 座標切回 transform 不跳），真機 3a 仍卡頓且有時亂跳（模糊開關都卡），阿點複查三 P0 已修 fixture：零高 sentinel 量 sticky 門檻（finishOpen 不重量）、content 自然高度平面 translate＋sheet viewport scrollTop 歸零（outer clip 唯一遮罩，不雙重計入）、模式只在手勢邊界切換（碰面板進 native、放開且 scrollend／180ms fallback 停捲才交接、按住不切），renderer 值有變才寫、log 節流，並加 E0 原生 baseline／E1 只動 edge 線效能分離開關，真機 E0 不卡、E1 與完整卡（模糊開關都卡），阿點指出 E1 仍有 resize 重畫污染；fixture 改四組同條件對照（模糊關、log 隱藏、交接停用）：E0′ 固定線、E1a scroll 直寫、E1b 單一 rAF、E1c CSS scroll-driven animation，真機四組對照：E0′ 不卡、E1a／E1b 卡、E1c SDA 線跑太快但不卡；阿點判讀 SDA 方向成立（線太快為 shell 未 sticky 前雙重位移），fixture 已上 E1c′ 校準版（range 起點 A=max(sticky 門檻 S, 開啟完成 scrollY)、終點 A+D，預設 E1c′、校準讀數按鈕），真機 E1c′ 大多不飄移但偶有紅線長時間不動／飄移／緩捲抖動，阿點判讀固定 range 端點死區為主因；fixture 已上 E1d 動態 anchor（越界重錨、移動段仍 CSS SDA、E1c′ 保留對照）＋trace ring（60 筆，校準讀數顯示末 20 筆），真機死區未再現、區間漂移與緩捲抖動仍有、滑到底紅線逆向下移，阿點判讀底部為 raw scrollY overscroll 污染 anchor；fixture 已上 E1d′ clamp 有界 root 座標（y=clamp(root.scrollTop,0,M)、M 於開啟完成／尺寸變化／scrollend 更新、原版 E1d 保留對照）＋trace 預設 off opt-in（fast ring 純數字、含 mRef）＋停用回彈 fixture 對照開關，真機 E1d′ 飄移抖動仍有、底部改善仍移動一段，阿點同意底部降級邊界驗收（正式版到底前已關閉，接近底部開啟／短列表手動關閉）；fixture 已上 E1e 雙線對照（sticky 紅線 vs viewport-fixed 青線、同一 SDA 同一固定 range 不重錨、校準讀數含 red-cyan），真機 E1e 兩線一起飄，排除 sticky layer；fixture 已上 E1f 原生線對照（左半寬青線 SDA vs 右半寬綠線原生文件座標 setup 寫一次、無 animation／JS 更新，校準讀數含 cyan-green，預設 E1f），真機 E1f 青綠錯位、Yeh 懷疑 Safari 底部工具列變換大小，阿點判讀原生綠線方向成立、不必再卡 SDA 根因（工具列伸縮假說未證實，不要 dvh 補償 SDA）；fixture 已上 E1g 原生 clamp（橘線 sticky 雙 inset top=Bc／bottom=100dvh-Bo、自然位置文件座標 A+Bo，理論 top=clamp(A+Bo-y,Bc,Bo)，右半綠線基準，移動段無 animation／JS 寫入）並修 E1f 隔離瑕疵（綠線改與青線同用 A、校準讀數改讀青線 animation），預設 E1g，真機 E1g 與預期相同、無卡頓，阿點確認通過進原生 E2a；fixture 已上 E2a 原生內容平面（底邊與 mock chip 同一 sticky plane、固定高度 F=面板高、雙 inset、橘邊在底緣、右半綠線基準，不接真實篩選／點擊／內捲，不做裁切／blur／opacity／動態錨定／handoff；頁頂未 sticky 平面跟文件上移、A=S 時到門檻邊界掛 bottom cap 無縫接 clamp、A>S 恆掛 cap 防捲回頁頂跳變；track overflow:clip＋關閉 display:none，校準讀數含 planeBottom-green／expectedBottom／scrollHDelta），預設 E2a，真機 E2a 底邊與綠線同高、滑動順暢，但開啟稍微跳動，阿點判讀為舊 sheet 動畫與新 plane 兩套畫面交接（padding／標題間距／chip 排法／背景不同）；fixture 已上 E2a′ 單一持久平面（同一元素／內容／幾何，開啟動畫開始即 setup 平面、anim 驅動 transform translateY(-D(1-q))＋兩段 opacity，finishOpen 只歸零 transform 交接原生 clamp 不重算 A；捲動中按鈕關閉由目前底邊反推 q、reserve 縮 Dq 同步 scroll 回 A 後反向動畫；連按反向從目前 q 接續；標籤列恢復兩段淡出、搜尋列不透明底遮滑入），預設 E2a′，真機開啟完成瞬間不跳、但過渡不順且面板跟滑疑慮，阿點判讀 opacity 整平面造成空隙＋舊 renderer 逐幀寫入，並指出關閉無條件 scrollTo(A) 與開啟 A 過早鎖定兩確定問題；fixture 已上 E2a″ 最小按鈕 renderer（只寫 reserve／plane transform／內容 opacity／標籤 opacity，背景橘邊恆顯、內容單獨淡入、動畫期隱藏綠線、_rc 跨元素 key 碰撞已修）＋修 handoff（按鈕段平面只受 sticky top 限制不提前進 tracking、q=1 才以當下 y 定 A 交接；捲動中關閉 qNow 相對 shell 座標、deltaReserve 補償不無條件回 A）與 E2b 純色單一 surface 對照（背景拆層、plane 透明、上緣裁切 SEARCH_H+12、blur off），同版依序驗收，預設 E2a″，待真機驗過渡順暢／完成不跳／回捲 A 之前關閉／快速反向，再切 E2b 驗裁切與整層背景；真機 E2a″ 仍細微不順（Yeh 說可能錯覺／視覺疲勞、先忽略）、E2b 裁切與整層背景經 Yeh 確認（助理瀏覽器靜態確認上緣裁切全寬、單一純色無交界、下緣橘綠同高），阿點判讀可進 E3、不再反覆調開啟動畫（E2b clip-path 為 plane 局部裁切不等於固定 C 裁切、正式 blur 單一背景尚未成立，內捲／blur 各自驗證）；fixture 已上 E3a（E2b surface 之上：c 由有界 y−A 推算、越界反向 y<A 重錨 A=max(S,y) 更新 plane margin／綠線／淡出 range、淡出段 A+D→A+D+TAG_H 底邊 clamp 鎖 Bc 只變 opacity（CSS SDA 兩段面板先出標籤後入、fallback 只在淡出段 JS 寫）、收滿鎖定正式關閉反向不重開、停捲 idle 才回收 reserve＋scroll 補償），預設 E3a，待真機驗慢捲收滿底邊停住只淡出、淡出中反向回來、收滿反向不重開、越界反向再下捲無死區；E3a 真機中段開啟上緣間隔＋下捲抖動，阿點定位整層 clip-path 12px 背景穿透與全展開端逐幀重錨＋dvh cap；fixture 已上 E3a′（移除整層 clip、飽和狀態只記 minEff 零 DOM 寫入、反向首次位移一次重錨、opacity 只套內容、lockedPendingRecycle 修 idle 競態與待回收開啟補償、pointercancel 不判定放手、校準讀數擴充），預設 E3a′，真機無間隔／回捲全展開不抖，但收滿後標籤列無背景、反向回頁頂 reserve 大空白，阿點定位背景所有權未交還與 reserve 延遲回收；fixture 已上 E3a″（plane-owns-bg 所有權 class、lock 當幀 surface 交還 Bc 並隱藏 plane／綠線、phase=lockedClosed、實際 pendingReserveR、反向安全界線 S+R+48 一次回收＋clamp 補償、idle／scrollend／重開／切模式／切列表先回收、校準讀數含 surfaceBottom／tagBottom／reserveH／recycle reason／count），預設 E3a″，待真機驗收滿後標籤背景、反向回頁頂無大空白與安全回收是否打斷慣性；E3a″ 真機通過（標籤背景、反向無大空白、安全回收不打斷慣性）；fixture 已上 E3b-1 settle（淡出進度獨立保存 fadeF、只寫兩個內容 opacity、手指按住不跑、放手停捲 scrollend 首選＋idle fallback 朝原方向跑完、中斷保留進度接續、反向完成一次重錨），預設 E3b-1，真機淡出中途放手有機會不跑完而且跑回，阿點定位放手尾端約 1px 微回移翻向＋scrollend／idle 雙啟動競態；fixture 已上 E3b-1′（settle 意圖與跟手 dy 分開、反向累積滿 6px 才翻意圖、放手 latch 後慣性微回移不翻、單一 trySettle 入口只啟動一次、中斷保留實際 f 且第一個 delta 不被吃，校準讀數含 intent／accum／latched／active），預設 E3b-1′，待真機驗放手跑完不跑回／上捲跑回／中斷不跳；E3b-1′ 真機沒遇到問題、阿點定版進 E3b-2（不再重驗 settle）；fixture 已上 E3b-2a 固定裁切（content-mask 不帶背景、clip-path inset top=max(0,GAP+cGeom-14)，內容可視上緣恆 C=shell.top+68，背景 surface 與橘底邊完整不裁，按鈕段 cGeom=D(1-q)、活動段 clamp(y-A,0,D)、淡出段固定 D，搜尋列透明對照開關證明非遮蔽）＋settle 硬邊界（跨 L 清 fadeF 還原內容保留原 A、跨 A 進飽和清 fade/settle、f 觸 0 不重錨、零 dy 不取消 settle、中斷 anchor 用 y-dy 第一 delta 不被吃、放手 latch 所有有效手勢），Node VM 實際 handler regression 通過（阿點三案例＋零 dy＋首 delta＋latch＋clip 公式），預設 E3b-2a，待真機驗 C 固定／背景邊線完整／慢捲慣性不劣化；E3b-2a 桌面幾何通過、Yeh 真機取消 12px 消失邊際（C=shell.top+56）並回報搜尋列下間隙忽大忽小（阿點假說 JS clip 晚一幀，未 trace 證實）；fixture 已上 E3b-2b（CLIP_GAP=0 裁切貼齊搜尋列底邊、clip 停用 A/B 診斷開關、同一 content-mask 原生內捲 viewport＋signed k 交接、chip 編號、fade/settle 禁內捲、關閉重開 reset），預設 E3b-2b，待真機驗間隙波動、半收合內捲頂尾與回列表接續；blur（E4 單層半透明）未做，SDA 版 E2a 暫緩整合，未整合正式版。

這頁是「還有什麼沒做」的唯一索引。記錄方式（2026-12-25 定案）：

- **issues 管要做的事**：可重現的 bug、已決定要做的功能，寫清現況、驗收條件、不做什麼。
- **文件管想清楚的計劃與決策**：未來可能的問題與應變計劃寫在 [future-risks.md](future-risks.md)（觸發條件／屆時計劃／現在不做的原因）；已定案的決策寫進規格或 README（例如資料格式見 `../schema.json`），不要只留在已關閉的 issue 裡。
- 觸發條件真的發生時，才從 future-risks 開 issue 執行，並連回文件。
- 還沒想清楚的研究問題可以開 issue 討論，結論要搬回文件，issue 只留過程。

## 延後項目（已記錄，等觸發或維護者開啟才做）

| 項目 | 狀態 | 觸發／下一步 | 連結 |
|---|---|---|---|
| 整頁留言關閉鍵盤卡頓 | 延後，transform 實驗未經同意不上線 | 維護者決定處理時，先真機量測再選修法 | [#2](https://github.com/elson-agts/cookbook/issues/2) |
| 相似料理權重優化 | 等更多樣本 | 累積誤連／漏連的具體料理配對後再調，不要憑感覺微調 | [#4](https://github.com/elson-agts/cookbook/issues/4) |
| 訊息條 anchor 結構整理 | 跳頂已修（v313），結構整理未做 | 下次動訊息條架構時一起做 | [#1](https://github.com/elson-agts/cookbook/issues/1) |
| 詳細頁訊息條抖動 | v321 已改 bottom-sticky 錨點，維護者回報解決；issue 未關 | 確認無後續後關閉 issue 並把結論留在此表 | [#3](https://github.com/elson-agts/cookbook/issues/3) |
| 未來項目「微互動」 | 尚未討論細節（加入菜單、儲存菜單等） | 維護者開啟討論時逐項定案 | — |
| 同步實測 | v394 菜單寫入改第一階段（只寫變更列＋單一佇列，issue #5），待阿點複查與真機／雙裝置實測；未測：離線封存寫回、多人同時改菜單、舊表遷移、留言首次建 comments 分頁、離線留言寫回、多人同時留言 | 有第二位共編者或維護者安排測試時 | [future-risks](future-risks.md) |
| 進階篩選 UX | v416：修打開篩選捲動面板後關閉再打開、捲列表時篩選內容跳動（關閉與重開重置虛擬捲動殘留，clip 顯示後 sheet scrollTop 再歸零）；淡出停捲自動跑完漸變暫停不修；v415：淡出停捲改以 scrollend 為主偵測（Safari／iOS 26.2 起支援，document 層級直接判定），touchend 後逐幀監看 scrollY 穩定 90ms 為舊版 iOS 備援，停捲當下以目前 scrollY 重算收起量；v414：修淡出停捲未自動跑完（停捲檢查改 amt 更新後再排、scrollend／touchend 多重觸發、動畫中延後再檢查）；面板內外捲動改統一模型（sheet 高恆等於可見 clip 高、收起量以 scrollTop 同量增減、面板內捲動只改虛擬捲動量不改收起量），修滑列表縮短→滑面板→再滑列表時模式轉換造成面板跳動；v413：淡出段（內容淡出＋標籤淡入）停止捲動 150ms 後自動把漸變跑完（往關閉方向跑到完全關閉、往回捲跑回淡出開始點，途中再捲動取消跟手）；面板收到中途暫停轉內部捲動模式（sheet 高度＝可見 clip 高、scrollTop 加收起量，畫面不變但可完整捲回頂部與底部，面板內捲動位置換算等效收起量接續頁面捲動）；v412：工具列背景改單一常駐層（inner::before 一層半透明模糊＋下邊線，高度 JS 依狀態控制，消除 v411 三層相接交界線與重疊加深）；點篩選按鈕／Esc 改確定性完全關閉（卸 clip、間隔歸零、標籤恢復，不依賴 WAAPI 落點，修內容消失面板還在）；上滑關閉最後一段下邊線停原工具列下緣不變、內容停止上滑改淡出、標籤同步淡入；v411：開啟過渡先不修；面板內捲動消失邊際下移 12px（clip 上緣在搜尋列下緣下方 12px，sheet padding-top 同步減 12 第一列不動）；工具列背景拆常駐層（搜尋區 inner::before、標籤區 tag-slot::before＋下邊線、面板 clip 背景＋下邊線，同色同模糊，開關不再切換工具列 background/backdrop/border，修開關一次後背景透明、邊線變細變色）；捲動上滑關閉時 clip 下邊線到原工具列下緣停止、內容持續上滑出（clip 高度只在收起量<=間隔時縮短，之後固定）；v410：修 v409 只有標籤列消失、篩選面板不出現（開／關過渡改 WAAPI，終點先寫入 inline style、timeout 強制落點，動畫失敗面板仍出現；clip／sheet 高度改 JS 明確設定）；v409：開啟／關閉過渡改 CSS transition（間隔高度＋面板位移同步 0.34s，先寫起點強制 reflow 再掛 transition 寫終點；動畫期間捲動收起不接手、結束重新錨定，修 v408 真機仍直接跳開）；v408：修開啟面板推擠無過渡直接跳開（開啟後 syncPanelGeometry/applyCollapseVisual 在動畫啟動前先把間隔與面板設回全高；加 _panelOpening 待動畫旗標，下一幀 animatePanel 才放行，間隔高度與面板位移 0.34s 同步過渡）；v407：開啟面板恢復推擠列表（標籤槽下方版面流間隔長出、關閉收回，間隔高＝面板高－標籤列高；面板絕對定位覆蓋，捲動收起只改 transform＋標籤 opacity，間隔定格，雙向即時、交界同速；捲動收滿正式關閉時間隔一次收回並同量補回 scrollY，列表與標籤不跳；搜尋列層級在面板之上，篩選按鈕開啟後可點按關閉，修 v406 無法關閉與不推擠）；v406：面板隨捲收起重做為覆蓋式（絕對定位覆蓋列表、標籤槽保留全高；收起量由絕對捲動位置推導，只改 transform＋標籤 opacity，不改版面高度、不補償 scrollY，雙向即時、慣性不打斷、面板下緣與列表同速交界一致，標籤列完整型態最後一段淡入；v405 版面流收高＋scrollY 補償真機單向且效能差，已移除）；v405：面板與列表交界捲動補償（面板收高讓列表文件位置上移、加頁面捲動成兩倍速，卡片比交界快隱沒入面板下；收起／展開實際變化量反向補回 scrollY，捲動量被收起消耗、列表只跟交界同速，收滿超出量照常捲列表）；v404：標籤列不裁切、完整型態只改 opacity 淡入淡出（槽 overflow visible，不被槽高裁成半截）；v403：修 v402 開面板底部間隙（標籤列 padding 殘留）與捲動收起最後標籤列跳動（grid 列仍 0、opacity 過渡干擾），改標籤列絕對錨底、槽高歸零、捲動恢復停用 opacity 過渡；v402：標籤列消失／出現改淡出淡入、位置始終貼工具列下緣（錨底、padding 不收放）；面板隨捲收起時最後一段（面板剩標籤列高度、工具列高度快恢復）才長回＋淡入，之前不佔空位；v401：篩選面板隨頁面下捲同步收起（捲多少收多少、上捲同步展開、完全收完即關閉，標籤列依進度同步長回；搜尋工具列固定不動）；v400：取消搜尋工具列隨列表下捲收起／上捲出現，工具列固定 sticky 不動（Yeh 真機回報不穩定、來回跳動；面板開啟鎖定邏輯一併移除）；v399：頻道再點一次取消（明確平台保留、推導平台隨頻道清）；收錄者與收錄時間選取後標籤列顯示加「收錄」後綴；v398：「清除篩選條件」改靠右、低調藥丸（無底色、細描邊、muted 字與 icon）；v397：「清除篩選條件」改藥丸按鈕（icon＋文字、accent 柔和底），篩選面板右上角「清除」移除、清除入口只留數量列這一顆；v396：列表數量有篩選條件（進階／標籤／搜尋字）時改「符合條件 n 道」，後面放「清除篩選條件」按鈕清全部含搜尋字，無篩選維持「共 n 道」；v395：標籤列左右邊界貼齊畫面邊緣（tag-slot 全寬，修正 overflow 裁掉負邊距留 16px 間隙；chip 初始內距 16px、橫捲可碰邊）；v394：標籤列最後面「清除篩選」移除（面板右上角「清除」保留）；v392：已選篩選項目（來源／收錄者／收錄時間／反應）顯示在標籤列最前面、已選標籤接其後，點按取消該項（標籤取消後回原排序位置），標籤列「清除篩選」改清全部篩選（v394 已移除）；v391：搜尋工具列背景改與篩選面板同一半透明模糊（整條工具列一層 --bg 68%＋blur，搜尋列／間隙／面板透出一致，面板不再疊第二層）；v390：面板與搜尋工具列間 10px 間隙補搜尋列背景（不再完全透明穿透），面板半透明透出保留；v389：面板改真正半透明（工具列面板區去不透明底＋半透明模糊，捲列表卡片透出），面板內文回原深色系，清除底色同搜尋功能列；v388：面板深色半透明嘗試（祖先不透明底使看起來實色，已取代）；v387：平台／頻道底線改回原設計 accent 色並改細（1px）；清除按鈕文字改「清除」、下移上緣貼齊面板上滑消失邊際；v386：來源平台／頻道切換移到「來源」字標旁邊（中間 › 分隔）、底線白色、名稱改 muted 略小；「清除篩選」改浮面板右上角圓角矩形深色半透明；v385：「清除篩選」改放面板裡貼底靠右（絕對定位展開區下緣，面板捲動時固定底部）、有篩選才出現；v384：「清除篩選」改 icon＋文字非藥丸、貼近面板下方；v383：「清除全部」改面板外黏在面板下方靠右浮動（隨面板高度移動）、面板開啟且已選篩選才出現，頂部同列方案因選頻道擺不下否決；v382：移除「收起」按鈕（再點篩選 icon 關閉），「清除全部」改面板頂部第一組標題同列右側小文字按鈕、有篩選才出現，移除底部清除；v381：指定日期今年顯示「日期：M/D」、不同年份只顯示「YYYY/M/D」；v380：指定日期 chip 移回收錄時間最後；v379：指定日期選完顯示「日期：M/D」；v378：指定日期 chip 移到收錄時間第一個，選日期後只顯示日期（移除「指定日期・」前綴）；v377：收錄時間加「指定日期」單日（行事曆抽成共用元件 openDateCalendar，已存菜單與收錄時間共用、不綁菜單，拔除篩選入口仍保留共用；有收錄食譜日期粗體圓點、無者淡化不可選、左右滑切月；選完 chip 顯示日期、與其他區間 OR、徽章 1、再點取消）；v376：平台選項加平台 icon、反應選項加既有六種反應 icon、收錄者選項加頭像（無圖首字圓圈）；v375 實驗版：進階篩選標籤改與隨機頁相同排列（不顯示分類標題、全部流動排列、五類順序、分類間分隔線、chip 帶未封存料理數）；v374：「收錄時間」改多選 OR（任一區間符合，沒選即全部、不放「全部」）；v373：「時間」改名「收錄時間」、「標記」改名「反應」多選 AND（每種都要有人給）、收錄者多選 OR、標籤多選 AND、來源單選；徽章照實際選項目數（來源 1，收錄者／收錄時間／反應／標籤每個 1）；多選組不放「全部」，沒選即全部。v370：平台與頻道合併「來源」組，標題右側小文字切換只顯示一份清單、按鈕顯示已選名稱（長名刪節號）；明確選平台時頻道只剩該平台，先選頻道則平台推導顯示但頻道清單不縮小；頻道第一顆「重置」文字按鈕清平台＋頻道，再點已選平台取消；頻道身分平台＋作者，來源徽章只算 1，開啟面板已選頻道預設頻道清單；頻道多時兩行接續橫捲、少（≤4）時選項接在重置右方同列；刪節號隨已選名稱同色；v367 擠掉時標籤 padding 同步收至 0 修 v366 下邊殘留約 20px；面板高度約 v361 的 65%（上限 36svh／350px，改 svh 避免 Safari 工具列收放時面板變形）；標籤列間距改 padding 內含避免展開瞬間上移；動畫期間暫停 ResizeObserver 重算減少卡頓；展開從搜尋列與標籤列之間往下展、標籤列被擠掉不並存，收合恢復；取消右滑入；頻道最多兩行往右延伸、左到右上到下接續排列；選項改局部更新不重建面板（保留捲動與焦點）；面板上邊離搜尋列 10px、下邊貼齊分隔線、左右全寬（未捲動左邊留 16px、橫捲可碰邊）；render 卸下工具列重置捲動已保存還原；維護者 2026-12-26 回報動畫與變形問題已解決；刪節號同色維護者已驗證通過、頻道換行門檻 ≤4 暫定（原預期依螢幕與按鈕寬度算）；v371 對齊平台／頻道清單 padding 修單行高度差；v372 修點任何項目來源閃爍（render 卸下工具列使 CSS 淡入重播，改只在手動切換分頁時淡入）；待回報 v371–v378 真機手感與多選體驗 | 回報後決定保留、調整或退回 v359（commit a982f72） | — |
| 通知條兩行殘尾 | 先收尾、之後再研究；不要再用 JS 量測縮寬或截斷 | 維護者重新開啟時 | — |
| 右滑返回全站化 | 留言頁任意處右滑可用；左邊緣觸發版會與 iOS 原生手勢衝突，已否決 | 有需要時再評估其他觸發方式 | — |
| 協助頁插圖 | 等維護者給合適的手繪插畫風格參考；不要流程圖 | 拿到參考風格後先在對話呈現再上網頁 | — |
| 範本 Sheet | 規劃中未製作；目前靠建立提示詞讓 agent 建表 | 分享對象變多、建立提示詞常失敗時 | — |
| 條款條文 | privacy.html 目前只有隱私權政策 | 正式公開分享前補 | — |
| 分享給別人試用結果 | 尚未回報 | 收到回報後依問題開 issue | — |
| 真實新食譜／別人留言提示 | 模擬已驗，真實情境待回報 | 之後回報 | — |

## 第三方 review 建議（等維護者排序，不要自行先做）

- CSP／專用網域
- PNG 圖示
- Service worker 逾時與更新提示
- 「在此裝置保留登入」（與一小時 token 的取捨見 [future-risks](future-risks.md)）
- 圖片解碼驗證
- 單筆快照
- 拆模組（index.html 單檔拆分）

## 標籤規劃（尚未建立）

GitHub MCP 目前沒有建立 label 的工具，2026-12-25 先記錄規劃，之後由維護者在 GitHub 網頁建立，或有工具時再建：

| 標籤 | 用途 |
|---|---|
| `deferred` | 已記錄、刻意延後，不要催 |
| `needs-samples` | 等真實案例／樣本累積後再判斷（如 #4） |
| `blocked` | 被外部條件擋住（等回報、等參考、等第二位共編者） |

現有 issues（#1–#4）維持原樣，未加標籤、未改內容。

## 已結清（不要復活成待辦）

- 協助頁檢查與整修（v352–v358，維護者回報排版與按鈕 ok）
- 資料表／欄位定義更新機制：schema v1＋表頭指紋＋skill 寫入前檢查（v359）；破壞型變更的應變計劃見 [future-risks](future-risks.md)
- 通知與開站提示增加料理（v329，同步後提示＋訊息中心）
- 相似料理上線（v351；權重優化另見上表）
- 捲到底按鈕、留言頁右滑、深連結登入停指定頁（維護者 2026-12-25 回報 ok）
