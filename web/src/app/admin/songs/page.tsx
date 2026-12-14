import Link from "next/link";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { listSongsForAdmin } from "@/server/queries/admin-song-list";
import { redirect } from "next/navigation";

export const instant = false;

function statusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default async function AdminSongsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  const songs = await listSongsForAdmin(getDb());

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Songs</h1>
          <p className="text-sm text-zinc-600">
            Up to {songs.length} most recently updated — open a row to edit.
          </p>
        </div>
        <Link
          href="/admin/songs/new"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          New song
        </Link>
      </div>

      {songs.length === 0 ? (
        <div className="rounded-md border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
          No songs yet.{" "}
          <Link href="/admin/songs/new" className="text-zinc-800 underline">
            Type one in
          </Link>{" "}
          or approve a submission from the{" "}
          <Link href="/admin/queue" className="text-zinc-800 underline">
            review queue
          </Link>
          .
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2 max-sm:hidden">Artist</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 max-sm:hidden">Updated</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {songs.map((song) => (
                <tr key={song.id} className="hover:bg-zinc-50">
                  <td className="px-3 py-2 font-medium">
                    {song.title}
                    {/* On a phone the artist sits under the title instead of in its own column. */}
                    <span className="block text-xs font-normal text-zinc-500 sm:hidden">
                      {song.artistDisplayName ?? "—"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-zinc-600 max-sm:hidden">
                    {song.artistDisplayName ?? "—"}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        song.status === "published"
                          ? "text-emerald-700"
                          : "text-zinc-600"
                      }
                    >
                      {statusLabel(song.status)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-zinc-500 max-sm:hidden">
                    {song.updatedAt.toLocaleDateString("en-LK", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <Link
                      href={`/admin/songs/${song.id}`}
                      className="text-zinc-800 underline hover:no-underline"
                    >
                      Edit
                    </Link>
                    {song.status === "published" ? (
                      <>
                        {" "}
                        ·{" "}
                        <Link
                          href={`/songs/${song.id}`}
                          className="text-zinc-600 underline hover:no-underline"
                          target="_blank"
                          rel="noreferrer"
                        >
                          View
                        </Link>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}