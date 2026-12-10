import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Chordslanka</h1>
        <p className="mt-2 text-zinc-600">
          Learn songs with chords and lyrics —{" "}
          <span className="whitespace-nowrap">chordslanka.lk</span>
        </p>
        <p className="mt-6 text-sm text-zinc-500">
          Upload chord sheets for the library or sign in as staff to review
          submissions.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/search"
            className="rounded-md bg-zinc-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-zinc-800"
          >
            Search songs
          </Link>
          <Link
            href="/upload"
            className="rounded-md border border-zinc-300 px-4 py-2.5 text-center text-sm font-medium hover:bg-white"
          >
            Upload a song
          </Link>
          <Link
            href="/admin/signin"
            className="rounded-md border border-zinc-300 px-4 py-2.5 text-center text-sm font-medium hover:bg-white"
          >
            Admin sign in
          </Link>
        </div>
      </main>
    </div>
  );
}