import { useSyncExternalStore } from "react";
import type { CapoMode } from "@/lib/capo";

const STORAGE_KEY = "chordslanka:capo-mode";
/** A fret picked by hand belongs to one song, so only these are remembered. */
const REMEMBERED: readonly CapoMode[] = ["original", "easy", "none"];
const FAMILY_KEY = "chordslanka:capo-shapes";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function parseCapoMode(raw: string | null): CapoMode {
  // "shapes" was once a mode of its own; it is now what Easy does.
  if (raw === "shapes") return "easy";
  return REMEMBERED.includes(raw as CapoMode) ? (raw as CapoMode) : "original";
}

function read(): CapoMode {
  try {
    return parseCapoMode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return "original";
  }
}

/** Remember how this player likes their chords, for every song they open. */
export function saveCapoMode(mode: CapoMode): void {
  if (!REMEMBERED.includes(mode)) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // The choice then lasts for this page only.
  }
  listeners.forEach((listener) => listener());
}

export function parseShapeFamily(raw: string | null): number | null {
  if (raw === null || !/^\d{1,2}$/.test(raw)) return null;
  const family = Number(raw);
  return family >= 0 && family <= 11 ? family : null;
}

function readFamily(): number | null {
  try {
    return parseShapeFamily(window.localStorage.getItem(FAMILY_KEY));
  } catch {
    return null;
  }
}

/** Remember the shapes this player finds easy, and open songs in them from now on. */
export function saveShapeFamily(family: number): void {
  try {
    window.localStorage.setItem(FAMILY_KEY, String(family));
  } catch {
    // Without storage there is nothing to come back to.
    return;
  }
  saveCapoMode("easy");
}

/** The player's own shapes, if they have chosen any. */
export function useSavedShapeFamily(): number | null {
  return useSyncExternalStore(subscribe, readFamily, () => null);
}

/** The remembered mode. "original" on the server, corrected once live. */
export function useSavedCapoMode(): CapoMode {
  return useSyncExternalStore(subscribe, read, () => "original" as const);
}
