import { beforeEach, describe, expect, it } from "vitest";
import {
  addReportNote,
  applyMove,
  assignReport,
  canMove,
  countOpen,
  filterReports,
  moveError,
  moveReport,
  notesFor,
  readReportsDb,
  reportById,
  seedReportsDbForTests,
  resetReportsDb,
  reportPhone,
  type AdminReport,
} from "@/lib/admin-reports";
import { auditPeople, auditPeriodDates, relatedEntries, type AuditEntry } from "@/lib/admin-audit";
import { readJson } from "@/lib/store";
import { saveTeam } from "@/lib/admin-team";
import { reportsFixture } from "./fixtures/reports";
import { teamFixture } from "./fixtures/team";

beforeEach(() => {
  window.localStorage.clear();
  // The reports live in an in-memory cache, not in localStorage; the app ships no sample rows.
  seedReportsDbForTests(reportsFixture);
  saveTeam(teamFixture);
});
const switchCurrentAdmin = (id: string) => saveTeam({ ...teamFixture, currentId: id });

const listing = { kind: "listing" as const, status: "open" as const };
const claim = { kind: "claim" as const, status: "open" as const };
const auditOf = (id: string) =>
  readJson<{ area: string; entityId: string; action: string; reason: string | null }[]>(
    "instayhomes-admin-audit-demo",
    [],
  ).filter((e) => e.entityId === id);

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
    expect(moveError(listing, "resolved", { outcome: "landlord-warned", note: "  " })).toMatch(
      /note/,
    );
    expect(
      moveError(listing, "resolved", { outcome: "landlord-warned", note: "Called him" }),
    ).toBeNull();
  });
  it("refunds and credit are only for Money-back claims", () => {
    expect(moveError(listing, "resolved", { outcome: "refund-given", note: "x" })).toMatch(
      /only for Money-back/,
    );
    expect(moveError(claim, "resolved", { outcome: "refund-given", note: "x" })).toBeNull();
  });
  it("dismissing and reopening need a note; same status is refused", () => {
    expect(moveError(listing, "dismissed", {})).toMatch(/why/);
    expect(moveError({ kind: "listing", status: "resolved" }, "open", {})).toMatch(/reopened/);
    expect(
      moveError({ kind: "listing", status: "resolved" }, "open", { note: "Came back" }),
    ).toBeNull();
    expect(moveError(listing, "open")).toMatch(/already/);
    expect(
      moveError({ kind: "listing", status: "dismissed" }, "resolved", {
        outcome: "no-action",
        note: "x",
      }),
    ).toMatch(/Reopen it first/);
  });
  it("applyMove records the closing details, and reopening clears them", () => {
    const r = reportById(readReportsDb(), "rep-5")! as AdminReport;
    const closed = applyMove(
      r,
      "resolved",
      { outcome: "landlord-warned", note: "Told him to fix the price" },
      "Bupe S.",
      "2026-11-29T09:00:00Z",
    );
    expect(closed).toMatchObject({
      status: "resolved",
      outcome: "landlord-warned",
      closingNote: "Told him to fix the price",
      closedBy: "Bupe S.",
    });
    const again = applyMove(
      closed,
      "open",
      { note: "Still wrong" },
      "Bupe S.",
      "2026-11-30T09:00:00Z",
    );
    expect(again).toMatchObject({
      status: "open",
      outcome: null,
      closingNote: null,
      closedBy: null,
      closedAt: null,
    });
  });
});

describe("with no reports", () => {
  it("starts empty and the helpers cope", () => {
    resetReportsDb();
    expect(readReportsDb()).toEqual({ reports: [], notes: [] });
    expect(countOpen(readReportsDb())).toBe(0);
    expect(filterReports(readReportsDb().reports)).toEqual([]);
    expect(reportById(readReportsDb(), "rep-1")).toBeNull();
  });
});

