import Link from "next/link";
import { auth, signOut } from "@/auth";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let session = null;
  try {
    session = await auth();
  } catch (error) {
    console.error("[admin/layout] session lookup failed:", error);
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/admin" className="font-semibold tracking-tight">
              Chordslanka admin
            </Link>
            {session?.user && (
              <nav className="flex gap-1 text-sm text-zinc-600 max-sm:-mx-2">
                <Link href="/admin/queue" className="rounded-md px-2 py-2 hover:bg-zinc-100 hover:text-zinc-900">
                  Queue
                </Link>
                <Link href="/admin/songs" className="rounded-md px-2 py-2 hover:bg-zinc-100 hover:text-zinc-900">
                  Songs
                </Link>
                <Link href="/admin/artists" className="rounded-md px-2 py-2 hover:bg-zinc-100 hover:text-zinc-900">
                  Artists
                </Link>
                <Link href="/admin/inbox" className="rounded-md px-2 py-2 hover:bg-zinc-100 hover:text-zinc-900">
                  Inbox
                </Link>
                <Link href="/admin/legacy" className="rounded-md px-2 py-2 hover:bg-zinc-100 hover:text-zinc-900">
                  Legacy
                </Link>
              </nav>
            )}
          </div>
          {session?.user ? (
            <div className="flex min-w-0 items-center gap-3 text-sm">
              <span className="truncate text-zinc-500 max-sm:hidden">{session.user.email}</span>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/admin/signin" });
                }}
              >
                <button
                  type="submit"
                  className="h-9 rounded-md border border-zinc-300 px-3 hover:bg-zinc-100"
                >
                  Sign out
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </div>
  );
}