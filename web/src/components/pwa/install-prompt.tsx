"use client";

import { useEffect, useSyncExternalStore } from "react";
import { INSTALL_REMINDER_DAYS, installReminderDue, isIosBrowser } from "@/lib/install-reminder";

/** When the visitor last answered the invitation, in milliseconds. */
const ASKED_KEY = "chordslanka:install-asked";

/** Chrome and friends hand the page this event when the site can be installed. */
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Offer = "none" | "install" | "ios";

let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  // Listened for as soon as the script loads: the event can come before React is ready.
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    waiting = event as InstallEvent;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    waiting = null;
    answered();
  });
}

function answered(): void {
  try {
    window.localStorage.setItem(ASKED_KEY, String(Date.now()));
  } catch {
    // Without storage the invitation simply returns on the next visit.
  }
  changed();
}

function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function offer(): Offer {
  if (isInstalled()) return "none";
  let asked: string | null = null;
  try {
    asked = window.localStorage.getItem(ASKED_KEY);
  } catch {
    return "none";
  }
  if (!installReminderDue(asked, Date.now())) return "none";
  if (waiting) return "install";
  return isIosBrowser(navigator.userAgent, navigator.maxTouchPoints) ? "ios" : "none";
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function install(): Promise<void> {
  const event = waiting;
  if (!event) return;
  waiting = null;
  try {
    await event.prompt();
    await event.userChoice;
  } catch {
    // The browser refused to show its dialog; treat it as an answer.
  }
  answered();
}

/** Starts the service worker, which keeps opened songs for when there is no signal. */
function useServiceWorker(): void {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
}

/**
 * Invites the visitor to install the app. Once answered either way it stays
 * away for a week, and it never shows inside the installed app.
 */
export function InstallPrompt() {
  useServiceWorker();
  const state = useSyncExternalStore<Offer>(subscribe, offer, () => "none");
  if (state === "none") return null;

  return (
    <aside
      aria-label="Install the app"
      className="on-ink border-b border-white/10 bg-ink text-onink print:hidden"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm">
        <p className="min-w-0 flex-1 basis-40 sm:basis-64">
          <strong className="font-semibold text-accent">Get the Chordslanka app.</strong>{" "}
          {state === "install" ? (
            <>
              <span className="sm:hidden">Works offline too.</span>
              <span className="max-sm:hidden">
                It opens from your home screen, and songs you have opened still work with no signal.
              </span>
            </>
          ) : (
            <>
              Tap the <span className="font-semibold">Share</span> button, then{" "}
              <span className="font-semibold">Add to Home Screen</span>.
            </>
          )}
        </p>
        <div className="flex shrink-0 gap-2">
          {state === "install" ? (
            <button
              type="button"
              onClick={() => void install()}
              className="h-9 rounded-lg bg-accent px-3.5 font-semibold text-onaccent hover:bg-accent-strong"
            >
              Install
            </button>
          ) : null}
          <button
            type="button"
            onClick={answered}
            title={`We will ask again in ${INSTALL_REMINDER_DAYS} days`}
            className="h-9 rounded-lg border border-white/20 px-3 hover:bg-white/10"
          >
            Not now
          </button>
        </div>
      </div>
    </aside>
  );
}
