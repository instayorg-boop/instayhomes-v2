import { describe, expect, it, vi } from "vitest";
import { planEventProps, planValueUsd, tiktokTrack, ZMW_PER_USD } from "@/lib/tiktok-pixel";

describe("TikTok pixel helpers", () => {
  it("turns kwacha prices into USD, since TikTok takes no ZMW", () => {
    expect(planValueUsd("K199", "ZMW")).toBe(Math.round((199 / ZMW_PER_USD) * 100) / 100);
    expect(planValueUsd("$50", "USD")).toBe(50);
    expect(planValueUsd("", "ZMW")).toBeNull();
    expect(planValueUsd("K199", "EUR")).toBeNull();
  });

  it("describes a plan without any personal data", () => {
    const props = planEventProps({
      id: "self-service",
      name: "Self-service",
      price: "K199",
      currency: "ZMW",
    });
    expect(props).toMatchObject({ currency: "USD", content_type: "product" });
    expect(JSON.stringify(props)).not.toMatch(/@|\+260/);
  });

  it("does nothing before the pixel loads", () => {
    const track = vi.fn();
    (window as unknown as { ttq: unknown }).ttq = { track, page: vi.fn(), load: vi.fn() };
    tiktokTrack("CompleteRegistration");
    expect(track).not.toHaveBeenCalled();
    delete (window as unknown as { ttq?: unknown }).ttq;
  });
});
