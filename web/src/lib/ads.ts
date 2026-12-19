/**
 * Adverts are off until the AdSense account exists: nothing here loads a
 * script or reserves space unless the publisher id is set on the server.
 */

export type AdPlace = "songTop" | "songEnd" | "list";

const PUBLISHER = /^ca-pub-\d{10,20}$/;
const SLOT = /^\d{6,20}$/;

/** The AdSense publisher id, e.g. "ca-pub-1234567890123456", or null when adverts are off. */
export function adsClient(): string | null {
  const value = (process.env.ADSENSE_CLIENT ?? "").trim();
  return PUBLISHER.test(value) ? value : null;
}

const SLOT_ENV: Record<AdPlace, string> = {
  songTop: "ADSENSE_SLOT_SONG_TOP",
  songEnd: "ADSENSE_SLOT_SONG_END",
  list: "ADSENSE_SLOT_LIST",
};

/** The ad unit id for one place on the site, or null when that place has none. */
export function adSlotId(place: AdPlace): string | null {
  const value = (process.env[SLOT_ENV[place]] ?? "").trim();
  return SLOT.test(value) ? value : null;
}

/** What /ads.txt says: who may sell the site's ad space. Null when adverts are off. */
export function adsTxt(): string | null {
  const client = adsClient();
  if (!client) return null;
  return `google.com, ${client.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`;
}
