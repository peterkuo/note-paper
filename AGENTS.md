# webNotePaper 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 先查 README.md、docs/HANDOFF.md、docs/RIGHTS.md 和 Git 工作區。保留既有修改。新偏好依共用流程維護，不在多個專案重複改寫。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。按階段本機存檔。
- 收到明確「存檔並發布」才依共用流程發布。確認該 App 的 GitHub 目的地、隱私、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。

## 本專案特有需求

- 使用者指定只有一張手寫便條紙。手指滑過直接寫，固定原子筆藍、1.0 CSS mm，不提供縮放或筆具設定。紙面鋪滿可視區，工具避開安全區。垃圾桶固定左上角，旁邊放平時灰色的還原箭頭，版號和問號留在右上。語言選單放在問號內的說明文字之前，保留離線工具下載。
- 點垃圾桶立即清空，不詢問。只給 3 秒還原整張誤刪便條。容許第一筆輕觸或小幅移動，明顯書寫後停用還原，避免舊內容覆蓋新字。
- 要留就由使用者手動截圖，重整即丟棄。筆跡只在當頁記憶體，不得自動保存、上傳或打包。舊版文字便條不讀取也不清除。旋轉與調整視窗時維持筆跡。
- 產生圖示請用 `node tools/icons.mjs`。單檔成品為 `offline.html`，從網站下載時命名為 `webNotePaper.html`。
