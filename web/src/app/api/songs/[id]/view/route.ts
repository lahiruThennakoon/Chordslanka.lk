import { createHash } from "node:crypto";
import { getDb } from "@/db";
import { getClientIp } from "@/lib/http/client-ip";
import { bumpCounter } from "@/lib/rate-limit/bump";
import { recordSongView } from "@/server/queries/catalog";

/** Far more songs than anyone opens in an hour; past it, plays stop counting. */
const VIEWS_PER_HOUR = 120;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DONE = () => new Response(null, { status: 204 });

/** Count one play of a song. Always answers 204: the page has no use for the result. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return DONE();
  // Only the site's own pages count plays. Browsers say where a request came
  // from; a request sent from another site is ignored.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return DONE();

  try {
    const db = getDb();
    const salt = process.env.AUTH_SECRET ?? "chordslanka-rate-limit";
    const key = createHash("sha256").update(`${salt}:views:${getClientIp(request)}`).digest("hex");
    // One address cannot push a song up the charts by asking again and again.
    if ((await bumpCounter(db, key)).hourCount > VIEWS_PER_HOUR) return DONE();
    await recordSongView(db, id);
  } catch (error) {
    console.error("[songs/view] could not record view:", error);
  }
  return DONE();
}
