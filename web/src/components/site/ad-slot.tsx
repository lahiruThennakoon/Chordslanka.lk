import { adSlotId, adsClient, type AdPlace } from "@/lib/ads";
import { AdUnit } from "./ad-unit";

/** An advert in one of the site's three places. Renders nothing until adverts are switched on. */
export function AdSlot({ place }: { place: AdPlace }) {
  const client = adsClient();
  const slot = adSlotId(place);
  if (!client || !slot) return null;
  // Above the chords the advert is a fixed low banner; elsewhere it may be taller.
  return <AdUnit client={client} slot={slot} shape={place === "songTop" ? "banner" : "block"} />;
}
