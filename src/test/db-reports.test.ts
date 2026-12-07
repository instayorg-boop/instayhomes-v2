import { describe, expect, it } from "vitest";
import {
  claimAdminState,
  claimFromRow,
  claimStatusFor,
  listingReportFromRow,
  listingReportStatus,
  movePatch,
  reasonFromText,
} from "@/lib/db/reports";
import { outcomesFor, type ReportOutcome, type ReportStatus } from "@/lib/admin-reports";
import { landlordFromRow, noteFromRow, verificationPatch } from "@/lib/db/landlords";
import type { Tables } from "@/lib/db/types";

const homeRow = (p: Partial<Tables<"home_reports">> = {}): Tables<"home_reports"> => ({
  id: "6f1c1f0e-0000-4000-8000-000000000001",
  listing_id: "kabulonga-house",
  user_id: "u1",
  reason: "It's already taken",
  details: "Gone",
  status: "open",
  created_at: "2026-11-12T08:45:00Z",
  assigned_to: null,
  outcome: null,
  closing_note: null,
  closed_by: null,
  closed_at: null,
  ...p,
});
const claimRow = (p: Partial<Tables<"claims">> = {}): Tables<"claims"> => ({
  reference: "TP-7KQ2M",
  user_id: "u2",
  listing_id: "kabulonga-house",
  home_name: "",
  problem: "taken",
  outcome: "refund",
  details: "x",
  phone: "+260 1",
  status: "received",
  created_at: "2026-11-21T07:30:00Z",
  updated_at: "2026-11-22T07:30:00Z",
  assigned_to: null,
  closing_note: null,
  closed_by: null,
  closed_at: null,
  ...p,
});

describe("claim status <-> admin status mapping", () => {
  it("translates every claim status", () => {
    expect(claimAdminState("received")).toEqual({ status: "open", outcome: null });
    expect(claimAdminState("reviewing")).toEqual({ status: "investigating", outcome: null });
    expect(claimAdminState("refunded")).toEqual({ status: "resolved", outcome: "refund-given" });
    expect(claimAdminState("credited")).toEqual({ status: "resolved", outcome: "credit-given" });
    expect(claimAdminState("declined")).toEqual({ status: "dismissed", outcome: null });
  });
  it("round-trips through claimStatusFor", () => {
    for (const s of ["received", "reviewing", "refunded", "credited", "declined"]) {
      const a = claimAdminState(s);
      expect(claimStatusFor(a.status, a.outcome)).toBe(s);
    }
  });
  it("a claim cannot be resolved with an outcome it cannot store", () => {
    for (const o of ["listing-hidden", "landlord-warned", "no-action", null] as const)
      expect(claimStatusFor("resolved", o as ReportOutcome | null)).toBeNull();
    expect(outcomesFor("claim")).toEqual(["refund-given", "credit-given"]);
    expect(movePatch("claim", { ...closed("no-action") })).toHaveProperty("error");
  });
  it("only offers outcomes a claim can store", () => {
    const stored = new Set(outcomesFor("claim").map((o) => claimStatusFor("resolved", o)));
    expect(stored.has(null)).toBe(false);
  });
});

const closed = (outcome: ReportOutcome | null, status: ReportStatus = "resolved") => ({
  status,
  outcome,
  closingNote: "n",
  closedBy: "Bupe S.",
  closedAt: "2026-11-30T00:00:00Z",
  assignedTo: null,
});

describe("move patches", () => {
  it("writes the outcome for listing reports, and the translated status for claims", () => {
    expect(movePatch("listing", closed("listing-hidden"))).toMatchObject({
      error: null,
      home: { status: "resolved", outcome: "listing-hidden", closed_by: "Bupe S." },
      claim: null,
    });
    expect(movePatch("claim", closed("credit-given"))).toMatchObject({
      error: null,
      home: null,
      claim: { status: "credited", closed_by: "Bupe S." },
    });
    expect(movePatch("claim", closed(null, "dismissed"))).toMatchObject({
      claim: { status: "declined" },
    });
  });
});

