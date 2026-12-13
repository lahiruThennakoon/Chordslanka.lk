"use client";

import { setDarkTheme, useDarkTheme } from "@/lib/theme";

export function ThemeToggle() {
  const dark = useDarkTheme();
  return (
    <button
      type="button"
      onClick={() => setDarkTheme(!dark)}
      aria-pressed={dark}
      aria-label="Dark theme"
      title={dark ? "Switch to light" : "Switch to dark"}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:text-zinc-900"
    >
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          <>
            <circle cx="10" cy="10" r="3.4" />
            <path d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7 6 6M14 14l1.3 1.3M4.7 15.3 6 14M14 6l1.3-1.3" />
          </>
        ) : (
          <path d="M16.5 11.6A6.8 6.8 0 0 1 8.4 3.5a6.8 6.8 0 1 0 8.1 8.1Z" />
        )}
      </svg>
    </button>
  );
}
