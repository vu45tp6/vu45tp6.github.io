# Johnson's Blog

<https://vu45tp6.github.io>，用 [Astro](https://astro.build) 和 [Quiet Pages](https://github.com/xocothemes/quietpages) 主題（MIT 授權，見 `LICENSE`）製作。

- `source` 分支：網站原始碼，平常改這裡。
- `main` 分支：建置後的網頁，由 GitHub Actions 產生，不要手動修改。

## 預覽和發布

需要 Node 22.23.4 以上。

```sh
npm ci
npm run dev      # 預覽，打開終端機顯示的網址
npm run deploy   # 先 commit，再執行；會檢查並推上 GitHub
```

推上 `source` 後，GitHub Actions 的 Publish 會建置並發布，不執行 `npm run deploy`、直接 push 也可以。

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
```

- `draft: true`：先不公開。
- `source` 分支為公開；尚未完成且不希望上傳的文章可暫存在 `.private/drafts/`，完成後再放回原文章資料夾。
- `sectionCover: false`：不當作分類的封面。
- `featured: true`：首頁主打文章。
- 新的分類或標籤先加到 `src/config/taxonomy.ts`。
- 照片會公開，放進來之前先縮小並移除 GPS 資訊。

## 新增 CD 或黑膠

加到 [Discogs 的收藏](https://www.discogs.com/user/JohnsonHsieh/collection)就好，網站會自動更新，通常要幾個小時。想馬上更新，到 GitHub 的 Actions 分頁執行 Publish。

- 讀取收藏需要 Discogs 的 token，存在 repo 的 Actions secret `DISCOGS_TOKEN`。沒有 token 也能建置，只是看不到 Discogs 上的唱片。
- 定時更新只在 repo 的預設分支是 `source` 時執行。repo 60 天沒有動靜時 GitHub 會停用排程，要到 Actions 分頁重新啟用。
- 封面和資料的標示、更新頻率依照 [Discogs API 條款](https://support.discogs.com/hc/en-us/articles/360009334593)，不要拿掉。
- 藝人名字的連結寫在 `src/config/artists.ts`，名字要和 Discogs 上的一樣。優先用自己的官網，再來是顏社官方頁，最後是個人社群。
- 只顯示 CD 和黑膠。Discogs 上找不到的唱片，要先到 Discogs 登錄，再加進收藏。

## 新增滑板板身

在 `src/content/decks/` 新增一個資料夾，內含 `index.md` 與照片。Collection 的 Skateboard Decks 區域會自動讀取資料，和 Discogs 唱片收藏分開管理。

```yaml
title: "專心"
year: 2025
width: 8.25
foto:
  name: "哈大蜜瓜"
  url: "https://www.instagram.com/hadamigua/"
url: "https://www.instagram.com/p/DO8Ryf9DKus/"
photos:
  - src: ./official.webp
    caption: "Official photo"
```

- `brand`、`year`、`width`、`foto` 和 `url` 視需要填寫。
- 想加上使用過的板身照片時，在 `photos` 下再新增照片項目即可，第一張會顯示在收藏卡片上方。
- 發布照片前先移除 GPS 資訊。

## 設定

| 內容                                | 檔案                    |
| ----------------------------------- | ----------------------- |
| 網站名稱、社群連結、Formspree、留言 | `src/config/site.ts`    |
| 首頁文字                            | `src/config/home.ts`    |
| 個人資訊                            | `src/config/authors.ts` |
| 舊網址轉址                          | `astro.config.mjs`      |

文章下方的留言使用 [giscus](https://giscus.app)，存在這個 repo 的 Discussions。`commentsTerm` 讓搬過來的文章接回舊網址的留言，不要改動。資料夾改名後，那篇文章的留言會從頭開始。
