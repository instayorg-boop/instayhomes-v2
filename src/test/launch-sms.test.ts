import { describe, expect, it } from "vitest";
import { LAUNCH_SMS_MAX, smsSegments, SUGGESTED_LAUNCH_SMS, zambianMobile } from "@/lib/launch-sms";

describe("smsSegments", () => {
  it("fits a plain message of 160 characters in one SMS", () => {
    expect(smsSegments("a".repeat(160))).toMatchObject({ segments: 1, unicode: false });
    expect(smsSegments("a".repeat(161)).segments).toBe(2);
  });

  it("counts extension characters twice", () => {
    expect(smsSegments("€".repeat(80)).segments).toBe(1);
    expect(smsSegments("€".repeat(81)).segments).toBe(2);
  });

  it("falls back to 70-character segments for emoji or curly quotes", () => {
    expect(smsSegments("It’s open").unicode).toBe(true);
    expect(smsSegments("x".repeat(71) + "🙂").segments).toBe(2);
  });

  it("keeps the suggested message to one plain SMS", () => {
    expect(smsSegments(SUGGESTED_LAUNCH_SMS)).toMatchObject({ segments: 1, unicode: false });
    expect(SUGGESTED_LAUNCH_SMS).toContain("instayhomes.com");
    expect(SUGGESTED_LAUNCH_SMS.length).toBeLessThanOrEqual(LAUNCH_SMS_MAX);
  });
});

describe("zambianMobile", () => {
  it("accepts local and international Zambian mobiles", () => {
    expect(zambianMobile("0977 123 456")).toBe("+260977123456");
    expect(zambianMobile("+260 761 234 567")).toBe("+260761234567");
    expect(zambianMobile("260951234567")).toBe("+260951234567");
  });

  it("rejects landlines, short numbers and other countries", () => {
    expect(zambianMobile("0211 123 456")).toBeNull();
    expect(zambianMobile("0977 123")).toBeNull();
    expect(zambianMobile("+44 7700 900123")).toBeNull();
  });
});
