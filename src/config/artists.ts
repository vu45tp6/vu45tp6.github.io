/**
 * 收藏頁的藝人連結，名字要和 Discogs 上的一樣，沒寫到的藝人只顯示名字。
 * 優先順序：自己的官網、顏社官方頁（現役藝人）、個人社群。
 */
export const artistLinks: Readonly<Record<string, string>> = {
  // 自己的官網
  蛋堡: "https://rsdr.online/",
  Leo王: "https://leowangboat.com/",
  Oddisee: "https://oddisee.co/",
  "Good Compny": "https://oddisee.co/", // Oddisee 的樂團，沒有自己的官網
  Shing02: "https://e22.com/",
  "Yusef Lateef": "https://yuseflateef.com/",

  // 顏社現役藝人
  國蛋: "https://kao-inc.com/portfolio/gdn/",
  春艷: "https://kao-inc.com/portfolio/chunyan/",
  PUZZLEMAN: "https://kao-inc.com/portfolio/puzzleman/",
  趙翊帆: "https://kao-inc.com/portfolio/zhaoyifan/",
  陳嫺靜: "https://kao-inc.com/portfolio/hsien-ching/",
  方品融: "https://kao-inc.com/portfolio/fang/",
  "DJ Mr.Gin": "https://kao-inc.com/portfolio/dj-mr-gin/",

  // 個人社群
  李權哲: "https://www.instagram.com/clouddriver_/",
  李英宏: "https://www.instagram.com/djdidilong/",
  葛仲珊: "https://www.instagram.com/misskonyc/",
  楊世暄: "https://www.instagram.com/yangshihhsuan/",
  Nujabes: "https://www.instagram.com/nujabes.official/",
  "YoungLee (李彥廷)": "https://www.instagram.com/ohmytoodeegong_337/",
};
