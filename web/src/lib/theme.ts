import { useSyncExternalStore } from "react";

import { THEME_STORAGE_KEY } from "@/lib/theme-boot";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const isDark = () => document.documentElement.classList.contains("dark");

export function setDarkTheme(dark: boolean): void {
  document.documentElement.classList.toggle("dark", dark);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  } catch {
    // The choice then lasts for this page only.
  }
  listeners.forEach((listener) => listener());
}

/** Whether the dark theme is on. False on the server, corrected once live. */
export function useDarkTheme(): boolean {
  return useSyncExternalStore(subscribe, isDark, () => false);
}
