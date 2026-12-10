import { describe, expect, it } from "vitest";
import {
  LAUNCH_AT,
  countdownToLaunch,
  isLaunchGateActive,
  isLaunchOpen,
  normalizeLaunchPhone,
} from "@/lib/launch";

describe("launch schedule", () => {
  it("opens at 5 pm Lusaka time on 11 December 2026", () => {
    expect(LAUNCH_AT).toBe(Date.parse("2026-12-11T15:00:00Z"));
    expect(isLaunchOpen(LAUNCH_AT - 1)).toBe(false);
    expect(isLaunchOpen(LAUNCH_AT)).toBe(true);
    expect(isLaunchGateActive(true, "localhost", LAUNCH_AT - 1)).toBe(false);
    expect(isLaunchGateActive(false, "localhost", LAUNCH_AT - 1)).toBe(false);
    expect(isLaunchGateActive(false, "instayhomes.com", LAUNCH_AT - 1)).toBe(true);
    expect(isLaunchGateActive(false, "preview.vercel.app", LAUNCH_AT - 1)).toBe(true);
    expect(isLaunchGateActive(false, "instayhomes.com", LAUNCH_AT)).toBe(false);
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
