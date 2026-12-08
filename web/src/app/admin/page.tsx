import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function AdminHomePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-zinc-600">
        Review pending song submissions on the queue.
      </p>
      <Link
        href="/admin/queue"
        className="inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-800"
      >
        Open review queue
      </Link>
    </div>
  );
}