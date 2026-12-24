# note-paper 專案知識庫

## 🏛️ 憲法原則（不可動底線）

- **預設極簡一頁不可破壞**：未開啟進階選項時，永遠維持「打開即寫、純藍原子筆 1.0 CSS mm、兩指橡皮擦、紙面零多餘按鈕」的單頁便條紙體驗。
- **純線稿定位**：不提供筆畫粗細與深淺（透明度）設定；存檔備份維持裝置原生螢幕截圖，絕不上傳筆跡或將筆跡打包進離線下載檔。
- **零誤擦優先**：當開啟「可伸縮畫布」讓兩指負責縮放平移時，必須將橡皮擦改為明確按鈕切換，禁止讓兩指縮放與兩指橡皮擦並存造成誤擦。
- **向後相容既有筆跡**：任何新工具或延伸座標都必須相容既有 `webNotePaper.ink.v1` 格式，切回一頁模式時不可丟失已畫內容或原色。

## ⭐ 核心重點與現行決策

- **紙張模式（`webNotePaper.zoomable`，預設關閉）**：
  - 開啟「可伸縮畫布」後支援 `0.1x`～`8x` 無限延伸（含負座標）、兩指縮放平移、電腦滾輪與空白鍵／中右鍵拖曳。
  - 書寫與擦除寬度皆「跟螢幕固定」（放大可寫極細字）；縮小時墨跡隨比例縮小且下限鎖在 **1 實體像素**，低於 `0.5x` 漸淡、`0.3x` 隱藏背景橫線，橡皮擦維持原世界寬度以免縮小誤擦鄰近線條。
- **底部膠囊與左上角 Undo/Redo（僅伸縮模式顯示）**：
  - 底部安全區上方放四工具（藍 `#183fa7`、黑 `#1f2421`、紅 `#b82e24`、橡皮擦）＋ 一鍵「全覽 ↔ 100%」。重開記住筆色（`webNotePaper.penColor`），永不自動停在橡皮擦。
  - 橡皮擦寬度擴大至 `1～30 mm`，短點切換、長按 400ms 或右鍵展開 `2/5/10/20/30 mm` 快速選擇列。
  - 左上角沿用 `#undo`（最多 20 步逐筆復原），右側補同風格鏡像 `#redo`；點垃圾桶後 3 秒內點 `#undo` 仍優先還原整張便條。
- **多份主畫面與雙圖示**：
  - `tools/icons.mjs` 產出深藍底格線三色筆 `icons/canvas-180.png` / `192.png`，切換紙張模式時動態更換 `apple-touch-icon` 與 `icon`，支援 iPhone/iPad Safari 存兩份不同圖示與獨立儲存。
  - 支援 `#paper=zoomable` / `#paper=fixed` 單次開啟參數（不覆寫既有偏好）。
- **踩坑與防雷紀錄**：
  - **R042 連結與離線封存檢查**：`offline.html` 與 `tools/history.mjs` 的 `fixedHTML()` 原本全面禁止所有 `href=`，加入 R042 的 `https://peterkuo.github.io/webApps/` 外部連結時，須在 `tools/verify.mjs` 與 `tools/history.mjs` 精準白名單該單一連結，仍嚴禁其他 `href=` / `src=`。
  - **Canvas 重繪狀態相容**：`tools/verify.mjs` 有測試會驗證 `resize()` 重繪完最後一筆擦除後的 `ctx.globalCompositeOperation === 'destination-out'`，因此 `render()` 迴圈結束後不可擅自重置 `globalCompositeOperation`。
  - **Git 提交身分**：本機環境未設全域 `git user.name` / `user.email`，提交時須比照 `tools/publish.mjs` 沿用既有 repo 作者設定。
  - **PowerShell 5.1 編碼與 HTTPS**：呼叫本機 API 傳中文 JSON 須轉 UTF-8 位元組；查核線上 Pages 優先看 `gh api .../pages/builds/latest`。

## 📥 近期討論收件區

- （2026-12-24 已壓縮清空；待實機驗收 `v025` 後再依回饋補充。）
