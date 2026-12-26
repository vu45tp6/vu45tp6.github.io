export interface NavLink {
  label: string;
  href: string;
}

export interface SocialLink extends NavLink {
  /** A file name from `src/icons/bootstrap`, used as `social-<name>`. */
  icon: string;
}

export const siteConfig = {
  name: "Johnson's Blog",
  title: "Johnson's Blog",
  description: "專場、攝影、雜誌",
  siteUrl: "https://vu45tp6.github.io",
  language: "zh-TW",
  locale: "zh_TW",
  dateLocale: "en-US",
  socialImage: "/og-image.png",

  /** Used to estimate read time when a post has no `readingTime`. */
  wordsPerMinute: 220,
  /** 中文以字數計算。 */
  charactersPerMinute: 400,

  email: "zc931114@gmail.com",

  /** 聯絡表單送到這個 Formspree 網址。 */
  contactForm: "https://formspree.io/f/xljnawvv",

  /** 收藏頁讀取這個 Discogs 帳號的公開收藏。 */
  discogsUser: "JohnsonHsieh",

  /** 文章下方的 giscus 留言，存在 GitHub Discussions。`repo` 留空就不顯示。 */
  comments: {
    repo: "vu45tp6/vu45tp6.github.io",
    repoId: "R_kgDOPZ_L5Q",
    category: "Announcements",
    categoryId: "DIC_kwDOPZ_L5c4DBB-n",
  },

  socials: [
    { label: "GitHub", href: "https://github.com/vu45tp6", icon: "github" },
    {
      label: "Facebook",
      href: "https://www.facebook.com/xie.zhang.chen.416457",
      icon: "facebook",
    },
    { label: "Instagram", href: "https://www.instagram.com/7en_13", icon: "instagram" },
    { label: "YouTube", href: "https://youtube.com/@vu45tp6", icon: "youtube" },
  ] satisfies SocialLink[],
};

export const navigation: NavLink[] = [
  { label: "Writing", href: "/blog/" },
  { label: "Sections", href: "/categories/" },
  { label: "Collection", href: "/collection/" },
  { label: "Contributors", href: "/authors/" },
  { label: "About", href: "/about/" },
];

export const footerLinks: NavLink[] = [
  { label: "Archive", href: "/blog/" },
  { label: "Collection", href: "/collection/" },
  { label: "Contributors", href: "/authors/" },
  { label: "Tags", href: "/tags/" },
  { label: "About", href: "/about/" },
  { label: "Contact", href: "/contact/" },
  { label: "RSS feed", href: "/rss.xml" },
];
