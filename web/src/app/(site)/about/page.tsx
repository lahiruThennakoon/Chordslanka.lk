import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/site/prose";
import { PageHeading } from "@/components/site/site-shell";

export const metadata: Metadata = {
  title: "About",
  description: "What Chordslanka is, who it is for, and how the song sheets get here.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading eyebrow="About" title="About Chordslanka" lead="Sinhala songs with the chords above the words." />
      <Prose>
        <h2>What this site is</h2>
        <p>
          Chordslanka is a free collection of chord sheets for Sinhala songs, made for people learning and
          playing guitar and keyboard. Every sheet shows the chords over the lyrics. You can move a song to
          your own key, set a capo, see the chord shapes, and let the page scroll while you play.
        </p>
        <h2>Free to use</h2>
        <p>
          Every song sheet is free to read, and no account is needed. An account is only for keeping a list
          of your favourite songs.
        </p>
        <h2>Where the sheets come from</h2>
        <p>
          Sheets are written and sent in by players, and checked by an editor before they are published.
          Anyone can <Link href="/upload">add a song</Link>, <Link href="/request">ask for one</Link>, or
          report a wrong chord from the song&rsquo;s own page. The people who have sent sheets are listed on
          the <Link href="/contributors">contributors</Link> page.
        </p>
        <h2>The songs belong to their makers</h2>
        <p>
          The lyrics and music belong to their writers, composers and publishers. The sheets here are
          players&rsquo; own transcriptions, shared for learning and practice. If a song of yours should be
          corrected or taken down, see <Link href="/rights">copyright and removals</Link>.
        </p>
        <h2>How the site is paid for</h2>
        <p>
          Running the site costs money. To cover that, pages may carry adverts. They sit above or below a
          song sheet, never over it, and are left out when you print.
        </p>
        <h2>Get in touch</h2>
        <p>
          Questions, corrections and ideas are welcome on the <Link href="/contact">contact</Link> page.
        </p>
      </Prose>
    </div>
  );
}
