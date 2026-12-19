import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/site/prose";
import { PageHeading } from "@/components/site/site-shell";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Chordslanka knows about you, what it keeps, and what adverts on the site do.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        eyebrow="About"
        title="Privacy"
        lead="What the site knows about you, what it keeps, and what adverts do."
      />
      <Prose>
        <h2>Reading songs</h2>
        <p>
          You can read every song without an account. The site counts how often each song is opened, as a
          number per song per day; the count is not tied to you.
        </p>
        <h2>If you make an account</h2>
        <p>An account keeps your favourite songs. For it the site stores:</p>
        <ul>
          <li>your name and email address;</li>
          <li>your password in a scrambled form that cannot be read back, or, if you sign in with Google,
            the identifier Google gives the site for your account;</li>
          <li>your list of favourite songs.</li>
        </ul>
        <p>
          Your email address is used to sign you in, to confirm the address, and to send a password reset
          link when you ask for one. It is not shown to other visitors and is not sold or given to
          advertisers.
        </p>
        <h2>What you send us</h2>
        <p>
          When you add a song, request one, report a mistake or use the contact form, the site keeps what
          you wrote, with the name and email address if you gave them. The name you give when adding a song
          is shown on the song and on the contributors page.
        </p>
        <h2>Cookies and storage in your browser</h2>
        <ul>
          <li>A cookie keeps you signed in. It is set only when you sign in and removed when you sign out.</li>
          <li>
            Your browser remembers your choices on this device: light or dark theme, capo and chord shape
            settings, and favourites saved before you had an account.
          </li>
        </ul>
        <h2>Visit statistics</h2>
        <p>
          The site uses Vercel Web Analytics to count visits by page, country and type of device. It does
          not set cookies and does not follow you to other sites.
        </p>
        <h2>Protection against misuse</h2>
        <p>
          To limit spam and repeated sign-in attempts, the site keeps short-lived counters keyed to a
          scrambled form of the network address a request came from.
        </p>
        <h2>Adverts</h2>
        <p>
          When adverts are shown on this site, they come from Google AdSense. Google and its partners use
          cookies to show adverts based on your earlier visits to this and other websites. You can turn off
          personalised adverts in{" "}
          <a href="https://adssettings.google.com" rel="noopener noreferrer" target="_blank">
            Google&rsquo;s ad settings
          </a>
          , and read how Google uses information from sites that use its services at{" "}
          <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" target="_blank">
            policies.google.com/technologies/partner-sites
          </a>
          . Visitors in the United Kingdom, the European Economic Area and Switzerland are asked for their
          choice before personalised adverts are shown.
        </p>
        <h2>Who helps run the site</h2>
        <p>
          The site is hosted by Vercel, its database is kept with Neon, and emails are sent through Resend.
          They handle the information above only to provide those services.
        </p>
        <h2>Your choices</h2>
        <p>
          To see, correct or delete what the site holds about you, including your whole account, write to us
          through the <Link href="/contact?topic=privacy">contact form</Link> from the email address on the
          account.
        </p>
        <h2>Changes</h2>
        <p>This page is updated when what the site does changes. Last updated 19 December 2026.</p>
      </Prose>
    </div>
  );
}
