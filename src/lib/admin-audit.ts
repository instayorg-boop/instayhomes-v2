// DEMO activity log (the audit_log table): every change anyone on the team makes, in every
// section, with who did it and why. Kept in this browser. Every admin action must call
// `logChange`; the Activity log page and each record's own history read from here.
import { readJson, useJson, writeJson } from "@/lib/store";
import { getCurrentAdmin } from "@/lib/admin-team";

export type AuditArea =
  | "users"
  | "finance"
  | "listings"
  | "landlords"
  | "universities"
  | "promos"
  | "partners"
  | "traffic"
  | "reports"
  | "blog"
  | "team";

export type AuditEntry = {
  id: string;
  area: AuditArea;
  entityId: string; // e.g. user id, listing id, expense id
  entityLabel: string; // e.g. the person's name or listing title, as it was at the time
  action: string; // short machine-ish verb, e.g. "give-access", "create", "update", "delete"
  summary: string; // plain sentence shown to people
  reason: string | null;
  by: string; // team member name at the time
  byId: string;
  at: string; // ISO
};

const seed: AuditEntry[] = [
  {
    id: "log-seed-1",
    area: "users",
    entityId: "u-11",
    entityLabel: "Mercy Njobvu",
    action: "give-access",
    summary:
      "Gave Self-service access from 20 Nov 2026, paid K199 by MTN MoMo (ref MP241120.1543.C88213)",
    reason: null,
    by: "Bupe S.",
    byId: "t-bupe",
    at: "2026-11-20T09:01:00Z",
  },
  {
    id: "log-seed-2",
    area: "users",
    entityId: "u-14",
    entityLabel: "Peter Kunda",
    action: "refund",
    summary: "Refunded K199",
    reason: "Paid twice by mistake",
    by: "Mwansa K.",
    byId: "t-mwansa",
    at: "2026-11-07T08:20:00Z",
  },
  {
    id: "log-seed-3",
    area: "team",
    entityId: "t-lubasi",
    entityLabel: "Lubasi M.",
    action: "invite",
    summary: "Invited Lubasi M. as Manager",
    reason: null,
    by: "Mwansa K.",
    byId: "t-mwansa",
    at: "2026-11-25T08:00:00Z",
  },
  {
    id: "log-seed-4",
    area: "team",
    entityId: "t-bupe",
    entityLabel: "Bupe S.",
    action: "invite",
    summary: "Invited Bupe S. (bupe@instayhomes.com) as Support",
    reason: null,
    by: "Mwansa K.",
    byId: "t-mwansa",
    at: "2026-09-10T08:00:00Z",
  },
  {
    id: "log-seed-5",
    area: "team",
    entityId: "t-chola",
    entityLabel: "Chola N.",
    action: "invite",
    summary: "Invited Chola N. (chola@instayhomes.com) as Listings editor",
    reason: null,
    by: "Mwansa K.",
    byId: "t-mwansa",
    at: "2026-10-02T08:00:00Z",
  },
  {
    id: "log-seed-6",
    area: "reports",
    entityId: "rep-7",
    entityLabel: "Woodlands bedsitter",
    action: "dismiss",
    summary: "Dismissed the report",
    reason:
      "Visited with the landlord on 24 Oct. The home and rooms are real and match the photos.",
    by: "Bupe S.",
    byId: "t-bupe",
    at: "2026-10-25T12:00:00Z",
  },
  {
    id: "log-seed-7",
    area: "reports",
    entityId: "rep-4",
    entityLabel: "Rhodes Park ladies' flat",
    action: "resolve",
    summary: "Resolved: credit given",
    reason: "Room was smaller than shown. Gave 30 days of credit as she asked.",
    by: "Mwansa K.",
    byId: "t-mwansa",
    at: "2026-11-07T10:30:00Z",
  },
  {
    id: "log-seed-8",
    area: "reports",
    entityId: "rep-1",
    entityLabel: "Kabulonga shared house",
    action: "assign",
    summary: "Assigned to Bupe S.",
    reason: null,
    by: "Mwansa K.",
    byId: "t-mwansa",
    at: "2026-11-12T09:30:00Z",
  },
  {
    id: "log-seed-9",
    area: "reports",
    entityId: "rep-1",
    entityLabel: "Kabulonga shared house",
    action: "investigate",
    summary: "Started investigating",
    reason: null,
    by: "Bupe S.",
    byId: "t-bupe",
    at: "2026-11-12T10:05:00Z",
  },
  {
    id: "log-seed-10",
    area: "reports",
    entityId: "rep-3",
    entityLabel: "Riverside student rooms",
    action: "resolve",
    summary: "Resolved: listing hidden",
    reason:
      "Landlord hasn't answered students or us for a week. Hidden until he confirms the rooms.",
    by: "Bupe S.",
    byId: "t-bupe",
    at: "2026-11-17T14:00:00Z",
  },
  {
    id: "log-seed-11",
    area: "reports",
    entityId: "rep-6",
    entityLabel: "Rhodes Park ladies' flat",
    action: "investigate",
    summary: "Started investigating",
    reason: null,
    by: "Mwansa K.",
    byId: "t-mwansa",
    at: "2026-11-19T08:15:00Z",
  },
];

