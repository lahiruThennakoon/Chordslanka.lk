import Link from "next/link";
import { NavLinks } from "./nav-links";

function SearchBox({ className }: { className?: string }) {
  return (
    <form method="get" action="/search" role="search" className={className}>
      <label htmlFor="site-search" className="sr-only">
        Search songs, artists or lyrics
      </label>
      <div className="relative">
        <svg
          viewBox="0 0 20 20"
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="9" cy="9" r="5.5" />
          <path d="m13.5 13.5 3.5 3.5" strokeLinecap="round" />
        </svg>
        <input
          id="site-search"
          type="search"
          name="q"
          minLength={2}
          placeholder="Song, artist or a line of the lyrics"
          className="h-10 w-full rounded-lg border border-zinc-300 bg-zinc-50 pl-9 pr-3 text-sm outline-none placeholder:text-zinc-400 focus:border-rose-600 focus:bg-white focus:ring-2 focus:ring-rose-100"
        />
      </div>
    </form>
  );
}

/** The frame every public page sits in: one header, one way to search, one footer. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50 text-zinc-900 print:bg-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to content
      </a>
      <header className="border-b border-zinc-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <span
              aria-hidden
              className="flex h-7 w-7 items-center justify-center rounded-md bg-rose-700 font-mono text-sm font-bold text-white"
            >
              C
            </span>
            Chordslanka
          </Link>
          <SearchBox className="order-3 w-full md:order-none md:w-auto md:flex-1" />
          <Link
            href="/upload"
            className="ml-auto rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-zinc-800 md:ml-0"
          >
            Add a song
          </Link>
        </div>
        <nav aria-label="Browse" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2">
          <NavLinks />
        </nav>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-zinc-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-6 text-sm text-zinc-500">
          <span>chordslanka.lk — Sinhala songs, with the chords.</span>
          <nav aria-label="More" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/request" className="hover:text-zinc-900">
              Request a song
            </Link>
            <Link href="/upload" className="hover:text-zinc-900">
              Add a song
            </Link>
            <Link href="/contributors" className="hover:text-zinc-900">
              Contributors
            </Link>
            <Link href="/admin/signin" className="hover:text-zinc-900">
              Staff sign in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export function PageHeading({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="border-l-4 border-rose-600 pl-4">
        <h1 className="font-lyric text-3xl font-semibold tracking-tight">{title}</h1>
        {lead ? <p className="mt-1.5 max-w-2xl text-zinc-600">{lead}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function SectionHeading({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {href ? (
        <Link href={href} className="text-sm font-medium text-rose-700 hover:underline">
          {linkLabel ?? "See all"}
        </Link>
      ) : null}
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-10 text-center text-sm text-zinc-500">
      {children}
    </p>
  );
}
