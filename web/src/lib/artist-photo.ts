/** Photos an admin uploads are kept by us and served from this path. */
export const ARTIST_PHOTO_PATH = "/api/artist-photo/";
export const ARTIST_PHOTO_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[a-z0-9]{8}$/;
export const ARTIST_PHOTO_MAX_BYTES = 4 * 1024 * 1024;
export const ARTIST_PHOTO_CREDIT_MAX = 120;

/** Where a photo is kept in the file store. */
export const artistPhotoStoreKey = (key: string) => `artist-photo/${key}`;

/** The key of a photo we hold, from the address stored on the artist; null for a photo kept elsewhere. */
export function ownArtistPhotoKey(photoUrl: string | null | undefined): string | null {
  if (!photoUrl?.startsWith(ARTIST_PHOTO_PATH)) return null;
  const key = photoUrl.slice(ARTIST_PHOTO_PATH.length);
  return ARTIST_PHOTO_KEY.test(key) ? key : null;
}
