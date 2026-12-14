import { ARTIST_PHOTO_KEY, artistPhotoStoreKey } from "@/lib/artist-photo";
import { getBlobStore } from "@/lib/storage";
import { withDbRetry } from "@/server/db-retry";

type RouteContext = { params: Promise<{ key: string }> };

/** An artist photo an admin uploaded. A new upload gets a new address, so this one never changes. */
export async function GET(_request: Request, context: RouteContext) {
  const { key } = await context.params;
  if (!ARTIST_PHOTO_KEY.test(key)) return new Response("Not found", { status: 404 });
  const bytes = await withDbRetry(() => getBlobStore().get(artistPhotoStoreKey(key)));
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
