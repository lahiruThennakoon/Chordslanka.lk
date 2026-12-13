import Link from "next/link";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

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
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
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
          className="h-10 w-full rounded-full border border-zinc-200 bg-zinc-100 pl-10 pr-4 text-sm outline-none placeholder:text-zinc-500 focus:border-rose-600 focus:bg-white focus:ring-4 focus:ring-rose-100"
        />
      </div>
    </form>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5 text-lg font-semibold tracking-tight">
      <span
        aria-hidden
        className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-rose-500 to-accent-strong font-mono text-sm font-bold text-onaccent shadow-sm shadow-rose-900/30"
      >
        C<span className="-mt-2 text-[9px]">♯</span>
      </span>
      <span>
        Chords<span className="text-rose-700">lanka</span>
      </span>
    </Link>
  );
}

const FOOTER_GROUPS = [
  {
    title: "Browse",
    links: [
      { href: "/songs", label: "All songs A–Z" },
      { href: "/artists", label: "Artists" },
      { href: "/top", label: "Most played" },
      { href: "/new", label: "Recently added" },
    ],
  },
  {
    title: "Take part",
    links: [
      { href: "/upload", label: "Add a song" },
      { href: "/request", label: "Request a song" },
      { href: "/contributors", label: "Contributors" },
      { href: "/favorites", label: "Your favourites" },
    ],
  },
];

/** The frame every public page sits in: one header, one way to search, one footer. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-theme flex min-h-full flex-1 flex-col bg-zinc-50 text-zinc-900 print:bg-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to content
      </a>
      <header className="border-b border-zinc-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2.5 px-4 py-3">
          <Logo />
          <nav
            aria-label="Browse"
            className="order-4 -mx-1 flex w-full gap-0.5 overflow-x-auto lg:order-none lg:mx-0 lg:w-auto"
          >
            <NavLinks />
          </nav>
          <SearchBox className="order-3 w-full md:order-none md:w-auto md:min-w-52 md:flex-1" />
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <ThemeToggle />
            <Link
              href="/upload"
              className="flex h-10 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-sm font-semibold text-onaccent hover:bg-accent-strong"
            >
              <span aria-hidden className="text-base leading-none">+</span> Add a song
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-zinc-200 bg-white print:hidden">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-zinc-600">
              Sinhala songs with the chords above the words. Transpose, see the shapes, and
              play along.
            </p>
          </div>
          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                {group.title}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-zinc-700 hover:text-rose-700">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="border-t border-zinc-100">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-zinc-500">
            <span>chordslanka.lk</span>
            <Link href="/admin/signin" className="hover:text-zinc-900">
              Staff sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function PageHeading({
  title,
  eyebrow,
  lead,
  children,
}: {
  title: string;
  /** A short label above the title saying what kind of page this is. */
  eyebrow?: string;
  lead?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-700">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-lyric text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {lead ? <p className="mt-2 max-w-2xl text-zinc-600">{lead}</p> : null}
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
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {href ? (
        <Link href={href} className="group text-sm font-medium text-rose-700 hover:underline">
          {linkLabel ?? "See all"}{" "}
          <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      ) : null}
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-zinc-300 bg-white px-4 py-12 text-center text-sm text-zinc-500">
      {children}
    </p>
  );
}
