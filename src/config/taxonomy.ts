export interface Term {
  slug: string;
  name: string;
}

export interface Category extends Term {
  /** Shown on the sections page. Leave it out and nothing is shown. */
  description?: string;
}

/** Order matters: the homepage and footer list sections in this order. */
export const categories: readonly Category[] = [
  { slug: "live-shows", name: "Live shows/專場" },
  { slug: "photography", name: "Photography/攝影" },
  { slug: "skateboarding", name: "Skateboarding/滑板" },
];

export const tags: readonly Term[] = [
  { slug: "滑板雜誌", name: "滑板雜誌" },
  { slug: "土地正義", name: "土地正義" },
];
