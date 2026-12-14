/** How long to leave someone alone after they have been asked to install the app. */
export const INSTALL_REMINDER_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

/**
 * Whether it is time to ask again. `lastAsked` is the stored time of the last
 * answer, in milliseconds; missing or unreadable means never asked. A time in
 * the future, as after a clock change, does not silence the reminder forever.
 */
export function installReminderDue(lastAsked: string | null, now: number): boolean {
  if (!lastAsked) return true;
  const at = Number(lastAsked);
  if (!Number.isFinite(at) || at > now) return true;
  return now - at >= INSTALL_REMINDER_DAYS * DAY;
}

/** iPhones and iPads cannot be asked by the page; they install from the Share menu. */
export function isIosBrowser(userAgent: string, maxTouchPoints: number): boolean {
  // An iPad reports itself as a Mac, but only an iPad has a touch screen.
  return /iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1);
}
