import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { getDb } from "@/db";
import { persons } from "@/db/schema";
import { requireAdminSession } from "@/lib/admin-api";
import {
  ARTIST_PHOTO_CREDIT_MAX,
  ARTIST_PHOTO_MAX_BYTES,
  ARTIST_PHOTO_PATH,
  artistPhotoStoreKey,
  ownArtistPhotoKey,
} from "@/lib/artist-photo";
import { getBlobStore } from "@/lib/storage";
import { sniffUpload } from "@/lib/upload/file-type";
import { withDbRetry } from "@/server/db-retry";
import { CATALOG_TAG } from "@/server/queries/cached";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHOTO_PX = 512;

type RouteContext = { params: Promise<{ id: string }> };

const problem = (error: string, status: number) => NextResponse.json({ error }, { status });

async function findArtist(id: string) {
  if (!UUID.test(id)) return null;
  const rows = await withDbRetry(() =>
    getDb()
      .select({ id: persons.id, photoUrl: persons.photoUrl })
      .from(persons)
      .where(and(eq(persons.id, id), eq(persons.role, "artist")))
      .limit(1),
  );
  return rows[0] ?? null;
}

/** Pages that show the artist's face pick up the change. */
function refresh(artistId: string) {
  revalidatePath(`/artists/${artistId}`);
  revalidatePath("/admin/artists");
  revalidateTag(CATALOG_TAG, "max");
}

/** Put a photo on an artist. The picture is cut square and shrunk before it is kept. */
export async function POST(request: Request, context: RouteContext) {
  const { response } = await requireAdminSession();
  if (response) return response;
  const artist = await findArtist((await context.params).id);
  if (!artist) return problem("not_found", 404);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return problem("bad_request", 400);
  }
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return problem("no_file", 400);
  if (file.size > ARTIST_PHOTO_MAX_BYTES) return problem("too_big", 413);
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = sniffUpload(bytes);
  if (kind !== "image/jpeg" && kind !== "image/png" && kind !== "image/webp") return problem("not_a_photo", 415);
  const credit = String(form.get("credit") ?? "").trim().slice(0, ARTIST_PHOTO_CREDIT_MAX) || null;

  let photo: Buffer;
  try {
    // Faces sit near the top of a portrait, so the square is cut from there.
    photo = await sharp(bytes)
      .rotate()
      .resize(PHOTO_PX, PHOTO_PX, { fit: "cover", position: "top" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return problem("not_a_photo", 415);
  }

  const key = `${artist.id}-${randomBytes(4).toString("hex")}`;
  const store = getBlobStore();
  await withDbRetry(() => store.put(artistPhotoStoreKey(key), photo, { contentType: "image/webp", sizeBytes: photo.length }));
  await withDbRetry(() =>
    getDb()
      .update(persons)
      .set({ photoUrl: `${ARTIST_PHOTO_PATH}${key}`, photoCredit: credit, photoSourceUrl: null })
      .where(eq(persons.id, artist.id)),
  );
  const old = ownArtistPhotoKey(artist.photoUrl);
  if (old) await store.delete(artistPhotoStoreKey(old)).catch(() => undefined);

  refresh(artist.id);
  return NextResponse.json({ ok: true, photoUrl: `${ARTIST_PHOTO_PATH}${key}` });
}

/** Take the photo off an artist; they go back to their initials. */
export async function DELETE(_request: Request, context: RouteContext) {
  const { response } = await requireAdminSession();
  if (response) return response;
  const artist = await findArtist((await context.params).id);
  if (!artist) return problem("not_found", 404);

  await withDbRetry(() =>
    getDb()
      .update(persons)
      .set({ photoUrl: null, photoCredit: null, photoSourceUrl: null })
      .where(eq(persons.id, artist.id)),
  );
  const old = ownArtistPhotoKey(artist.photoUrl);
  if (old) await getBlobStore().delete(artistPhotoStoreKey(old)).catch(() => undefined);

  refresh(artist.id);
  return NextResponse.json({ ok: true });
}
