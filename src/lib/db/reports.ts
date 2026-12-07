// Reports in the database: the admin view of public.home_reports (kind "listing") and
// public.claims (kind "claim", reference TP-XXXXX), plus report_notes. The pure row <-> AdminReport
// mapping (and the ONE claim status/outcome translation) lives here; the admin reads and writes
// are createServerFn handlers on the service-role client behind the admin guard. Who closed a
// report, and who wrote a note, comes from the verified request, never from client input.
// The UI-facing wrapper (client cache, labels, list helpers) is src/lib/admin-reports.ts.
//
// Payments are Phase 5: a refund or credit outcome only RECORDS the decision here.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  applyMove,
  moveError,
  type AdminReport,
  type ListingReportReason,
  type ReportKind,
  type ReportNote,
  type ReportOutcome,
  type ReportStatus,
  type ReportsDb,
} from "@/lib/admin-reports";
import type { ClaimOutcome, ClaimProblem, ClaimStatus } from "@/lib/activity";
import { CLAIM_REF_RE } from "@/lib/db/activity";
import {
  adminActor,
  maybe,
  must,
  ok,
  type ClaimRow,
  type AdminDb,
  type HomeReportRow,
  type ReportNoteRow,
} from "@/lib/db/admin-actor.server";

/* ── Pure mapping ── */
const STATUSES: ReportStatus[] = ["open", "investigating", "resolved", "dismissed"];
const OUTCOMES: ReportOutcome[] = [
  "listing-hidden",
  "landlord-warned",
  "refund-given",
  "credit-given",
  "no-action",
];
export const asOutcome = (v: string | null): ReportOutcome | null =>
  OUTCOMES.includes(v as ReportOutcome) ? (v as ReportOutcome) : null;

/** home_reports.status -> the admin status ("reviewing" is the older name for investigating). */
export const listingReportStatus = (raw: string): ReportStatus =>
  raw === "reviewing"
    ? "investigating"
    : STATUSES.includes(raw as ReportStatus)
      ? (raw as ReportStatus)
      : "open";

/**
 * The public form stores the reason as the sentence the student picked ("It's already taken").
 * This maps it (or an enum value) to the admin's reason; anything unknown is "other".
 */
export function reasonFromText(text: string): ListingReportReason {
  const t = text.toLowerCase();
  if (/(fake|scam|asked for money|before a viewing)/.test(t)) return "fake";
  if (/taken/.test(t)) return "taken";
  if (/(photos|details|price|wrong)/.test(t)) return "wrong-details";
  if (/(no[- ]reply|didn.?t reply|not reply)/.test(t)) return "no-reply";
  if (/unsafe/.test(t)) return "unsafe";
  return "other";
}

/**
 * THE claim translation. A claim keeps its own workflow in the database (received, reviewing,
 * refunded, credited, declined); the admin sees the same four statuses as listing reports:
 *   received  = open            reviewing = investigating
 *   refunded  = resolved + "refund-given"      credited = resolved + "credit-given"
 *   declined  = dismissed (no outcome)
 */
export function claimAdminState(status: string): {
  status: ReportStatus;
  outcome: ReportOutcome | null;
} {
  switch (status) {
    case "reviewing":
      return { status: "investigating", outcome: null };
    case "refunded":
      return { status: "resolved", outcome: "refund-given" };
    case "credited":
      return { status: "resolved", outcome: "credit-given" };
    case "declined":
      return { status: "dismissed", outcome: null };
    default:
      return { status: "open", outcome: null };
  }
}
/** The reverse: the claim status for an admin move, or null when a claim cannot hold it. */
export function claimStatusFor(
  to: ReportStatus,
  outcome: ReportOutcome | null,
): ClaimStatus | null {
  if (to === "open") return "received";
  if (to === "investigating") return "reviewing";
  if (to === "dismissed") return "declined";
  if (outcome === "refund-given") return "refunded";
  if (outcome === "credit-given") return "credited";
  return null; // a claim is only resolved by refunding or crediting
}

type Reporter = { name: string; phone: string } | null;
const reporterFields = (userId: string | null, who: Reporter) => ({
  userId: userId ?? "",
  userName: who?.name || (userId ? "" : "Guest"),
  userPhone: who?.phone || null,
});

