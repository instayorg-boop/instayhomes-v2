// Admin Reports: what students tell us about a home (public.home_reports, kind "listing") and
// Money-back Promise claims (public.claims, kind "claim", reference TP-XXXXX), with the notes in
// public.report_notes. Data lives in Supabase (see src/lib/db/reports.ts: server functions on the
// service-role client, and the mapping that turns a claim's own status workflow into the admin
// status/outcome). This file keeps the exported types, labels and pure helpers, plus a small
// client cache so the pages keep their synchronous API: `useReportsDb()` reads the cache, and
// every action updates it at once, then saves through a server function (in order). The cache is
// loaded from the database on first use. Without Supabase env vars (tests, plain previews) it
// runs on the sample rows below, in memory only.
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { dbConfigured } from "@/lib/db/client";
import {
  addReportNoteFn,
  assignReportFn,
  fetchAdminReports,
  moveReportFn,
  type ReportActionResult,
} from "@/lib/db/reports";
import { makePersist } from "@/lib/admin-persist";
import { logChange } from "@/lib/admin-audit";
import { getCurrentAdmin } from "@/lib/admin-team";
import type { ClaimOutcome, ClaimProblem } from "@/lib/activity";

/* ── Table shapes ── */
export type ReportKind = "listing" | "claim";
export type ListingReportReason =
  "fake" | "taken" | "wrong-details" | "no-reply" | "unsafe" | "other";
export type ReportStatus = "open" | "investigating" | "resolved" | "dismissed";
export type ReportOutcome =
  "listing-hidden" | "landlord-warned" | "refund-given" | "credit-given" | "no-action";

export type AdminReport = {
  id: string;
  kind: ReportKind;
  userId: string; // who reported it (auth user id; "" for a guest)
  userName: string; // from their profile; "" when unknown, "Guest" for a guest
  userPhone: string | null; // from their profile
  homeId: string | null; // listing id; the listing may since have changed or gone
  homeName: string; // as it was when reported
  details: string;
  createdAt: string; // ISO
  // Listing reports only
  reason: ListingReportReason | null;
  // Money-back Promise claims only
  reference: string | null; // TP-XXXXX
  problem: ClaimProblem | null;
  requestedOutcome: ClaimOutcome | null;
  phone: string | null;
  // Handling
  status: ReportStatus;
  assignedTo: string | null; // team member id
  outcome: ReportOutcome | null; // when resolved
  closingNote: string | null; // why it was resolved or dismissed
  closedBy: string | null; // team member name
  closedAt: string | null;
  updatedAt: string;
};

export type ReportNote = {
  id: string;
  reportId: string;
  body: string;
  by: string;
  byId: string;
  at: string;
};
export type ReportsDb = { reports: AdminReport[]; notes: ReportNote[] };

/* ── Labels ── */
export const kindLabel: Record<ReportKind, string> = {
  listing: "Listing report",
  claim: "Money-back claim",
};
export const reasonLabel: Record<ListingReportReason, string> = {
  fake: "Fake or scam",
  taken: "Already taken",
  "wrong-details": "Wrong price or photos",
  "no-reply": "Landlord didn't reply",
  unsafe: "Unsafe",
  other: "Other",
};
export const claimProblemLabel: Record<ClaimProblem, string> = {
  fake: "Fake or scam",
  taken: "Already taken",
  "not-as-advertised": "Not as advertised",
};
export const requestedLabel: Record<ClaimOutcome, string> = {
  refund: "Refund",
  credit: "Credit (more days)",
};
export const statusLabel: Record<ReportStatus, string> = {
  open: "Open",
  investigating: "Investigating",
  resolved: "Resolved",
  dismissed: "Dismissed",
};
export const outcomeLabel: Record<ReportOutcome, string> = {
  "listing-hidden": "Listing hidden",
  "landlord-warned": "Landlord warned",
  "refund-given": "Refund given",
  "credit-given": "Credit given",
  "no-action": "No action needed",
};
/**
 * Refunds and credit only make sense for a Money-back claim, and a claim is resolved only by one
 * of them: the claims table's own statuses (refunded, credited, declined) cannot hold any other
 * outcome. To turn a claim down, dismiss it with a note.
 */
