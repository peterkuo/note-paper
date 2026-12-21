# webNotePaper 素材與授權

2026-12-18 核對本機檔案。TaiOne 僅用於純文字筆名與著作權聲明。網站與單檔保留臺灣寄語。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置 |
| --- | --- | --- | --- |
| 本機 webapp-kit 產生的起始程式、共用翻譯、文件與工具 | TaiOne，MIT | 改為便條紙，允許商用、修改和再散布，保留授權與著作權聲明 | LICENSE、README、單檔 |
| 本專案的程式、紙張 CSS、行內 SVG、tools/icons.mjs 及其 PNG、便條翻譯與文件 | TaiOne，MIT | 專案自製，同上 | LICENSE、README、問號與單檔 |
| 系統字型與瀏覽器內建功能 | 各平台提供 | 使用裝置現有資源，未打包字型 | 無隨附字型 |

使用 Node 內建模組建置。驗收工具 Playwright、Edge 不隨產品散布。沒有外部字型、圖片、第三方程式包。依使用者要求在瀏覽器 localStorage 保留一張便條的筆跡與橡皮擦路徑，另存語言和寬度偏好。手寫資料不傳送到網路，不寫入靜態資源快取或下載檔。程式不讀取截圖或剪貼簿。同一瀏覽器設定檔可讀取便條，同來源的網頁共用儲存空間。單檔僅打包原始碼與授權。

## 首次發布查核

- 2026-12-18 於[經濟部智慧財產局商標檢索系統](https://cloud.tipo.gov.tw/S282/S282WV1/)以 webNotePaper 查詢文字近似，當時顯示的 25 筆未見完全同名。案號批次查詢顯示 TaiOne 設計字 02553111（009、020）與 02520391（042）為有效註冊案。這是當日檢索紀錄，不能保證沒有混淆或侵權風險。本站使用 webNotePaper 名稱和自製紙張圖示，TaiOne 限純文字作者署名、寄語與著作權聲明，未採用他人設計字。變更品牌或用途前重新查核。
- 已核對 [MIT 授權原文](https://opensource.org/license/mit)、[GitHub Pages 使用限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)及[網站資料收集說明](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection)。這是免費靜態工具，不處理交易。GitHub Pages 會為安全目的記錄訪客 IP，已於 README 說明。筆跡和偏好為同來源儲存，使用專案前綴。
- 2026-12-18 參考 [iPhone 主畫面頂部模糊實測](https://github.com/rexdotsh/ios-pwa-top-blur) 與 [WebKit 問題紀錄](https://bugs.webkit.org/show_bug.cgi?id=317153) 理解狀態列取色。自行撰寫本專案的 HTML、CSS 與測試，沒有引入第三方程式、圖片或執行時網路請求。

## 瀏覽統計（2026-12-20）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽。未散布第三方統計程式。固定路徑和標題，排除網址參數、操作與輸入。服務會處理 IP 與瀏覽器資訊以辨識工作階段。見[隱私說明](https://www.goatcounter.com/help/privacy)和[使用條款](https://www.goatcounter.com/help/terms)。公開說明見 README，下載版不啟用。

## v019 Siri 捷徑

使用者指定且已在其 iPhone 試用的第三版簽署檔，複製為 tools/note-paper.shortcut。原始 21,887 位元組，SHA-256 為 0b0151a6902cea5f50d77e90f00c1ad7d64659977575475703dae25f0d175131。v019 建置時以 Base64 嵌入網站下載連結，v020 起改用同來源檔案連結，簽署檔內容不變，不含在離線 HTML。使用者已授權公開發布。已比對第三版簽署檔的三個動作與正式網址。簽署後的工作流程沒有固定名稱，下載檔名依介面語言決定。其他裝置的匯入名稱與執行結果仍待實測。簽章與平台服務不另行授予 MIT 授權。

操作說明參考 [Apple 主畫面安裝](https://support.apple.com/zh-tw/guide/iphone/iphea86e5236/ios)、[Apple 分享捷徑](https://support.apple.com/zh-tw/guide/shortcuts/apdf01f8c054/ios)、[Android Chrome 網頁應用程式](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=zh-Hant)及 [MDN 安裝提示](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeinstallprompt_event)。未加入第三方程式或圖像。
