import { beforeEach, describe, expect, it } from "vitest";
import { captureArrival, linkCodeFrom, readArrival } from "@/lib/arrival";

describe("tracking link arrival", () => {
  beforeEach(() => window.localStorage.clear());

  it("reads only well-formed link codes", () => {
    expect(linkCodeFrom("?src=ig-dec")).toBe("ig-dec");
    expect(linkCodeFrom("?src=IG")).toBe("ig");
    expect(linkCodeFrom("?src=a")).toBeNull();
    expect(linkCodeFrom("?src=<script>")).toBeNull();
    expect(linkCodeFrom("?q=lusaka")).toBeNull();
  });

  it("counts a link once per browser and remembers it for 30 days", () => {
    const now = Date.parse("2026-12-11T10:00:00Z");
    expect(captureArrival("?src=ig", now)).toBe("ig");
    expect(captureArrival("?src=ig", now + 1000)).toBeNull();
    expect(readArrival(now + 29 * 86_400_000)).toBe("ig");
    expect(readArrival(now + 31 * 86_400_000 + 1000)).toBeNull();
  });

  it("keeps the latest link for sign-up but counts each new link", () => {
    const now = Date.parse("2026-12-11T10:00:00Z");
    captureArrival("?src=ig", now);
    expect(captureArrival("?src=tt-mwila", now + 1000)).toBe("tt-mwila");
    expect(readArrival(now + 2000)).toBe("tt-mwila");
  });
});
