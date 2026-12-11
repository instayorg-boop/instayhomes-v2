import { describe, expect, it } from "vitest";
import {
  LAUNCH_SMS_MAX,
  smsSegments,
  SUGGESTED_LAUNCH_SMS,
  textableNumber,
} from "@/lib/launch-sms";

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

describe("textableNumber", () => {
  it("accepts local and international Zambian mobiles", () => {
    expect(textableNumber("0977 123 456")).toBe("+260977123456");
    expect(textableNumber("+260 761 234 567")).toBe("+260761234567");
    expect(textableNumber("260951234567")).toBe("+260951234567");
  });

  it("keeps numbers from other countries that have a country code", () => {
    expect(textableNumber("+44 7700 900123")).toBe("+447700900123");
    expect(textableNumber("+27 71 234 5678")).toBe("+27712345678");
  });

  it("rejects Zambian landlines and short numbers", () => {
    expect(textableNumber("0211 123 456")).toBeNull();
    expect(textableNumber("0977 123")).toBeNull();
    expect(textableNumber("+260 97 123 456")).toBeNull();
    expect(textableNumber("+12")).toBeNull();
  });
});
