import { describe, expect, it } from "vitest";
import {
  CLAIM_REF_RE,
  claimSchema,
  makeClaimReference,
  normalizeContact,
  reportSchema,
  toClaim,
} from "@/lib/db/activity";
import {
  applyContact,
  cleanContacts,
  contactsToUpload,
  mergeContacts,
  toContactItem,
} from "@/lib/saved-core";

describe("makeClaimReference", () => {
  it("is TP- plus 5 unambiguous characters", () => {
    for (const bytes of [
      [0, 0, 0, 0, 0],
      [255, 254, 33, 64, 7],
      [31, 32, 63, 64, 95],
    ]) {
      const ref = makeClaimReference(bytes);
      expect(ref).toMatch(/^TP-[A-HJ-NP-Z2-9]{5}$/);
      expect(CLAIM_REF_RE.test(ref)).toBe(true);
    }
    expect(makeClaimReference([0, 1, 2, 3, 4])).toBe("TP-ABCDE");
  });
});

describe("reportSchema", () => {
  it("trims and enforces the table limits", () => {
    expect(reportSchema.parse({ listingId: " a ", reason: " Scam ", details: " x " })).toEqual({
      listingId: "a",
      reason: "Scam",
      details: "x",
    });
    expect(reportSchema.parse({ listingId: "a", reason: "r" }).details).toBe("");
    expect(reportSchema.safeParse({ listingId: "a", reason: "" }).success).toBe(false);
    expect(reportSchema.safeParse({ listingId: "a", reason: "r".repeat(201) }).success).toBe(false);
    expect(
      reportSchema.safeParse({ listingId: "a", reason: "r", details: "d".repeat(2001) }).success,
    ).toBe(false);
  });
});

describe("claimSchema", () => {
  const base = { homeName: "Home", problem: "fake", outcome: "credit", details: "It was a scam" };
  it("accepts a credit without a phone and a refund with one", () => {
    expect(claimSchema.safeParse(base).success).toBe(true);
    expect(claimSchema.safeParse({ ...base, outcome: "refund", phone: "971234567" }).success).toBe(
      true,
    );
  });
  it("rejects a refund with no phone, no home, bad enums and long text", () => {
    expect(claimSchema.safeParse({ ...base, outcome: "refund" }).success).toBe(false);
    expect(claimSchema.safeParse({ ...base, homeName: "" }).success).toBe(false);
    expect(claimSchema.safeParse({ ...base, problem: "other" }).success).toBe(false);
    expect(claimSchema.safeParse({ ...base, details: "d".repeat(4001) }).success).toBe(false);
    expect(claimSchema.safeParse({ ...base, details: "  " }).success).toBe(false);
  });
  it("maps a row to the UI shape", () => {
    const c = toClaim({
      reference: "TP-ABCDE",
      user_id: "u",
      listing_id: null,
      home_name: "H",
      problem: "taken",
      outcome: "credit",
      details: "d",
      phone: "",
      status: "reviewing",
      created_at: "2026-12-07T00:00:00Z",
      updated_at: "2026-12-07T00:00:00Z",
      assigned_to: null,
      closing_note: null,
      closed_by: null,
      closed_at: null,
    });
    expect(c).toMatchObject({ reference: "TP-ABCDE", homeId: null, status: "reviewing" });
    expect(c.createdAt).toBe(Date.parse("2026-12-07T00:00:00Z"));
  });
});

describe("normalizeContact", () => {
  it("lower-cases emails and tidies phone numbers", () => {
    expect(normalizeContact(" Me@Example.COM ")).toBe("me@example.com");
    expect(normalizeContact("+260 97-123 4567")).toBe("+260971234567");
    expect(normalizeContact("(097) 123 4567")).toBe("0971234567");
  });
  it("rejects junk", () => {
    expect(normalizeContact("hi")).toBeNull();
    expect(normalizeContact("not a contact")).toBeNull();
    expect(normalizeContact("12345")).toBeNull();
    expect(normalizeContact("a".repeat(201) + "@x.com")).toBeNull();
  });
});

describe("contacts merge", () => {
  const remote = [
    { homeId: "a", at: 300 },
    { homeId: "b", at: 100 },
  ];
  it("keeps the newest per home, newest first, and drops junk", () => {
    const local = [
      { homeId: "b", at: 200, roomId: "r" },
      { homeId: "c", at: 50 },
      null,
      { homeId: 3 },
    ];
    expect(mergeContacts(remote, local)).toEqual([
      { homeId: "a", at: 300 },
      { homeId: "b", at: 200, roomId: "r" },
      { homeId: "c", at: 50, roomId: undefined },
    ]);
    expect(cleanContacts(local)).toHaveLength(2);
  });
  it("uploads only new or newer guest contacts", () => {
    const local = [
      { homeId: "a", at: 200 },
      { homeId: "b", at: 200 },
      { homeId: "c", at: 10 },
    ];
    expect(contactsToUpload(remote, local).map((c) => c.homeId)).toEqual(["b", "c"]);
  });
  it("applyContact moves a home to the front without duplicates", () => {
    expect(applyContact(remote, "b", "r1", 400).map((c) => c.homeId)).toEqual(["b", "a"]);
  });
  it("maps a row", () => {
    expect(
      toContactItem({ listing_id: "x", room_id: null, created_at: "1970-01-01T00:00:01Z" }),
    ).toEqual({
      homeId: "x",
      roomId: undefined,
      at: 1000,
    });
  });
});
