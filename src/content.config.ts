import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { authors } from "./config/authors";
import { siteConfig } from "./config/site";
import { categories, tags } from "./config/taxonomy";
import { discogsLoader } from "./lib/discogs";

const slugs = <T extends { slug: string }>(list: readonly T[]) =>
  list.map((item) => item.slug) as [T["slug"], ...T["slug"][]];

const blog = defineCollection({
  loader: glob({
    pattern: "**/index.{md,mdx}",
    base: "./src/content/blog",
    generateId: ({ entry }) => entry.replace(/[\\/]index\.mdx?$/, "").replace(/\\/g, "/"),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      excerpt: z.string().default(""),
      /** 演出地點，連到場地官網，沒有官網就連 Google 地圖。 */
      venue: z.object({ name: z.string(), url: z.url() }).optional(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      category: z.enum(slugs(categories)),
      tags: z.array(z.enum(slugs(tags))).default([]),
      author: z.enum(slugs(authors)),
      thumbnail: image(),
      featured: z.boolean().default(false),
      /** false 時不當作分類圖塊的封面。 */
      sectionCover: z.boolean().default(true),
      /** 沿用舊網址的留言串，只有從舊部落格搬來的文章需要。 */
      commentsTerm: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

/** Discogs 上的收藏。封面直接用 Discogs 的網址，條款不允許另存。 */
const discogs = defineCollection({
  loader: discogsLoader(siteConfig.discogsUser),
  schema: z.object({
    title: z.string().min(1),
    artists: z.array(z.object({ name: z.string(), shown: z.string(), separator: z.string() })),
    format: z.enum(["cd", "vinyl"]),
    year: z.number().int().optional(),
    cover: z.url().optional(),
    url: z.url(),
  }),
});

const decks = defineCollection({
  loader: glob({
    pattern: "**/index.md",
    base: "./src/content/decks",
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      year: z.number().int().optional(),
      width: z.number().positive().optional(),
      brand: z.string().optional(),
      foto: z.object({ name: z.string(), url: z.url() }).optional(),
      url: z.url().optional(),
      photos: z
        .array(z.object({ src: image(), caption: z.string().optional() }))
        .default([]),
    }),
});

export const collections = { blog, discogs, decks };
