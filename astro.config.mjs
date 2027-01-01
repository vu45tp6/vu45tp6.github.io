// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { siteConfig } from "./src/config/site.ts";

export default defineConfig({
  site: siteConfig.siteUrl,
  trailingSlash: "always",
  /* 舊部落格的網址轉到新位置。 */
  redirects: {
    "/2026/07/12/sk8/SLUGGISH": "/blog/SLUGGISH/",
    "/2026/07/12/photography/抗爭到底": "/blog/抗爭到底/",
    "/archives": "/blog/",
    "/categories/Skateboarding-滑板": "/categories/skateboarding/",
    "/categories/Photography-攝影": "/categories/photography/",
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.endsWith(".json") && !page.endsWith(".xml") && !page.endsWith(".txt"),
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark-default" },
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
