import { afterEach, describe, expect, it, vi } from "vitest";
import { adSlotId, adsClient, adsTxt } from "./ads";

afterEach(() => vi.unstubAllEnvs());

describe("ads settings", () => {
  it("is off without a publisher id, or with a malformed one", () => {
    vi.stubEnv("ADSENSE_CLIENT", "");
    expect(adsClient()).toBeNull();
    expect(adsTxt()).toBeNull();
    vi.stubEnv("ADSENSE_CLIENT", "pub-123\"><script>");
    expect(adsClient()).toBeNull();
  });

  it("gives the publisher id, the ads.txt line and slot ids when set", () => {
    vi.stubEnv("ADSENSE_CLIENT", " ca-pub-1234567890123456 ");
    vi.stubEnv("ADSENSE_SLOT_SONG_TOP", "9876543210");
    vi.stubEnv("ADSENSE_SLOT_LIST", "abc");
    expect(adsClient()).toBe("ca-pub-1234567890123456");
    expect(adsTxt()).toBe("google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
    expect(adSlotId("songTop")).toBe("9876543210");
    expect(adSlotId("list")).toBeNull();
    expect(adSlotId("songEnd")).toBeNull();
  });
});
