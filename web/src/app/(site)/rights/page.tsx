import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/site/prose";
import { PageHeading } from "@/components/site/site-shell";

export const metadata: Metadata = {
  title: "Copyright and removals",
  description: "Who owns the songs on Chordslanka, and how to ask for a song to be corrected or removed.",
  alternates: { canonical: "/rights" },
};

export default function RightsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        eyebrow="About"
        title="Copyright and removals"
        lead="Who owns the songs, and how to have one corrected or taken down."
      />
      <Prose>
        <h2>Who owns what</h2>
        <p>
          The lyrics and music of every song belong to their writers, composers and publishers. Chordslanka
          does not claim to own them. The chord sheets are transcriptions made by players and shared here
          for learning and practice. The site carries no recordings.
        </p>
        <h2>If you hold the rights to a song</h2>
        <p>
          If you are the writer, composer or publisher of a song, or act for them, and want a sheet removed
          or corrected, write to us through the <Link href="/contact?topic=rights">contact form</Link>.
          Please include:
        </p>
        <ul>
          <li>the title of the song and the address of its page on this site;</li>
          <li>your name, and your connection to the song;</li>
          <li>what you want done: removal, or a correction to the words, chords or credit;</li>
          <li>an email address where we can reach you.</li>
        </ul>
        <p>
          An editor reads every request. A sheet that should not be here is taken down, and we reply to the
          address you gave.
        </p>
        <h2>If you sent a sheet and want it changed</h2>
        <p>
          Use the same form, or the &ldquo;Spotted a wrong chord or word?&rdquo; link under the song.
        </p>
        <h2>Artist photos</h2>
        <p>
          Photos of artists are either freely licensed, with the author and licence shown beside them, or
          were supplied to the site. To have a photo removed or its credit corrected, use the{" "}
          <Link href="/contact?topic=rights">contact form</Link>.
        </p>
      </Prose>
    </div>
  );
}
