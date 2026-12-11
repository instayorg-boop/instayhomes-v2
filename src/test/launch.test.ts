import { describe, expect, it } from "vitest";
import {
  BROWSING_OPEN_AT,
  LAUNCH_AT,
  PAYMENTS_OPEN_AT,
  countdownToLaunch,
  isBrowsingOpen,
  isLaunchGateActive,
  isLaunchOpen,
  isPaymentsOpen,
  normalizeLaunchPhone,
  paymentsCountdownLabel,
} from "@/lib/launch";

describe("launch schedule", () => {
  it("opens paying for access at 11:45 Lusaka time on 11 December 2026", () => {
    expect(LAUNCH_AT).toBe(Date.parse("2026-12-11T09:45:00Z"));
    expect(isLaunchOpen(LAUNCH_AT - 1)).toBe(false);
    expect(isLaunchOpen(LAUNCH_AT)).toBe(true);
    expect(PAYMENTS_OPEN_AT).toBe(LAUNCH_AT);
    expect(isPaymentsOpen(LAUNCH_AT - 1)).toBe(false);
    expect(isPaymentsOpen(LAUNCH_AT)).toBe(true);
    expect(countdownToLaunch(LAUNCH_AT - 1_000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
    });
    expect(countdownToLaunch(LAUNCH_AT + 1_000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
});

describe("opening day: browse first, then pay", () => {
  it("opens browsing at the start of 11 December, before payments", () => {
    expect(BROWSING_OPEN_AT).toBe(Date.parse("2026-12-10T22:00:00Z"));
    expect(BROWSING_OPEN_AT).toBeLessThan(PAYMENTS_OPEN_AT);
    expect(isBrowsingOpen(BROWSING_OPEN_AT - 1)).toBe(false);
    expect(isBrowsingOpen(BROWSING_OPEN_AT)).toBe(true);
  });

  it("only gates pages before browsing opens, never during the payment countdown", () => {
    const morning = Date.parse("2026-12-11T08:00:00Z");
    expect(isLaunchGateActive(false, "instayhomes.com", morning)).toBe(false);
    expect(isPaymentsOpen(morning)).toBe(false);
    expect(isLaunchGateActive(false, "instayhomes.com", BROWSING_OPEN_AT - 1)).toBe(true);
    expect(isLaunchGateActive(false, "preview.vercel.app", BROWSING_OPEN_AT - 1)).toBe(true);
    expect(isLaunchGateActive(true, "instayhomes.com", BROWSING_OPEN_AT - 1)).toBe(false);
    expect(isLaunchGateActive(false, "localhost", BROWSING_OPEN_AT - 1)).toBe(false);
  });

  it("labels the time left until payments open", () => {
    expect(paymentsCountdownLabel(Date.parse("2026-12-11T08:47:15Z"))).toBe("00:57:45");
    expect(paymentsCountdownLabel(PAYMENTS_OPEN_AT - 1_000)).toBe("00:00:01");
    expect(paymentsCountdownLabel(PAYMENTS_OPEN_AT - 26 * 3_600_000)).toBe("26:00:00");
    expect(paymentsCountdownLabel(PAYMENTS_OPEN_AT + 5_000)).toBe("00:00:00");
  });
});

describe("normalizeLaunchPhone", () => {
  it("normalizes an international phone number", () => {
    expect(normalizeLaunchPhone("+260 97-123 4567")).toBe("+260971234567");
  });

  it("requires a valid country code and international prefix", () => {
    expect(normalizeLaunchPhone("097 123 4567")).toBeNull();
    expect(normalizeLaunchPhone("+0123456789")).toBeNull();
    expect(normalizeLaunchPhone("+260 abc 123")).toBeNull();
    expect(normalizeLaunchPhone("+123456")).toBeNull();
  });
});