export function listingReportFromRow(
  r: HomeReportRow,
  homeName: string,
  who: Reporter,
  lastNoteAt: string | null = null,
): AdminReport {
  const status = listingReportStatus(r.status);
  return {
    id: r.id,
    kind: "listing",
    ...reporterFields(r.user_id, who),
    homeId: r.listing_id,
    homeName,
    details: r.details,
    createdAt: r.created_at,
    reason: reasonFromText(r.reason),
    reference: null,
    problem: null,
    requestedOutcome: null,
    phone: null,
    status,
    assignedTo: r.assigned_to,
    outcome: status === "resolved" ? asOutcome(r.outcome) : null,
    closingNote: r.closing_note,
    closedBy: r.closed_by,
    closedAt: r.closed_at,
    // home_reports has no updated_at column: the latest sign of activity stands in for it.
    updatedAt: [r.created_at, r.closed_at, lastNoteAt].reduce<string>(
      (a, b) => (b && b > a ? b : a),
      r.created_at,
    ),
  };
}

export function claimFromRow(r: ClaimRow, homeName: string, who: Reporter): AdminReport {
  const { status, outcome } = claimAdminState(r.status);
  return {
    id: r.reference,
    kind: "claim",
    ...reporterFields(r.user_id, who),
    homeId: r.listing_id,
    homeName: r.home_name || homeName,
    details: r.details,
    createdAt: r.created_at,
    reason: null,
    reference: r.reference,
    problem: r.problem as ClaimProblem,
    requestedOutcome: r.outcome as ClaimOutcome,
    phone: r.phone || null,
    status,
    assignedTo: r.assigned_to,
    outcome,
    closingNote: r.closing_note,
    closedBy: r.closed_by,
    closedAt: r.closed_at,
    updatedAt: r.updated_at,
  };
}

export const noteFromRow = (r: ReportNoteRow): ReportNote => ({
  id: r.id,
  reportId: r.home_report_id ?? r.claim_reference ?? "",
  body: r.body,
  by: r.by_name,
  byId: r.by_id ?? "",
  at: r.created_at,
});

type Closing = {
  closing_note: string | null;
  closed_by: string | null;
  closed_at: string | null;
  assigned_to: string | null;
};
export type MovePatch =
  | { error: string }
  | {
      error: null;
      home: (Closing & { status: string; outcome: string | null }) | null;
      claim: (Closing & { status: string }) | null;
    };

/** The columns a status move writes, for the report's kind; `error` when the table cannot hold it. */
export function movePatch(
  kind: ReportKind,
  next: Pick<
    AdminReport,
    "status" | "outcome" | "closingNote" | "closedBy" | "closedAt" | "assignedTo"
  >,
): MovePatch {
  const closing: Closing = {
    closing_note: next.closingNote,
    closed_by: next.closedBy,
    closed_at: next.closedAt,
    assigned_to: next.assignedTo,
  };
  if (kind === "listing")
    return {
      error: null,
      home: { status: next.status, outcome: next.outcome, ...closing },
      claim: null,
    };
  const status = claimStatusFor(next.status, next.outcome);
  if (!status) return { error: "A Money-back claim is resolved by a refund or credit." };
  return { error: null, home: null, claim: { status, ...closing } };
}

/* ── Input ── */
const idSchema = z.union([z.string().uuid(), z.string().regex(CLAIM_REF_RE)]);
const moveSchema = z.object({
  id: idSchema,
  to: z.enum(["open", "investigating", "resolved", "dismissed"]),
  outcome: z
    .enum(["listing-hidden", "landlord-warned", "refund-given", "credit-given", "no-action"])
    .nullish(),
  note: z.string().trim().max(4000).optional(),
});
const assignSchema = z.object({ id: idSchema, memberId: z.string().uuid().nullable() });
const noteSchema = z.object({ id: idSchema, body: z.string().trim().min(1).max(4000) });

export type ReportActionResult = ({ ok: true } & ReportsDb) | { ok: false; error: string };
const NOT_FOUND = "We couldn't find this report.";
const fail = (error: string): ReportActionResult => ({ ok: false, error });

