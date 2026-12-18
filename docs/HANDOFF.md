# webNotePaper 接手紀錄

2026-12-18。本機 main，v001 尚未發布。無遠端。先讀 [AGENTS.md](../AGENTS.md)、[README](../README.md) 和 [權利清單](RIGHTS.md)，以 Git 現況為準。

## 需求與目前設計

- 使用者希望沿用 webapp-kit，把實體便條紙做成適合手機與平板的極簡工具，重視安心、穩定、低心智負擔。用相鄰共用庫 tools/new.mjs 建立獨立 Git，未改動 webTimer。
- 目前採純文字。打開就能點紙面書寫，五色、建立日期、翻頁、新增、搜尋總覽、複製和刪除確認。已有空白頁時優先重用。沒有帳號、手寫、必填標題、分類、雲端同步或內建備份。這些是第一版取捨，可依實際試用再決定。
- 沒有新增跨專案規則。共用快照保留，已用 `node ../webapp-kit/tools/check.mjs .` 比對，產品檔案差異為預期客製。

## 程式與資料

- index.html、style.css 控制介面，app.js 包含 Pad 和 DOM 互動。locales.js 含 18 語系。紙張、膠帶和摺角由 CSS 描繪，SVG 自製，PNG 主畫面圖示由 tools/icons.mjs 生成。
- localStorage 每張獨立存於 webNotePaper.note.<id>，保存文字、顏色及建立時間。webNotePaper.active 和 webNotePaper.language 記最後一頁與手動語言。輸入時立即寫入，儲存失敗用記憶體保留草稿並顯示警告。重新整理前要先另行複製。清除網站資料、換瀏覽器或來源都可能看不到原有便條。
- 多分頁不即時同步。寫入前比對上次原文，發現其他分頁已改寫就另存一份，刪除前若已改寫則拒絕刪除。比對與寫入並非原子操作。文字未加密，同源網頁可能讀到，勿存敏感資料。
- version.js 驅動畫面與 sw.js 依 scope 區隔的快取。開發時相同版號可換埠避免舊快取，留意不同埠各自儲存。site.js 僅在網頁註冊 Service Worker。離線單檔排除網站腳本、安裝及下載入口，保留授權和寄語。下載內容不含便條。
- [README](../README.md) 列出完整命令。圖示變更執行 `node tools/icons.mjs`。頁面、程式、版號、語言或授權變更後執行 `node tools/offline.mjs` 產生 offline.html，一起提交。測試用 `node --test tools/verify.mjs`。本機預覽用 `node tools/preview.mjs 4317`，開啟 http://127.0.0.1:4317/ 。

## 驗證

- Node 24，7 項測試通過。語系與首選規則、打包一致性與 MIT、Ctrl+S 和 ⌘S 事件、快取與圖示、資料重開及刪除、儲存失敗、跨分頁衝突。
- Windows 無頭 Edge 搭配 Playwright 臨時測試，模擬觸控輸入、換色、翻頁、搜尋、刪除取消與確認、重開、長文、複製與被拒後手動選取、儲存失敗警示、手動語言切換與重開、自動模式及網址覆寫含 RTL。首次測剪貼簿讀回文字時 Windows 使用 CRLF，後續測試改用模擬剪貼簿。
- 視窗 320×568、360×800、390×844、768×1024、800×1280 及其橫向，加上 1280×850、390×375，共 12 組逐一切換 18 語系，頁面與說明無水平溢出、日期無折行、編輯區頂端未移動。另檢視 740×195 輸入時極短視窗。未模擬實際鍵盤與瀏海。
- 已驗證網站快取斷網重載、恢復連線、同 scope 模擬舊快取清理及保留不同 scope。Edge 的 Ctrl+S 與問號下載都比對過檔案內容。把下載檔移到空資料夾，用全新離線瀏覽器環境從 file:// 寫入、改語言、重載並查閱 MIT。單檔不會自動更新，各瀏覽器對本機檔案的儲存行為可能不同。
- 待實機驗收 iPhone、iPad Safari 和 Android 手機、平板 Chrome 的直橫向、觸控與安全區、中文輸入法及鍵盤縮放、加入主畫面、離線冷啟動與實際版本升級。Mac ⌘S 尚未實機測試。多語待母語校對。

## 發布前

待確認 GitHub 擁有者、可見性、儲存庫、Pages 來源、英文 About 和正式網址。再處理 README 正式連結、canonical、hreflang、網站地圖、GoatCounter 與 Google Search Console。目前沒有統計與搜尋驗證資料。先依權利清單查核商標、服務及隱私。明確要求發布才於乾淨 main 執行 `node tools/publish.mjs`，核對遠端提交、Pages 部署、網站版號、快取及單檔。
