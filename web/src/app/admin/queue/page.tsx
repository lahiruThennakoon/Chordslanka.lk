import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function AdminQueuePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Review queue</h1>
      <p className="text-zinc-600">
        Pending Legacy and Public submissions will appear here (M1 UI). Queue is
        empty for now.
      </p>
      <div className="rounded-md border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
        No pending submissions
      </div>
    </div>
  );
}