/* ── Loading ── */
/** All reports and claims with notes, newest first; or just the one with `id`. */
async function loadReports(db: AdminDb, id?: string): Promise<ReportsDb> {
  const claimOnly = id !== undefined && CLAIM_REF_RE.test(id);
  const homeOnly = id !== undefined && !claimOnly;
  const homes = claimOnly
    ? []
    : must(
        await (id
          ? db.from("home_reports").select("*").eq("id", id)
          : db.from("home_reports").select("*").order("created_at", { ascending: false })),
      );
  const claims = homeOnly
    ? []
    : must(
        await (id
          ? db.from("claims").select("*").eq("reference", id)
          : db.from("claims").select("*").order("created_at", { ascending: false })),
      );
  const noteRows = must(
    await (id
      ? db
          .from("report_notes")
          .select("*")
          .eq(claimOnly ? "claim_reference" : "home_report_id", id)
      : db.from("report_notes").select("*")),
  );

  const listingIds = [
    ...new Set([...homes.map((h) => h.listing_id), ...claims.flatMap((c) => c.listing_id ?? [])]),
  ];
  const userIds = [
    ...new Set([...homes.flatMap((h) => h.user_id ?? []), ...claims.map((c) => c.user_id)]),
  ];
  const [listings, profiles] = await Promise.all([
    listingIds.length
      ? db.from("listings").select("id, title").in("id", listingIds)
      : Promise.resolve({ data: [], error: null }),
    userIds.length
      ? db.from("profiles").select("id, name, phone").in("id", userIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const titles = new Map(must(listings).map((l) => [l.id, l.title]));
  const people = new Map(must(profiles).map((p) => [p.id, { name: p.name, phone: p.phone }]));
  const lastNote = new Map<string, string>();
  for (const n of noteRows) {
    const key = n.home_report_id ?? n.claim_reference ?? "";
    if (n.created_at > (lastNote.get(key) ?? "")) lastNote.set(key, n.created_at);
  }

  const reports = [
    ...homes.map((h) =>
      listingReportFromRow(
        h,
        titles.get(h.listing_id) ?? "A removed listing",
        h.user_id ? (people.get(h.user_id) ?? null) : null,
        lastNote.get(h.id) ?? null,
      ),
    ),
    ...claims.map((c) =>
      claimFromRow(
        c,
        (c.listing_id && titles.get(c.listing_id)) || "A removed listing",
        people.get(c.user_id) ?? null,
      ),
    ),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { reports, notes: noteRows.map(noteFromRow) };
}

/* ── Server functions ── */
export const fetchAdminReports = createServerFn({ method: "GET" }).handler(
  async (): Promise<ReportsDb> => {
    const { db } = await adminActor(["reports", "listings", "landlords"]);
    return loadReports(db);
  },
);

/**
 * Changes the status. Resolving needs an outcome and a note, dismissing and reopening a note
 * (same rules as the page, re-checked here). Starting an investigation takes it on if nobody has
 * it. closed_by/closed_at come from the verified admin. A refund or credit only records the
 * decision. "listing-hidden" is applied by the page through the listing status change
 * (setListingStatusFn), so the listing goes through the one code path that re-checks and logs it.
 */
export const moveReportFn = createServerFn({ method: "POST" })
  .inputValidator(moveSchema)
  .handler(async ({ data }): Promise<ReportActionResult> => {
    const { db, name, teamMemberId } = await adminActor("reports");
    const current = (await loadReports(db, data.id)).reports[0];
    if (!current) return fail(NOT_FOUND);
    const input = { outcome: data.outcome ?? null, note: data.note ?? "" };
    const problem = moveError(current, data.to, input);
    if (problem) return fail(problem);
    let next = applyMove(current, data.to, input, name, new Date().toISOString());
    if (data.to === "investigating" && !next.assignedTo && teamMemberId)
      next = { ...next, assignedTo: teamMemberId };
    const patch = movePatch(current.kind, next);
    if (patch.error !== null) return fail(patch.error);
    if (patch.home) ok(await db.from("home_reports").update(patch.home).eq("id", current.id));
    if (patch.claim) ok(await db.from("claims").update(patch.claim).eq("reference", current.id));
    return { ok: true, ...(await loadReports(db, data.id)) };
  });

export const assignReportFn = createServerFn({ method: "POST" })
  .inputValidator(assignSchema)
  .handler(async ({ data }): Promise<ReportActionResult> => {
    const { db } = await adminActor("reports");
    const current = (await loadReports(db, data.id)).reports[0];
    if (!current) return fail(NOT_FOUND);
    if (current.assignedTo === data.memberId) return fail("It's already assigned to them.");
    if (data.memberId) {
      const member = maybe(
        await db.from("team_members").select("id, status").eq("id", data.memberId).maybeSingle(),
      );
      if (!member || member.status !== "active") return fail("That team member can't take it on.");
    }
    if (current.kind === "claim")
      ok(
        await db.from("claims").update({ assigned_to: data.memberId }).eq("reference", current.id),
      );
    else
      ok(await db.from("home_reports").update({ assigned_to: data.memberId }).eq("id", current.id));
    return { ok: true, ...(await loadReports(db, data.id)) };
  });

export const addReportNoteFn = createServerFn({ method: "POST" })
  .inputValidator(noteSchema)
  .handler(async ({ data }): Promise<ReportActionResult> => {
    const { db, name, teamMemberId, userId } = await adminActor("reports");
    const current = (await loadReports(db, data.id)).reports[0];
    if (!current) return fail(NOT_FOUND);
    ok(
      await db.from("report_notes").insert({
        ...(current.kind === "claim"
          ? { claim_reference: current.id }
          : { home_report_id: current.id }),
        body: data.body,
        by_name: name,
        by_id: teamMemberId ?? userId,
      }),
    );
    return { ok: true, ...(await loadReports(db, data.id)) };
  });
