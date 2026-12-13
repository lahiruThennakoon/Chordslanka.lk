import type { CSSProperties } from "react";
import { initials, keyTile, nameHue } from "@/lib/tint";

const hueStyle = (hue: number) => ({ "--tint-h": hue }) as CSSProperties;

const KEY_SIZES = {
  md: "h-10 w-10 rounded-lg text-sm",
  lg: "h-14 w-14 rounded-xl text-lg",
};

/** The song's key as a coloured square: the song's face in every list. */
export function KeyBadge({
  keySignature,
  size = "md",
}: {
  keySignature: string | null;
  size?: keyof typeof KEY_SIZES;
}) {
  const tile = keyTile(keySignature);
  const base = `flex shrink-0 items-center justify-center font-mono font-bold ${KEY_SIZES[size]}`;
  if (tile.hue === null) {
    return (
      <span aria-hidden className={`${base} bg-zinc-100 text-zinc-400`}>
        {tile.label}
      </span>
    );
  }
  return (
    <span title={`Key of ${keySignature}`} style={hueStyle(tile.hue)} className={`tint ${base}`}>
      <span className="sr-only">Key of </span>
      {tile.label}
    </span>
  );
}

const AVATAR_SIZES = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-xl",
  xl: "h-24 w-24 text-3xl",
};

/** Small avatars ask Wikimedia for a small file; the stored address is the 330px one. */
function photoAt(url: string, size: keyof typeof AVATAR_SIZES): string {
  return size === "sm" || size === "md" ? url.replace("/330px-", "/120px-") : url;
}

/** The person's photo, or their initials on their own colour when we have none. */
export function Avatar({
  name,
  photoUrl,
  size = "md",
}: {
  name: string;
  photoUrl?: string | null;
  size?: keyof typeof AVATAR_SIZES;
}) {
  if (photoUrl) {
    return (
      // A remote, already-sized thumbnail: nothing for the image optimiser to do.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoAt(photoUrl, size)}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className={`shrink-0 rounded-full bg-zinc-100 object-cover object-top ${AVATAR_SIZES[size]}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={hueStyle(nameHue(name))}
      className={`tint-solid flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide ${AVATAR_SIZES[size]}`}
    >
      {initials(name)}
    </span>
  );
}
