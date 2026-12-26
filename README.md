# Johnson's Blog

<https://vu45tp6.github.io>，用 [Astro](https://astro.build) 和 [Quiet Pages](https://github.com/xocothemes/quietpages) 主題（MIT 授權，見 `LICENSE`）製作。

- `source` 分支：網站原始碼，平常改這裡。
- `main` 分支：建置後的網頁，由 GitHub Actions 產生，不要手動修改。

## 預覽和發布

需要 Node 22.23.4 以上。

```sh
npm ci
npm run dev      # 預覽，打開終端機顯示的網址
npm run deploy   # 先 commit，再執行；會檢查並推上 GitHub，再由 Actions 發布
```

換電腦或第一次使用時，先執行 `npm ci`。平常改之前先 `git pull`，改完在本機看過，再 commit 和發布。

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

## 新增 CD 或黑膠

加到 [Discogs 的收藏](https://www.discogs.com/user/JohnsonHsieh/collection)就好，網站每 3 小時更新一次。想馬上更新，到 GitHub 的 Actions 分頁執行 Publish。

- 讀取收藏需要 Discogs 的 token，存在 repo 的 Actions secret `DISCOGS_TOKEN`。本機沒有 token 也能預覽，只是看不到 Discogs 上的唱片。
- 封面和資料的標示、更新頻率依照 [Discogs API 條款](https://support.discogs.com/hc/en-us/articles/360009334593)，不要拿掉。

Discogs 上找不到的唱片，寫在 `src/content/collection/albums.csv`。用 Excel 打開，一張專輯一列，存檔時選「CSV UTF-8」。

| 欄位     | 內容                                                              |
| -------- | ----------------------------------------------------------------- |
| `title`  | 專輯名稱                                                          |
| `artist` | 演出者                                                            |
| `format` | `cd` 或 `vinyl`，兩種都有就寫兩列                                 |
| `year`   | 年份，可以留空                                                    |
| `cover`  | 封面檔名，圖片放在 `src/content/collection/covers/`，留空顯示文字 |

## 設定

| 內容                                | 檔案                    |
| ----------------------------------- | ----------------------- |
| 網站名稱、社群連結、Formspree、留言 | `src/config/site.ts`    |
| 首頁文字                            | `src/config/home.ts`    |
| 個人資訊                            | `src/config/authors.ts` |
| 舊網址轉址                          | `astro.config.mjs`      |

文章下方的留言使用 [giscus](https://giscus.app)，存在這個 repo 的 Discussions。`commentsTerm` 讓搬過來的文章接回舊網址的留言，不要改動。資料夾改名後，那篇文章的留言會從頭開始。

## 舊的 Hexo 部落格

舊網站留在 Git 紀錄裡：原始碼是 `source` 分支的 `ac93d68`（包含矩陣計算工具和〈二次型的幾何意義〉），建置後的網頁是 `main` 分支的 `5530422`。要取回時執行 `git switch -c hexo-source ac93d68`。
