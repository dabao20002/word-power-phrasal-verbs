# Word Power 動詞片語學習程式

專為學習 *Word Power（Word Power: Phrasal Verbs and Compounds）* 設計的筆電與手機共用直式版面動詞片語學習應用程式。

## 功能特色
- **17 個核心 Particles 下拉選單**：`out`, `in`, `into`, `up`, `down`, `off`, `away`, `on`, `over`, `under`, `back`, `about`, `around`, `across`, `through`, `by`, `along`，附 *Word Power* 核心空間意象提示。
- **高頻動詞優先排序**：從 `get`, `take`, `put`, `set`, `break`, `turn`, `run`, `come`, `go`, `make` 等高頻核心動詞起依序呈現，每個 Particle 最多收錄 40 個片語。
- **清爽分頁控制**：超過 10 個片語時每頁顯示 10 個，底部以 `<<`（第 1 頁）、`<`（前頁）、`>`（下頁）、`>>`（最後 1 頁）切換（筆電亦支援左右方向鍵換頁）。
- **片語與例句雙 MP3 發音**：內建全部 583 個片語與 827 句英文例句的自然美式英文 MP3 音檔（`audio/<particle>/*.mp3`），筆電、手機與各類瀏覽器皆可清晰播放（並保留 Web Speech API 備援）；日後若擴充詞庫可執行 `python tools/generate_audio.py` 自動補齊新音檔。
- **多義獨立切換**：單一解釋顯示「譯」，兩個以上解釋則提供「譯1」、「譯2」、「譯3」等獨立按鈕切換；每條中文解釋右方皆有「例句」按鈕可展開／隱藏英文例句。
- **筆電與手機共用**：直式手機版面設計，支援本機直接開啟，亦具備 PWA 設定（託管於 HTTPS 或 GitHub Pages 後可加入手機主畫面離線使用）。

## 線上使用（筆電與手機共用）
- **GitHub Pages 網址**：https://dabao20002.github.io/word-power-phrasal-verbs/
- **Android 手機安裝 APK**：直接前往 [GitHub Releases (`apk-latest`)](https://github.com/dabao20002/word-power-phrasal-verbs/releases/tag/apk-latest) 下載並安裝 `word-power-phrasal-verbs.apk`（V1+V2+V3 正式簽章版，直式全螢幕執行並支援 MP3 發音）。
- **iOS 全螢幕 Web App（PWA）**：用 iPhone / iPad 的 Safari 開啟上方網址 → 點選底部「分享」按鈕 → 選擇「加入主畫面」，即可擁有桌面圖示並以無網址列全螢幕模式執行。

## 本機開啟方式
1. **Windows 桌面直式視窗（推薦）**：直接雙擊 `run_word_power.bat`，即以直式手機比例（`440×860`）啟動獨立桌面視窗並支援全部 MP3 發音（需 Python 3.12 與 `pywebview`）。
2. **瀏覽器直接開啟**：直接用 Chrome / Edge / Safari 開啟 `index.html` 即可使用。
2. **本機伺服器（供手機同 Wi-Fi 測試或啟用 PWA）**：
   ```powershell
   npx --yes serve .
   ```
   或使用 Python：
   ```powershell
   python -m http.server 8080
   ```
   接著在筆電開啟 `http://localhost:8080`，或手機連入同一 Wi-Fi 開啟 `http://<筆電區網IP>:8080`。