describe("report actions", () => {
  it("the fixture includes a student's report", () => {
    const r = reportById(readReportsDb(), "rep-1")!;
    expect(r).toMatchObject({
      userId: "u-3",
      homeName: "Kabulonga shared house",
      details: "Room in the photos was already taken",
      kind: "listing",
    });
    expect(r.createdAt.startsWith("2026-11-12")).toBe(true);
    expect(countOpen(readReportsDb())).toBe(5);
  });
  it("investigating takes it on if nobody has it, then resolve, each logged", () => {
    switchCurrentAdmin("t-bupe");
    expect(moveReport("rep-5", "investigating").ok).toBe(true);
    expect(reportById(readReportsDb(), "rep-5")).toMatchObject({
      status: "investigating",
      assignedTo: "t-bupe",
    });
    expect(moveReport("rep-5", "resolved", { outcome: "no-action" }).ok).toBe(false);
    expect(
      moveReport("rep-5", "resolved", { outcome: "landlord-warned", note: "Price fixed" }).ok,
    ).toBe(true);
    expect(reportById(readReportsDb(), "rep-5")).toMatchObject({
      status: "resolved",
      closedBy: "Bupe S.",
    });
    const log = auditOf("rep-5");
    expect(log.map((e) => e.action)).toEqual(["resolve", "investigate"]);
    expect(log.every((e) => e.area === "reports")).toBe(true);
    expect(log[0]!.reason).toBe("Price fixed");
  });
  it("a refund decision on a claim only records it", () => {
    expect(
      moveReport("rep-2", "resolved", { outcome: "refund-given", note: "Rooms were taken" }).ok,
    ).toBe(true);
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

describe("reports list helpers", () => {
  it("puts open and investigating first, newest first within each", () => {
    const ids = filterReports(readReportsDb().reports).map((r) => r.id);
    expect(ids.slice(0, 5)).toEqual(["rep-5", "rep-8", "rep-2", "rep-6", "rep-1"]);
    expect(
      filterReports(readReportsDb().reports, { sort: "oldest" })
        .map((r) => r.id)
        .slice(0, 2),
    ).toEqual(["rep-1", "rep-6"]);
  });
  it("filters by status, kind, who's on it and search (including the student's name)", () => {
    const all = readReportsDb().reports;
    expect(filterReports(all, { status: "open" }).every((r) => r.status === "open")).toBe(true);
    expect(
      filterReports(all, { kind: "claim" })
        .map((r) => r.id)
        .sort(),
    ).toEqual(["rep-2", "rep-4", "rep-8"]);
    expect(
      filterReports(all, { assigned: "me", meId: "t-bupe" }).every(
        (r) => r.assignedTo === "t-bupe",
      ),
    ).toBe(true);
    expect(filterReports(all, { assigned: "nobody" }).every((r) => r.assignedTo === null)).toBe(
      true,
    );
    expect(filterReports(all, { q: "tp-9mw" }).map((r) => r.id)).toEqual(["rep-8"]);
    expect(
      filterReports(all, { q: "mutale", nameOf: (id) => (id === "u-3" ? "Mutale Zulu" : "") }).map(
        (r) => r.id,
      ),
    ).toEqual(["rep-1"]);
  });
  it("reaches the claim's phone first, then the user's", () => {
    expect(reportPhone({ phone: "+260 1" }, "+260 2")).toBe("+260 1");
    expect(reportPhone({ phone: null }, "+260 2")).toBe("+260 2");
    expect(reportPhone({ phone: null }, undefined)).toBeNull();
  });
});

describe("activity log helpers", () => {
  it("turns a period into UTC dates", () => {
    expect(auditPeriodDates("any", "2026-11-29")).toEqual({ from: "", to: "" });
    expect(auditPeriodDates("today", "2026-11-29")).toEqual({
      from: "2026-11-29",
      to: "2026-11-29",
    });
    expect(auditPeriodDates("7", "2026-11-29")).toEqual({ from: "2026-11-23", to: "2026-11-29" });
    expect(auditPeriodDates("30", "2026-03-01")).toEqual({ from: "2026-01-31", to: "2026-03-01" });
    expect(auditPeriodDates("custom", "2026-11-29", { from: "2026-11-01" })).toEqual({
      from: "2026-11-01",
      to: "",
    });
  });
  it("lists people, keeps those who left, and finds the other changes to a record", () => {
    const entries = [
      {
        id: "a",
        area: "reports",
        entityId: "rep-1",
        by: "Bupe S.",
        byId: "t-bupe",
        at: "2026-11-12T10:00:00Z",
      },
      {
        id: "b",
        area: "reports",
        entityId: "rep-1",
        by: "Old Person",
        byId: "t-old",
        at: "2026-11-13T10:00:00Z",
      },
      {
        id: "c",
        area: "users",
        entityId: "rep-1",
        by: "Bupe S.",
        byId: "t-bupe",
        at: "2026-11-14T10:00:00Z",
      },
    ] as AuditEntry[];
    expect(auditPeople(entries, [{ id: "t-bupe", name: "Bupe S." }])).toEqual([
      { id: "t-bupe", name: "Bupe S." },
      { id: "t-old", name: "Old Person" },
    ]);
    expect(relatedEntries(entries, entries[0]!).map((e) => e.id)).toEqual(["b"]);
  });
});
