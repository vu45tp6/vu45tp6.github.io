# 專案編輯規範

- 原始碼在 `source` 分支，`main` 是建置結果，不要手動修改。
- 新增文章、設定位置和發布方式見 `README.md`。
- 保留 Quiet Pages 原本的版面和元件，只改內容和配色。
- 專場只放官方名稱、日期、照片和場地連結。
- 不要改動文章的 `commentsTerm` 和資料夾名稱，否則會看不到舊留言，網址也會失效。
- 發布照片前先移除 GPS 資訊。
- 修改後先執行 `npm run check` 和 `npm run build`，用 `npm run dev` 看過畫面，再執行 `npm run deploy`。