export const outcomesFor = (kind: ReportKind): ReportOutcome[] =>
  kind === "claim"
    ? ["refund-given", "credit-given"]
    : ["listing-hidden", "landlord-warned", "no-action"];

export const problemOf = (r: AdminReport) =>
  r.kind === "claim"
    ? r.problem
      ? claimProblemLabel[r.problem]
      : "Claim"
    : r.reason
      ? reasonLabel[r.reason]
      : "Report";

/* ── Status rules ── */
export const isOpen = (s: ReportStatus) => s === "open" || s === "investigating";
const moves: Record<ReportStatus, ReportStatus[]> = {
  open: ["investigating", "resolved", "dismissed"],
  investigating: ["open", "resolved", "dismissed"],
  resolved: ["open"], // reopen
  dismissed: ["open"],
};
export const canMove = (from: ReportStatus, to: ReportStatus) => moves[from].includes(to);

export type MoveInput = { outcome?: ReportOutcome | null; note?: string };

/** Why this change isn't allowed, or null. Resolving needs an outcome and a note; dismissing and reopening need a note. */
export function moveError(
  r: Pick<AdminReport, "kind" | "status">,
  to: ReportStatus,
  input: MoveInput = {},
): string | null {
  if (r.status === to) return `It's already ${statusLabel[to].toLowerCase()}.`;
  if (!canMove(r.status, to))
    return `A ${statusLabel[r.status].toLowerCase()} report can't go to ${statusLabel[to].toLowerCase()}. Reopen it first.`;
  const note = input.note?.trim() ?? "";
  if (to === "resolved") {
    if (!input.outcome) return "Pick what was done.";
    if (!outcomesFor(r.kind).includes(input.outcome))
      return "That outcome is only for Money-back claims.";
    if (!note) return "Add a note saying what you found and did.";
  }
  if (to === "dismissed" && !note) return "Add a note saying why it's dismissed.";
  if (to === "open" && !isOpen(r.status) && !note) return "Add a note saying why it's reopened.";
  return null;
}

/** Pure: the report after the move. Call moveError first. */
export function applyMove(
  r: AdminReport,
  to: ReportStatus,
  input: MoveInput,
  by: string,
  at: string,
): AdminReport {
  const closing = to === "resolved" || to === "dismissed";
  return {
    ...r,
    status: to,
    outcome: to === "resolved" ? (input.outcome ?? null) : null,
    closingNote: closing ? input.note?.trim() || null : null,
    closedBy: closing ? by : null,
    closedAt: closing ? at : null,
    updatedAt: at,
  };
}

