import { useSyncExternalStore } from "react";
import type { CapoMode } from "@/lib/capo";

const STORAGE_KEY = "chordslanka:capo-mode";
/** A fret picked by hand belongs to one song, so only these are remembered. */
const REMEMBERED: readonly CapoMode[] = ["original", "easy", "none"];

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

/** The remembered mode. "original" on the server, corrected once live. */
export function useSavedCapoMode(): CapoMode {
  return useSyncExternalStore(subscribe, read, () => "original" as const);
}
