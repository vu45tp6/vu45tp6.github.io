import type { Loader } from "astro/loaders";

interface CollectionPage {
  pagination: { pages: number };
  releases: {
    instance_id: number;
    basic_information: {
      id: number;
      title: string;
      year: number;
      cover_image: string;
      artists: { name: string; anv: string; join: string }[];
      formats: { name: string }[];
    };
  }[];
}

type Release = CollectionPage["releases"][number]["basic_information"];

/** `name` 用來對應連結，`shown` 是唱片上的寫法。同名的演出者在 Discogs 上會有編號，例如「Nas (2)」。 */
const artistCredits = (artists: Release["artists"]) =>
  artists.map(({ name, anv, join }, index) => {
    const plain = name.replace(/ \(\d+\)$/, "");
    const word = join.trim();
    const separator = !word || word === "," ? ", " : ` ${word} `;
    return {
      name: plain,
      shown: anv || plain,
      separator: index === artists.length - 1 ? "" : separator,
    };
  });

const albumFormat = (formats: Release["formats"]) => {
  const names = formats.map((format) => format.name);
  if (names.includes("Vinyl")) return "vinyl";
  if (names.some((name) => ["CD", "CDr", "SACD"].includes(name))) return "cd";
  return undefined;
};

/** 建置時讀取 Discogs 上的公開收藏。沒有 DISCOGS_TOKEN 就略過，方便在本機預覽。 */
export const discogsLoader = (user: string): Loader => ({
  name: "discogs",
  load: async ({ store, parseData, logger }) => {
    store.clear();
    const token = process.env.DISCOGS_TOKEN;
    if (!token) {
      logger.warn("沒有 DISCOGS_TOKEN，收藏頁不會顯示 Discogs 上的唱片。");
      return;
    }

    let pages = 1;
    for (let page = 1; page <= pages; page += 1) {
      const response = await fetch(
        `https://api.discogs.com/users/${user}/collection/folders/0/releases?per_page=100&page=${page}`,
        {
          headers: {
            Authorization: `Discogs token=${token}`,
            "User-Agent": "BlogCollectionSync/1.0",
          },
        },
      );
      if (!response.ok) throw new Error(`Discogs 回應 ${response.status}，讀不到收藏。`);
      const data = (await response.json()) as CollectionPage;
      pages = data.pagination.pages;

      for (const { instance_id, basic_information: release } of data.releases) {
        const format = albumFormat(release.formats);
        if (!format) {
          logger.warn(`略過「${release.title}」，不是 CD 或黑膠。`);
          continue;
        }
        const id = String(instance_id);
        store.set({
          id,
          data: await parseData({
            id,
            data: {
              title: release.title,
              artists: artistCredits(release.artists),
              format,
              year: release.year || undefined,
              cover: release.cover_image || undefined,
              url: `https://www.discogs.com/release/${release.id}`,
            },
          }),
        });
      }
    }
    logger.info(`從 Discogs 讀到 ${store.keys().length} 張唱片。`);
  },
});