const KEY = "instayhomes-admin-audit-demo";
export const useAuditLog = () => useJson<AuditEntry[]>(KEY, seed);
export const resetAuditLog = () => writeJson(KEY, null);

let counter = 0;
export function logChange(
  entry: Pick<AuditEntry, "area" | "entityId" | "entityLabel" | "action" | "summary"> & {
    reason?: string | null;
  },
) {
  const me = getCurrentAdmin();
  const full: AuditEntry = {
    reason: null,
    ...entry,
    id: `log-${Date.now()}-${++counter}`,
    by: me.name,
    byId: me.id,
    at: new Date().toISOString(),
  };
  writeJson(KEY, [full, ...readJson<AuditEntry[]>(KEY, seed)]);
  return full;
}

/** Newest first, optionally for one record. */
export const entriesFor = (log: AuditEntry[], area?: AuditArea, entityId?: string) =>
  log
    .filter((e) => (!area || e.area === area) && (!entityId || e.entityId === entityId))
    .sort((a, b) => b.at.localeCompare(a.at));

/* ── Helpers for the Activity log page ── */
export const auditAreas: AuditArea[] = [
  "users",
  "finance",
  "listings",
  "landlords",
  "universities",
  "promos",
  "partners",
  "traffic",
  "reports",
  "blog",
  "team",
];
export const auditAreaLabel: Record<AuditArea, string> = {
  users: "Users",
  finance: "Finance",
  listings: "Listings",
  landlords: "Landlords",
  universities: "Universities",
  promos: "Promo codes",
  partners: "Partners",
  traffic: "Traffic sources",
  reports: "Reports",
  blog: "Blog posts",
  team: "Team",
};

export type AuditFilter = {
  area?: AuditArea | "all";
  byId?: string;
  from?: string;
  to?: string;
  q?: string;
};

/** Newest first. `from` and `to` are YYYY-MM-DD and include the whole day (UTC). */
export function filterAudit(log: AuditEntry[], f: AuditFilter = {}) {
  const needle = f.q?.trim().toLowerCase() ?? "";
  return entriesFor(log).filter(
    (e) =>
      (!f.area || f.area === "all" || e.area === f.area) &&
      (!f.byId || f.byId === "all" || e.byId === f.byId) &&
      (!f.from || e.at.slice(0, 10) >= f.from) &&
      (!f.to || e.at.slice(0, 10) <= f.to) &&
      (!needle ||
        [e.summary, e.entityLabel, e.reason ?? "", e.by, e.action, e.entityId].some((x) =>
          x.toLowerCase().includes(needle),
        )),
  );
}

const csvCell = (v: string | null) => {
  const s = v ?? "";
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** One row per entry, for a spreadsheet. */
export function auditToCsv(entries: AuditEntry[]) {
  const head = [
    "When (UTC)",
    "Area",
    "Record",
    "Record ID",
    "Action",
    "What changed",
    "Reason",
    "By",
  ];
  const rows = entries.map((e) => [
    e.at,
    auditAreaLabel[e.area] ?? e.area,
    e.entityLabel,
    e.entityId,
    e.action,
    e.summary,
    e.reason,
    e.by,
  ]);
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

/* ── More helpers for the Activity log page ── */
export type AuditPeriod = "any" | "today" | "7" | "30" | "custom";
export const auditPeriodLabel: Record<AuditPeriod, string> = {
  any: "Any time",
  today: "Today",
  "7": "Last 7 days",
  "30": "Last 30 days",
  custom: "Pick dates",
};

/** The from/to dates (YYYY-MM-DD, UTC, inclusive) for a period. `custom` passes the given dates through. */
export function auditPeriodDates(
  period: AuditPeriod,
  today: string,
  custom: { from?: string; to?: string } = {},
): { from: string; to: string } {
  const back = (days: number) =>
    new Date(Date.parse(`${today}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
  if (period === "today") return { from: today, to: today };
  if (period === "7") return { from: back(6), to: today };
  if (period === "30") return { from: back(29), to: today };
  if (period === "custom") return { from: custom.from ?? "", to: custom.to ?? "" };
  return { from: "", to: "" };
}

/** Everyone who appears in the log, even if they've since left the team, by name. */
export function auditPeople(log: AuditEntry[], members: { id: string; name: string }[] = []) {
  const people = new Map<string, string>(members.map((m) => [m.id, m.name]));
  log.forEach((e) => {
    if (!people.has(e.byId)) people.set(e.byId, e.by);
  });
  return [...people]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The other changes to the same record, newest first. */
export const relatedEntries = (
  log: AuditEntry[],
  entry: Pick<AuditEntry, "id" | "area" | "entityId">,
) => entriesFor(log, entry.area, entry.entityId).filter((e) => e.id !== entry.id);
