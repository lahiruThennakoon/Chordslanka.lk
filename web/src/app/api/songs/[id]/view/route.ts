import { getDb } from "@/db";
import { recordSongView } from "@/server/queries/catalog";

/** Count one play of a song. Always answers 204: the page has no use for the result. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await recordSongView(getDb(), id);
  } catch (error) {
    console.error("[songs/view] could not record view:", error);
  }
  return new Response(null, { status: 204 });
}
