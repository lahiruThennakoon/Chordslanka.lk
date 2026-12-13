/** Where the site lives, without a trailing slash. */
export const siteUrl = (process.env.AUTH_URL?.trim() || "https://chordslanka.lk").replace(/\/+$/, "");
