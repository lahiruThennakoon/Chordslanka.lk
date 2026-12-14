"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { initials } from "@/lib/tint";
import { loadMember, signOutMember, useMember } from "@/lib/member";

const boxClass =
  "flex h-10 shrink-0 items-center rounded-lg border border-zinc-200 bg-white text-sm font-semibold text-zinc-800 hover:border-zinc-300 hover:text-zinc-900";

/** Sign in, or the signed-in member's menu. Also brings their favourites to this browser. */
export function AccountMenu() {
  const member = useMember();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void loadMember();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !menu.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (member.status === "unknown") {
    // Hold the space so the header does not jump when the answer arrives.
    return <span aria-hidden className="h-10 w-[4.75rem] shrink-0" />;
  }

  if (member.status === "guest") {
    const next = pathname.startsWith("/sign") ? "" : `?next=${encodeURIComponent(pathname)}`;
    return (
      <Link href={`/signin${next}`} className={`${boxClass} px-3.5`}>
        Sign in
      </Link>
    );
  }

  return (
    <div ref={menu} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account: ${member.name}`}
        className={`${boxClass} gap-2 pl-1.5 pr-2.5`}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-onaccent">
          {initials(member.name)}
        </span>
        <span className="hidden max-w-28 truncate sm:block">{member.name.split(" ")[0]}</span>
        <span aria-hidden className="text-zinc-400">▾</span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-12 z-30 w-52 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 text-sm shadow-xl shadow-black/20"
        >
          <p className="truncate border-b border-zinc-100 px-3.5 py-2 text-xs text-zinc-500">
            Signed in as <span className="font-semibold text-zinc-800">{member.name}</span>
          </p>
          <Link
            href="/favorites"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-3.5 py-2 font-medium text-zinc-800 hover:bg-zinc-100"
          >
            My favourites
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void signOutMember();
            }}
            className="block w-full px-3.5 py-2 text-left font-medium text-zinc-800 hover:bg-zinc-100"
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
