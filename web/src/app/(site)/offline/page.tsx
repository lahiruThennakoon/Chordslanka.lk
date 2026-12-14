import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/site/site-shell";

export const metadata: Metadata = { title: "No connection", robots: { index: false } };

/** Shown by the service worker when a page is asked for and there is no signal. */
export default function OfflinePage() {
  return (
    <>
      <PageHeading
        eyebrow="Offline"
        title="No connection"
        lead="This page has not been opened on this device before, so there is no copy of it to show."
      />
      <p className="max-w-xl text-sm text-zinc-600">
        Songs you have already opened still work without a signal. Go back to one of those, or
        open{" "}
        <Link href="/favorites" className="font-semibold text-rose-700 underline">
          your favourites
        </Link>{" "}
        and try again when you are back online.
      </p>
    </>
  );
}