/* ── Sample rows ── */
const base = {
  userName: "",
  userPhone: null,
  reason: null,
  reference: null,
  problem: null,
  requestedOutcome: null,
  phone: null,
  assignedTo: null,
  outcome: null,
  closingNote: null,
  closedBy: null,
  closedAt: null,
};
const seedDb: ReportsDb = {
  reports: [
    {
      ...base,
      id: "rep-1",
      kind: "listing",
      userId: "u-3",
      homeId: "kabulonga-house",
      homeName: "Kabulonga shared house",
      reason: "taken",
      details: "Room in the photos was already taken",
      createdAt: "2026-11-12T08:45:00Z",
      status: "investigating",
      assignedTo: "t-bupe",
      updatedAt: "2026-11-12T10:05:00Z",
    },
    {
      ...base,
      id: "rep-2",
      kind: "claim",
      userId: "u-11",
      homeId: "kabulonga-house",
      homeName: "Kabulonga shared house",
      reference: "TP-7KQ2M",
      problem: "taken",
      requestedOutcome: "refund",
      phone: "+260 976 004 551",
      details: "Landlord said all the rooms went in October. The listing still shows three free.",
      createdAt: "2026-11-21T07:30:00Z",
      status: "open",
      updatedAt: "2026-11-21T07:30:00Z",
    },
    {
      ...base,
      id: "rep-3",
      kind: "listing",
      userId: "u-6",
      homeId: "riverside-rooms",
      homeName: "Riverside student rooms",
      reason: "no-reply",
      details: "Messaged on WhatsApp four times since 13 Nov, no answer.",
      createdAt: "2026-11-15T16:20:00Z",
      status: "resolved",
      assignedTo: "t-bupe",
      outcome: "listing-hidden",
      closingNote:
        "Landlord hasn't answered students or us for a week. Hidden until he confirms the rooms.",
      closedBy: "Bupe S.",
      closedAt: "2026-11-17T14:00:00Z",
      updatedAt: "2026-11-17T14:00:00Z",
    },
    {
      ...base,
      id: "rep-4",
      kind: "claim",
      userId: "u-1",
      homeId: "rhodes-park-flat",
      homeName: "Rhodes Park ladies' flat",
      reference: "TP-3XH8D",
      problem: "not-as-advertised",
      requestedOutcome: "credit",
      phone: "+260 971 234 501",
      details: "The single room is about half the size in the photos and has no desk.",
      createdAt: "2026-11-05T13:10:00Z",
      status: "resolved",
      assignedTo: "t-mwansa",
      outcome: "credit-given",
      closingNote: "Room was smaller than shown. Gave 30 days of credit as she asked.",
      closedBy: "Mwansa K.",
      closedAt: "2026-11-07T10:30:00Z",
      updatedAt: "2026-11-07T10:30:00Z",
    },
    {
      ...base,
      id: "rep-5",
      kind: "listing",
      userId: "u-19",
      homeId: "chalala-annex",
      homeName: "Chalala garden annex",
      reason: "wrong-details",
      details: "Price on the listing is K2,300 but the landlord asked for K2,900.",
      createdAt: "2026-11-28T10:05:00Z",
      status: "open",
      updatedAt: "2026-11-28T10:05:00Z",
    },
    {
      ...base,
      id: "rep-6",
      kind: "listing",
      userId: "u-4",
      homeId: "rhodes-park-flat",
      homeName: "Rhodes Park ladies' flat",
      reason: "unsafe",
      details: "Gate lock is broken and there's no guard at night.",
      createdAt: "2026-11-18T21:40:00Z",
      status: "investigating",
      assignedTo: "t-mwansa",
      updatedAt: "2026-11-19T08:15:00Z",
    },
    {
      ...base,
      id: "rep-7",
      kind: "listing",
      userId: "u-12",
      homeId: "woodlands-bedsitter",
      homeName: "Woodlands bedsitter",
      reason: "fake",
      details: "The photos look like they're from a hotel website.",
      createdAt: "2026-10-22T18:00:00Z",
      status: "dismissed",
      assignedTo: "t-bupe",
      closingNote:
        "Visited with the landlord on 24 Oct. The home and rooms are real and match the photos.",
      closedBy: "Bupe S.",
      closedAt: "2026-10-25T12:00:00Z",
      updatedAt: "2026-10-25T12:00:00Z",
    },
    {
      ...base,
      id: "rep-8",
      kind: "claim",
      userId: "u-13",
      homeId: "rhodes-park-flat",
      homeName: "Rhodes Park ladies' flat",
      reference: "TP-9MW4R",
      problem: "fake",
      requestedOutcome: "refund",
      phone: "+91 98200 41177",
      details:
        "Someone asked me to pay a deposit to a personal number before viewing. I didn't pay.",
      createdAt: "2026-11-26T05:50:00Z",
      status: "open",
      updatedAt: "2026-11-26T05:50:00Z",
    },
  ],
  notes: [
    {
      id: "rnote-1",
      reportId: "rep-1",
      body: "Called Daniel (landlord). He says Aurora has one room left, not three. Asked him to update the rooms today.",
      by: "Bupe S.",
      byId: "t-bupe",
      at: "2026-11-12T11:20:00Z",
    },
    {
      id: "rnote-2",
      reportId: "rep-6",
      body: "Grace says a new lock is ordered. Going to check on Friday.",
      by: "Mwansa K.",
      byId: "t-mwansa",
      at: "2026-11-19T08:20:00Z",
    },
  ],
};

