# 桌遊工具箱

手機直式的桌遊小工具，純 HTML / CSS / JavaScript，不需安裝或編譯。

| 功能 | 內容 |
| --- | --- |
| 座位抽選 | 2–20 個座位，指針轉 6 秒後隨機停下 |
| 動物賽跑 | 10 種動物、5 張地圖，第 1 名 13 秒抵達，其餘 2 秒內陸續抵達 |
| 擲骰子 | 1–6 顆，6 / 12 / 20 面或自訂 2–20 面內容，滾動 5 秒 |
| 倒數計時 | 1–12 分鐘加 0–50 秒，可開關剩 1 分鐘、剩 30 秒語音提醒 |
| 阿瓦隆 | 依所選角色播放夜晚旁白（3 種人聲可選），結束後自動抽起始玩家與順／逆時鐘方向 |

## 用 GitHub Pages 上線

1. 進入 repo 的 **Settings → Pages**
2. Source 選 **Deploy from a branch**，Branch 選 **main**、資料夾選 **/(root)**，按 **Save**
3. 等 1–2 分鐘，網址是 `https://你的帳號.github.io/repo名稱/`

用手機瀏覽器打開後選「加入主畫面」，就會像 App 一樣全螢幕開啟。

## 換成自己的圖片或音樂

把檔案放進對應資料夾、檔名一致即可，不用改程式。沒有放的會使用內建插圖。

| 檔案 | 規格 |
| --- | --- |
| `assets/animals/*.png` | 面向右、純綠色 `#00FF00` 背景，程式會自動去背 |
| `assets/maps/*.jpg` | 橫式風景，程式會自動左右接續捲動 |
| `assets/avalon/*.png` | 正方形角色圖 |
| `assets/audio/race.mp3` | 賽跑背景音樂，會自動循環 |

檔名與 Gemini 提示詞請看 [圖片提示詞.md](圖片提示詞.md)。

## 檔案

- `js/core.js` 共用工具、聲音、頁面切換
- `js/art.js` 內建插圖
- `js/seats.js`、`race.js`、`dice.js`、`timer.js`、`avalon.js` 各功能
- `js/home.js` 主畫面，新增功能時在這裡加一個盒子
- `js/voice-m1.js`、`js/voice-f1.js` 阿瓦隆的另外兩種人聲
- `js/voice-data.js` 內建語音，由開源語音模型 Kokoro（Apache 2.0）產生
