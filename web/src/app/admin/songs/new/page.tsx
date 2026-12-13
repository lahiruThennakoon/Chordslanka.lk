import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { NewSongForm } from "./_components/new-song-form";

export const instant = false;

export default async function AdminNewSongPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/admin/signin");
  }

  return <NewSongForm />;
}
