import type { Metadata } from "next";
import { PageHeading } from "@/components/site/site-shell";
import { isTurnstileEnabled } from "@/lib/turnstile/verify";
import { UploadForm } from "./_components/upload-form";

export const metadata: Metadata = {
  title: "Add a song",
  description: "Send a chord sheet to Chordslanka as a photo, a PDF or typed text.",
};

export default function UploadPage() {
  const turnstileEnabled = isTurnstileEnabled();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  return (
    <div className="mx-auto max-w-xl">
      <PageHeading
        eyebrow="Take part"
        title="Add a song"
        lead="Share a chord sheet for review. No account needed — your name goes on the song as contributor."
      />
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">
        <UploadForm turnstileEnabled={turnstileEnabled} turnstileSiteKey={siteKey} />
      </div>
    </div>
  );
}
