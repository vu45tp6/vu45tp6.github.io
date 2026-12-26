export const homeConfig = {
  hero: {
    /** Words wrapped in `*asterisks*` are set in italic. */
    title: "Hi",
    primary: { label: "Read the lead essay" },
    secondary: { label: "View the photographs", href: "/categories/live-shows/" },
  },
  latest: {
    title: "Latest writing",
    /** How many posts the grid shows, per section filter. */
    count: 6,
  },
  sections: {
    title: "Browse by section",
  },
};

export const subscribeConfig = {
  title: "A quieter inbox.",
  lead: "New writing and photographs, sent by email.",
  note: "",
  button: "Subscribe",
};

/** siteConfig.forms.newsletter 沒有填時，訂閱區塊改用 RSS。 */
export const rssConfig = {
  title: "Follow along.",
  lead: "New writing and photographs, straight to your RSS reader.",
  button: "RSS feed",
};
