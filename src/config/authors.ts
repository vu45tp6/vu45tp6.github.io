import type { ImageMetadata } from "astro";
import johnsonHsieh from "@/assets/authors/johnson-hsieh.png";

export interface Author {
  /** What a post's `author` field refers to, and the URL: `/authors/<slug>/`. */
  slug: string;
  name: string;
  role: string;
  /** One line, shown under the author's name on articles and cards. */
  bio: string;
  /** The standfirst on the author's page. */
  longBio: string;
  avatar: ImageMetadata;
}

export const authors = [
  {
    slug: "johnson-hsieh",
    name: "Johnson Hsieh",
    role: "謝彰宸",
    bio: "Hi",
    longBio: "Hi",
    avatar: johnsonHsieh,
  },
] as const satisfies readonly Author[];