describe("report rows", () => {
  it("maps a listing report with the reporter and the legacy 'reviewing' status", () => {
    const r = listingReportFromRow(
      homeRow({ status: "reviewing", assigned_to: "t1" }),
      "Kabulonga shared house",
      { name: "Mutale Zulu", phone: "+260 9" },
      "2026-11-13T00:00:00Z",
    );
    expect(r).toMatchObject({
      kind: "listing",
      status: "investigating",
      reason: "taken",
      userName: "Mutale Zulu",
      userPhone: "+260 9",
      assignedTo: "t1",
      homeName: "Kabulonga shared house",
      updatedAt: "2026-11-13T00:00:00Z",
    });
  });
  it("a guest report has no user id and is named Guest", () => {
    const r = listingReportFromRow(homeRow({ user_id: null }), "H", null);
    expect(r).toMatchObject({ userId: "", userName: "Guest", userPhone: null });
  });
  it("only keeps an outcome on resolved listing reports", () => {
    expect(listingReportFromRow(homeRow({ outcome: "no-action" }), "H", null).outcome).toBeNull();
    expect(
      listingReportFromRow(homeRow({ status: "resolved", outcome: "no-action" }), "H", null)
        .outcome,
    ).toBe("no-action");
    expect(listingReportStatus("weird")).toBe("open");
  });
  it("maps a claim using its reference as the id", () => {
    const r = claimFromRow(claimRow({ status: "credited", closed_by: "Mwansa K." }), "Title", {
      name: "Ann",
      phone: "",
    });
    expect(r).toMatchObject({
      id: "TP-7KQ2M",
      kind: "claim",
      reference: "TP-7KQ2M",
      status: "resolved",
      outcome: "credit-given",
      requestedOutcome: "refund",
      problem: "taken",
      homeName: "Title",
      userName: "Ann",
      closedBy: "Mwansa K.",
      updatedAt: "2026-11-22T07:30:00Z",
    });
  });
  it("turns the form's reason sentences into admin reasons", () => {
    expect(reasonFromText("It's fake or a scam")).toBe("fake");
    expect(reasonFromText("The landlord asked for money before a viewing")).toBe("fake");
    expect(reasonFromText("It's already taken")).toBe("taken");
    expect(reasonFromText("Photos or details aren't true")).toBe("wrong-details");
    expect(reasonFromText("The price is different")).toBe("wrong-details");
    expect(reasonFromText("Something else")).toBe("other");
    expect(reasonFromText("no-reply")).toBe("no-reply");
  });
});

describe("landlord rows", () => {
  const row: Tables<"landlords"> = {
    id: "ll-1",
    first_name: "Daniel Mwale",
    photo: "",
    years: 3,
    whatsapp: "+260 1",
    phone: "+260 2",
    created_at: "2026-08-12T09:00:00Z",
    updated_at: "2026-08-20T10:00:00Z",
    email: "d@mail.com",
    verification: "verified",
    check_id: true,
    check_ownership: true,
    check_visited: false,
    verified_at: "2026-08-20T10:00:00Z",
    verified_by: "Mwansa K.",
    active: false,
    deactivated_at: "2026-11-02T08:30:00Z",
    deactivated_reason: "Sold",
  };
  it("maps first_name to name and the checks", () => {
    expect(landlordFromRow(row)).toMatchObject({
      name: "Daniel Mwale",
      checks: { id: true, ownership: true, visited: false },
      verification: "verified",
      active: false,
      deactivatedReason: "Sold",
    });
    expect(landlordFromRow({ ...row, verification: "nope" }).verification).toBe("unverified");
  });
  it("maps a note", () => {
    expect(
      noteFromRow({
        id: "n",
        landlord_id: "ll-1",
        body: "b",
        by_name: "Chola N.",
        by_id: null,
        created_at: "2026-10-15T11:00:00Z",
      }),
    ).toEqual({
      id: "n",
      landlordId: "ll-1",
      body: "b",
      by: "Chola N.",
      at: "2026-10-15T11:00:00Z",
    });
  });
  it("sets verified_at/by from the verifier only when they become verified", () => {
    const checks = { id: true, ownership: true, visited: false };
    const was = { verification: "pending" as const, verifiedAt: null, verifiedBy: null };
    expect(verificationPatch(was, "verified", checks, "Bupe S.", "NOW")).toMatchObject({
      verification: "verified",
      verified_at: "NOW",
      verified_by: "Bupe S.",
      check_ownership: true,
    });
    const already = { verification: "verified" as const, verifiedAt: "OLD", verifiedBy: "Chola" };
    expect(verificationPatch(already, "verified", checks, "Bupe S.", "NOW")).toMatchObject({
      verified_at: "OLD",
      verified_by: "Chola",
    });
    expect(verificationPatch(already, "pending", checks, "Bupe S.", "NOW")).toMatchObject({
      verified_at: null,
      verified_by: null,
    });
  });
});
