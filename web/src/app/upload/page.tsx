import Link from "next/link";
import { isTurnstileEnabled } from "@/lib/turnstile/verify";
import { UploadForm } from "./_components/upload-form";

export default function UploadPage() {
  const turnstileEnabled = isTurnstileEnabled();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  return (
    <div className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            Chordslanka
          </Link>
          <Link href="/admin/signin" className="text-sm text-zinc-600 hover:text-zinc-900">
            Admin
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-10">
        <h1 className="text-2xl font-semibold">Upload a song</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Share a chord sheet for review. No account needed — include your name as
          contributor.
        </p>
        <div className="mt-8 rounded-md border border-zinc-200 bg-white p-6 shadow-sm">
          <UploadForm
            turnstileEnabled={turnstileEnabled}
            turnstileSiteKey={siteKey}
          />
        </div>
      </main>
    </div>
  );
}