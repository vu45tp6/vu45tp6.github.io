import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";
import { parse } from "csv-parse/sync";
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
      readingTime: z.number().int().positive().optional(),
      category: z.enum(slugs(categories)),
      tags: z.array(z.enum(slugs(tags))).default([]),
      author: z.enum(slugs(authors)),
      thumbnail: image(),
      thumbnailAlt: z.string(),
      featured: z.boolean().default(false),
      /** false 時不當作分類圖塊的封面。 */
      sectionCover: z.boolean().default(true),
      /** 沿用舊網址的留言串，只有從舊部落格搬來的文章需要。 */
      commentsTerm: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

const albumFields = {
  title: z.string().min(1),
  artist: z.string().min(1),
  format: z.enum(["cd", "vinyl"]),
  year: z.coerce.number().int().optional(),
};

/** Discogs 上的收藏。封面直接用 Discogs 的網址，條款不允許另存。 */
const discogs = defineCollection({
  loader: discogsLoader(siteConfig.discogsUser),
  schema: z.object({ ...albumFields, cover: z.url().optional(), url: z.url() }),
});

/** Discogs 上找不到的唱片，可以用 Excel 編輯。空白的欄位當作沒填。 */
const albums = defineCollection({
  loader: file("src/content/collection/albums.csv", {
    parser: (text) =>
      parse<Record<string, string>>(text, {
        bom: true,
        columns: true,
        trim: true,
        skip_empty_lines: true,
        skip_records_with_empty_values: true,
      }).map((row, index) => ({
        id: String(index + 1),
        title: row.title,
        artist: row.artist,
        format: row.format.toLowerCase(),
        year: row.year || undefined,
        cover: row.cover ? `./covers/${row.cover}` : undefined,
      })),
  }),
  schema: ({ image }) => z.object({ ...albumFields, cover: image().optional() }),
});

export const collections = { blog, albums, discogs };
