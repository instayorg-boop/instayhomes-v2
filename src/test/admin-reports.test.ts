import { beforeEach, describe, expect, it } from "vitest";
import {
  addReportNote, applyMove, assignReport, canMove, countOpen, moveError, moveReport, notesFor, readReportsDb, reportById,
  type AdminReport,
} from "@/lib/admin-reports";
import { readJson } from "@/lib/store";
import { switchCurrentAdmin } from "@/lib/admin-team";

beforeEach(() => window.localStorage.clear());

const listing = { kind: "listing" as const, status: "open" as const };
const claim = { kind: "claim" as const, status: "open" as const };
const auditOf = (id: string) =>
  readJson<{ area: string; entityId: string; action: string; reason: string | null }[]>("instayhomes-admin-audit-demo", []).filter((e) => e.entityId === id);

describe("report status rules", () => {
  it("allowed moves", () => {
    expect(canMove("open", "investigating")).toBe(true);
    expect(canMove("open", "resolved")).toBe(true);
    expect(canMove("investigating", "dismissed")).toBe(true);
    expect(canMove("resolved", "open")).toBe(true);
    expect(canMove("resolved", "dismissed")).toBe(false);
    expect(canMove("dismissed", "investigating")).toBe(false);
  });
  it("resolving needs an outcome and a note", () => {
    expect(moveError(listing, "resolved", { note: "Checked" })).toMatch(/what was done/i);
    expect(moveError(listing, "resolved", { outcome: "landlord-warned", note: "  " })).toMatch(/note/);
    expect(moveError(listing, "resolved", { outcome: "landlord-warned", note: "Called him" })).toBeNull();
  });
  it("refunds and credit are only for Money-back claims", () => {
    expect(moveError(listing, "resolved", { outcome: "refund-given", note: "x" })).toMatch(/only for Money-back/);
    expect(moveError(claim, "resolved", { outcome: "refund-given", note: "x" })).toBeNull();
  });
  it("dismissing and reopening need a note; same status is refused", () => {
    expect(moveError(listing, "dismissed", {})).toMatch(/why/);
    expect(moveError({ kind: "listing", status: "resolved" }, "open", {})).toMatch(/reopened/);
    expect(moveError({ kind: "listing", status: "resolved" }, "open", { note: "Came back" })).toBeNull();
    expect(moveError(listing, "open")).toMatch(/already/);
    expect(moveError({ kind: "listing", status: "dismissed" }, "resolved", { outcome: "no-action", note: "x" })).toMatch(/Reopen it first/);
  });
  it("applyMove records the closing details, and reopening clears them", () => {
    const r = reportById(readReportsDb(), "rep-5")! as AdminReport;
    const closed = applyMove(r, "resolved", { outcome: "landlord-warned", note: "Told him to fix the price" }, "Bupe S.", "2026-11-29T09:00:00Z");
    expect(closed).toMatchObject({ status: "resolved", outcome: "landlord-warned", closingNote: "Told him to fix the price", closedBy: "Bupe S." });
    const again = applyMove(closed, "open", { note: "Still wrong" }, "Bupe S.", "2026-11-30T09:00:00Z");
    expect(again).toMatchObject({ status: "open", outcome: null, closingNote: null, closedBy: null, closedAt: null });
  });
});

describe("report actions", () => {
  it("seed includes Mutale Zulu's report", () => {
    const r = reportById(readReportsDb(), "rep-1")!;
    expect(r).toMatchObject({ userId: "u-3", homeName: "Kabulonga shared house", details: "Room in the photos was already taken", kind: "listing" });
    expect(r.createdAt.startsWith("2026-11-12")).toBe(true);
    expect(countOpen(readReportsDb())).toBe(5);
  });
  it("investigating takes it on if nobody has it, then resolve, each logged", () => {
    switchCurrentAdmin("t-bupe");
    expect(moveReport("rep-5", "investigating").ok).toBe(true);
    expect(reportById(readReportsDb(), "rep-5")).toMatchObject({ status: "investigating", assignedTo: "t-bupe" });
    expect(moveReport("rep-5", "resolved", { outcome: "no-action" }).ok).toBe(false);
    expect(moveReport("rep-5", "resolved", { outcome: "landlord-warned", note: "Price fixed" }).ok).toBe(true);
    expect(reportById(readReportsDb(), "rep-5")).toMatchObject({ status: "resolved", closedBy: "Bupe S." });
    const log = auditOf("rep-5");
    expect(log.map((e) => e.action)).toEqual(["resolve", "investigate"]);
    expect(log.every((e) => e.area === "reports")).toBe(true);
    expect(log[0]!.reason).toBe("Price fixed");
  });
  it("a refund decision on a claim only records it", () => {
    expect(moveReport("rep-2", "resolved", { outcome: "refund-given", note: "Rooms were taken" }).ok).toBe(true);
    expect(reportById(readReportsDb(), "rep-2")!.outcome).toBe("refund-given");
    // Users' payments are untouched: the users store was never written.
    expect(window.localStorage.getItem("instayhomes-admin-users-demo")).toBeNull();
  });
  it("assign and notes are logged", () => {
    expect(assignReport("rep-8", "t-mwansa", "Mwansa K.").ok).toBe(true);
    expect(assignReport("rep-8", "t-mwansa", "Mwansa K.").ok).toBe(false);
    expect(addReportNote("rep-8", "   ").ok).toBe(false);
    expect(addReportNote("rep-8", "Asked her for the number she was given").ok).toBe(true);
    expect(notesFor(readReportsDb(), "rep-8")).toHaveLength(1);
    expect(auditOf("rep-8").map((e) => e.action)).toEqual(["note", "assign"]);
  });
});
