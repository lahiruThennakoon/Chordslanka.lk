import { describe, expect, it } from "vitest";
import { installReminderDue, isIosBrowser } from "./install-reminder";

const DAY = 24 * 60 * 60 * 1000;
const now = 1_800_000_000_000;

describe("installReminderDue", () => {
  it("asks someone who was never asked", () => {
    expect(installReminderDue(null, now)).toBe(true);
    expect(installReminderDue("", now)).toBe(true);
  });

  it("waits seven days after the last answer", () => {
    expect(installReminderDue(String(now - 6 * DAY - 23 * 60 * 60 * 1000), now)).toBe(false);
    expect(installReminderDue(String(now - 7 * DAY), now)).toBe(true);
    expect(installReminderDue(String(now - 30 * DAY), now)).toBe(true);
  });

  it("asks when the stored time is unreadable or in the future", () => {
    expect(installReminderDue("yesterday", now)).toBe(true);
    expect(installReminderDue(String(now + DAY), now)).toBe(true);
  });
});

describe("isIosBrowser", () => {
  it("knows iPhones, and iPads that say they are Macs", () => {
    expect(isIosBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", 5)).toBe(true);
    expect(isIosBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(true);
    expect(isIosBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(false);
    expect(isIosBrowser("Mozilla/5.0 (Linux; Android 14)", 5)).toBe(false);
  });
});
