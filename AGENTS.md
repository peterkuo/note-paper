# webNotePaper 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 先查 README.md、docs/HANDOFF.md、docs/RIGHTS.md 和 Git 工作區。保留既有修改。新偏好依共用流程維護，不在多個專案重複改寫。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。按階段本機存檔。
- 收到明確「存檔並發布」才依共用流程發布。確認該 App 的 GitHub 目的地、隱私、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。

## 本專案特有需求

- 以實體便條紙為操作參考。手機、平板優先，保持容易上手、穩定、安心。第一畫面可直接書寫，避免加入必填標題、分類或多步設定。
- 便條目前只存在同一瀏覽器的本機空間。修改儲存格式時要保留既有便條，驗證失敗提示和資料遷移。禁止把使用者內容送到網路、分析服務或離線下載成品。
- 產生圖示請用 `node tools/icons.mjs`。單檔成品為 `offline.html`，從網站下載時命名為 `webNotePaper.html`。
