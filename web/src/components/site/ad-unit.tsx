"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * One advert. Its space is reserved before anything loads, so the page under
 * it never moves, and it is left out of print.
 */
export function AdUnit({ client, slot, shape }: { client: string; slot: string; shape: "banner" | "block" }) {
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle ?? []).push({});
    } catch {
      // An ad blocker or a failed script: the space stays empty.
    }
  }, []);

  return (
    <aside aria-label="Advertisement" className="my-6 print:hidden">
      <p className="mb-1 text-center text-[10px] uppercase tracking-[0.14em] text-zinc-400">Advertisement</p>
      {shape === "banner" ? (
        <ins
          className="adsbygoogle mx-auto block h-[100px] w-full max-w-[728px] overflow-hidden sm:h-[90px]"
          data-ad-client={client}
          data-ad-slot={slot}
        />
      ) : (
        <ins
          className="adsbygoogle block min-h-[250px] w-full overflow-hidden"
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      )}
    </aside>
  );
}
