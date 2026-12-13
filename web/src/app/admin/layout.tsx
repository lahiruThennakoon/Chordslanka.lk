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
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-semibold tracking-tight">
              Chordslanka admin
            </Link>
            {session?.user && (
              <nav className="flex gap-3 text-sm text-zinc-600">
                <Link href="/admin/queue" className="hover:text-zinc-900">
                  Queue
                </Link>
                <Link href="/admin/songs" className="hover:text-zinc-900">
                  Songs
                </Link>
                <Link href="/admin/inbox" className="hover:text-zinc-900">
                  Inbox
                </Link>
                <Link href="/admin/legacy" className="hover:text-zinc-900">
                  Legacy
                </Link>
              </nav>
            )}
          </div>
          {session?.user ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-zinc-500">{session.user.email}</span>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/admin/signin" });
                }}
              >
                <button
                  type="submit"
                  className="rounded-md border border-zinc-300 px-2 py-1 hover:bg-zinc-100"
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