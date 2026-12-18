# webNotePaper 接手紀錄

2026-12-18。首次發布版本 v001，main。先讀 [AGENTS.md](../AGENTS.md)、[README](../README.md) 和 [權利清單](RIGHTS.md)。從相鄰 webapp-kit 建立獨立專案，未改 webTimer。本次只調整本專案操作，無新增跨專案規則。

## 已確認的操作

- 一張一次性便條紙。用手指直接寫，固定藍色原子筆 1.0 mm，禁止紙面縮放。要留就自行截圖，不用就重整丟棄。沒有輸入框、選筆、多頁、儲存或同步。左上角為垃圾桶和還原箭頭，平時還原鍵呈灰色，可用時變藍。右上保留版號和問號，語言選單在說明文字上方。
- 紙面和 Canvas 鋪滿 100dvh，使用淡黃純色和橫線，移除原本的邊距、投影濾鏡、頂部漸層和摺角。安全區只調整操作鍵位置。app.js 使用 Canvas、Pointer Events 和合併取樣。只接收第一個指標，手指、筆、滑鼠皆可，壓力不改變線寬。固定 #183fa7 與 96/25.4 CSS px，實際物理寬度受裝置影響。紙面停用觸控縮放，瀏覽器或系統的輔助功能仍可能介入。
- 點列只留在當頁記憶體。視窗縮小時必要才等比例重繪讓筆跡都可見，維持筆寬。重整後清空，分頁被系統回收也會遺失。點垃圾桶立即清空，不詢問。只在記憶體保留上一張 3 秒，按箭頭可整張還原，重整後無法還原。舊版 webNotePaper.note.*、webNotePaper.active 不讀取、不刪除，只沿用 webNotePaper.language。locales.js 有 18 語系。
- 使用者指定第一筆也可能誤觸。暫定第一筆距落點小於 12 CSS px 時仍可還原，筆跡先正常畫出。還原會移除這筆誤觸，超時則保留新筆跡。第一筆距落點達 12 CSS px 或第二次落筆，立即放棄舊稿。再次清掉小點不重算原本 3 秒。此機制只挽救整張誤刪，無逐筆復原。
- version.js 供畫面和 sw.js 使用，快取按 scope 分隔，加 ink 前綴區別同版號的舊文字原型。預覽改用 http://127.0.0.1:4320/ 避開舊版快取。圖示用 `node tools/icons.mjs` 生成，修改程式或授權後用 `node tools/offline.mjs` 產生 offline.html 並提交。下載檔名 webNotePaper.html，僅打包空白工具、語系與授權。
- 測試用 `node --test tools/verify.mjs`，預覽用 `node tools/preview.mjs 4320`。其他命令見 README。共用規則快照保留，程式、說明、測試及快取為專案客製。

## 本機驗證

- Node 24 通過 12 項，含單檔與授權、語言、快捷鍵、圖示、筆寬、點與線、觸控取消、多指、重繪、不保存、3 秒時限、輕觸容錯、明顯書寫或第二筆取消還原及網站地圖對應。
- Windows 無頭 Edge 以 Playwright 臨時測試，模擬觸控、雙指、滑鼠、橫直切換與重整，驗證畫布像素、紙面縮放比例、語言切換、瀏覽器重整、直接清空、誤觸後還原比對、逾時、清空後旋轉與再寫、離線快取。確認手寫未寫入 localStorage。模擬快速書寫或雙指後，瀏覽器曾略過下一次 click。上方按鈕改在主要觸控指標於按鈕內放開時執行，保留滑鼠與鍵盤操作。
- 320×568、360×800、390×844、768×1024、800×1280 和對應橫向，18 語系與自動模式逐一檢查視窗與說明寬度、左右按鈕位置和語言選單順序。Ctrl+S 與問號下載比對建置結果一致，將檔案放到空目錄以新離線環境從 file:// 開啟，測手寫、語言、授權與重整清空。
- 模擬 390×844、3 倍像素密度，畫布 1170×2532。距頂部 20 與 320 CSS px 繪相同線段，兩段截圖像素一致。已測從紙面拖曳經過垃圾桶不會清空、鍵盤 Enter 清空與空白鍵還原。尚無法從桌面模擬判定手機系統工具列模糊的影響。
- 待 iPhone、iPad Safari、Android 手機和平板 Chrome 實機確認書寫延遲、手掌誤觸、截圖、直橫切換、安全區、主畫面啟動、離線冷啟動與快取升級。Mac ⌘S 僅事件測試，多語待母語校對。

## 發布與線上驗收

- 2026-12-18 使用者新增通用偏好，GitHub Pages 每次部署驗收後，發布回覆直接顯示正式入口的 QR Code 及可點擊網址，方便手機測試。共用規範已寫入 webapp-kit 的 publishing.md。快照已同步。首次發布為 v001（d1807e6）。滿版紙面與清空後 3 秒還原從 v002 起提供，部署狀態以 Pages 對應提交及線上版號為準。

- 使用者已確認公開的 [peterkuo/webNotePaper](https://github.com/peterkuo/webNotePaper) 與 [GitHub Pages](https://peterkuo.github.io/webNotePaper/)，來源為 main 根目錄。已設定 GitHub 英文 About 和 Website。授權查核見 [RIGHTS.md](RIGHTS.md)。
- 本機乾淨且明確要求發布時執行 `node tools/publish.mjs`，不要直接推送。比較 `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main`，再以 `gh api repos/peterkuo/webNotePaper/pages/builds/latest` 比對 commit 和 status。核對正式網站 version.js、版號、手寫、丟棄、語言與離線檔。
- index.html 列出自動入口與 18 個語系連結，site.js 依網址選擇 canonical，sitemap.xml 共 19 個網址。GoatCounter 與 Google Search Console 尚無本專案設定，未啟用統計、未放驗證碼，網站地圖提交與索引狀態未確認。