/* ── Client cache ── */
let state: ReportsDb = dbConfigured ? { reports: [], notes: [] } : seedDb;
let loadStarted = false;
const subs = new Set<() => void>();
const publish = (next: ReportsDb) => {
  state = next;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

/** Replaces the given reports, and all notes of those reports, with what the server returned. */
const mergeServer = (b: ReportsDb) => {
  const ids = new Set(b.reports.map((r) => r.id));
  const known = new Set(state.reports.map((r) => r.id));
  publish({
    reports: [
      ...state.reports.map((r) => b.reports.find((x) => x.id === r.id) ?? r),
      ...b.reports.filter((r) => !known.has(r.id)),
    ],
    notes: [...state.notes.filter((n) => !ids.has(n.reportId)), ...b.notes],
  });
};

async function reload() {
  try {
    publish(await fetchAdminReports());
  } catch (e) {
    console.error("Could not load reports", e);
    toast.error("Could not load reports");
  }
}
const persist = makePersist("report", reload);
/** The server refused (or changed) what the screen showed: say why, and show what is stored. */
const applyServer = (res: ReportActionResult) => {
  if (res.ok) return mergeServer(res);
  toast.error(res.error);
  void reload();
};

export const useReportsDb = (): ReportsDb => {
  useEffect(() => {
    if (dbConfigured && !loadStarted) {
      loadStarted = true;
      void reload();
    }
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
};
export const readReportsDb = (): ReportsDb => state;
/** Back to the stored data (the database, or the sample rows without one). */
export const resetReportsDb = () => {
  if (dbConfigured) void reload();
  else publish(seedDb);
};

export const reportById = (db: ReportsDb, id: string) =>
  db.reports.find((r) => r.id === id) ?? null;
export const notesFor = (db: ReportsDb, id: string) =>
  db.notes.filter((n) => n.reportId === id).sort((a, b) => b.at.localeCompare(a.at));
export const countOpen = (db: ReportsDb) => db.reports.filter((r) => isOpen(r.status)).length;

const log = (r: AdminReport, action: string, summary: string, reason: string | null = null) =>
  logChange({ area: "reports", entityId: r.id, entityLabel: r.homeName, action, summary, reason });

export type ReportResult = { ok: true } | { ok: false; error: string };
const putReport = (next: AdminReport) =>
  publish({ ...state, reports: state.reports.map((x) => (x.id === next.id ? next : x)) });

/* ── Actions (each writes to the audit log) ── */
/**
 * Changes the status. Starting an investigation assigns it to you if nobody has it. A refund
 * decision only records it: the refund itself is done on the user's page.
 */
export function moveReport(id: string, to: ReportStatus, input: MoveInput = {}): ReportResult {
  const r = reportById(state, id);
  if (!r) return { ok: false, error: "We couldn't find this report." };
  const error = moveError(r, to, input);
  if (error) return { ok: false, error };
  const me = getCurrentAdmin();
  const at = new Date().toISOString();
  let next = applyMove(r, to, input, me.name, at);
  const wasOpen = isOpen(r.status);
  if (to === "investigating" && !next.assignedTo) next = { ...next, assignedTo: me.id };
  putReport(next);
  persist(
    () =>
      moveReportFn({
        data: { id, to, outcome: input.outcome ?? null, note: input.note?.trim() ?? "" },
      }),
    applyServer,
  );
  const note = input.note?.trim() || null;
  if (to === "investigating")
    log(
      next,
      "investigate",
      `Started investigating${!r.assignedTo ? ` and took it on (${me.name})` : ""}`,
    );
  else if (to === "resolved")
    log(next, "resolve", `Resolved: ${outcomeLabel[input.outcome!].toLowerCase()}`, note);
  else if (to === "dismissed") log(next, "dismiss", "Dismissed the report", note);
  else
    log(
      next,
      wasOpen ? "back-to-open" : "reopen",
      wasOpen ? "Moved back to open" : "Reopened the report",
      note,
    );
  return { ok: true };
}

export function assignReport(
  id: string,
  memberId: string | null,
  memberName: string | null,
): ReportResult {
  const r = reportById(state, id);
  if (!r) return { ok: false, error: "We couldn't find this report." };
  if (r.assignedTo === memberId) return { ok: false, error: "It's already assigned to them." };
  const next = { ...r, assignedTo: memberId, updatedAt: new Date().toISOString() };
  putReport(next);
  persist(() => assignReportFn({ data: { id, memberId } }), applyServer);
  log(
    next,
    memberId ? "assign" : "unassign",
    memberId ? `Assigned to ${memberName ?? memberId}` : "Unassigned",
  );
  return { ok: true };
}

export function addReportNote(id: string, body: string): ReportResult {
  const r = reportById(state, id);
  if (!r) return { ok: false, error: "We couldn't find this report." };
  if (!body.trim()) return { ok: false, error: "Write the note first." };
  const me = getCurrentAdmin();
  const at = new Date().toISOString();
  publish({
    reports: state.reports.map((x) => (x.id === id ? { ...x, updatedAt: at } : x)),
    notes: [
      ...state.notes,
      { id: `rnote-${Date.now()}`, reportId: id, body: body.trim(), by: me.name, byId: me.id, at },
    ],
  });
  persist(() => addReportNoteFn({ data: { id, body: body.trim() } }), applyServer);
  log(r, "note", "Added an internal note");
  return { ok: true };
}

/* ── Helpers for the Reports list ── */
/** Open first, then being looked at, then the closed ones. */
export const statusOrder: ReportStatus[] = ["open", "investigating", "resolved", "dismissed"];

export type ReportSort = "newest" | "oldest";
export type ReportFilter = {
  status?: ReportStatus | "all";
  kind?: ReportKind | "all";
  /** "me" needs `meId`. */
  assigned?: "anyone" | "me" | "nobody";
  meId?: string;
  q?: string;
  sort?: ReportSort;
  /** Who reported it, so search finds reports by the student's name. */
  nameOf?: (userId: string) => string;
};

/** Filters and sorts the list: open and investigating reports first, then newest (or oldest) first. */
export function filterReports(reports: AdminReport[], f: ReportFilter = {}): AdminReport[] {
  const needle = f.q?.trim().toLowerCase() ?? "";
  const dir = f.sort === "oldest" ? 1 : -1;
  return reports
    .filter(
      (r) =>
        (!f.status || f.status === "all" || r.status === f.status) &&
        (!f.kind || f.kind === "all" || r.kind === f.kind) &&
        (!f.assigned ||
          f.assigned === "anyone" ||
          (f.assigned === "nobody" ? !r.assignedTo : r.assignedTo === f.meId)) &&
        (!needle ||
          [
            r.homeName,
            r.details,
            r.reference ?? "",
            problemOf(r),
            r.userName,
            f.nameOf?.(r.userId) ?? "",
          ].some((x) => x.toLowerCase().includes(needle))),
    )
    .sort((a, b) => {
      const open = Number(isOpen(b.status)) - Number(isOpen(a.status));
      return open || dir * a.createdAt.localeCompare(b.createdAt);
    });
}

/** The phone number to reach whoever sent it: the one on the claim, else none (the page looks up the user's). */
export const reportPhone = (r: Pick<AdminReport, "phone">, userPhone: string | null | undefined) =>
  r.phone ?? userPhone ?? null;
