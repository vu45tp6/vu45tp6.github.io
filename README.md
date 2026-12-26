# Johnson's Blog

<https://vu45tp6.github.io>，用 [Astro](https://astro.build) 和 [Quiet Pages](https://github.com/xocothemes/quietpages) 主題（MIT 授權，見 `LICENSE`）製作。

- `source` 分支：網站原始碼，平常改這裡。
- `main` 分支：建置後的網頁，由 `npm run deploy` 產生，不要手動修改。

## 預覽和發布

需要 Node 22.23.4 以上。

```sh
npm ci
npm run dev      # 預覽，打開終端機顯示的網址
npm run deploy   # 先 commit，再執行；會檢查、建置並發布
```

第一次使用新版時，請重新 clone 到新資料夾。舊的 Hexo 資料夾裡有 Git 忽略的 `public/`，直接切換過來會混進新網站。

## 新增文章或專場

在 `src/content/blog/` 新增一個資料夾，資料夾名稱就是網址，裡面放 `index.mdx` 和照片。最簡單的方法是複製一個現有的資料夾來改，專場可以參考 `shing02-hexalogy`。

```yaml
title: 官方名稱
venue:
  name: 場地名稱
  url: 場地官網，沒有就用 Google 地圖
date: 2026-06-26
category: live-shows # live-shows、photography 或 skateboarding
tags: []
author: johnson-hsieh
thumbnail: ./cover.jpg
thumbnailAlt: 照片的文字描述
```

- `draft: true`：先不公開。
- `sectionCover: false`：不當作分類的封面。
- `featured: true`：首頁主打文章。
- 新的分類或標籤先加到 `src/config/taxonomy.ts`。
- 照片會公開，放進來之前先縮小並移除 GPS 資訊。

## 設定

| 內容                                | 檔案                    |
| ----------------------------------- | ----------------------- |
| 網站名稱、社群連結、Formspree、留言 | `src/config/site.ts`    |
| 首頁文字                            | `src/config/home.ts`    |
| 個人資訊                            | `src/config/authors.ts` |
| 舊網址轉址                          | `astro.config.mjs`      |

文章下方的留言使用 [giscus](https://giscus.app)，存在這個 repo 的 Discussions。`commentsTerm` 讓搬過來的文章接回舊網址的留言，不要改動。資料夾改名後，那篇文章的留言會從頭開始。

其他主題設定見 `CUSTOMIZATION.md`。

## 舊的 Hexo 部落格

完整保留在 `backup/hexo-source`（原始碼，包含矩陣計算工具和〈二次型的幾何意義〉）和 `backup/hexo-main`（建置後的網頁）。
