// The activity log: every change anyone on the team makes, in every section, with who did it and
// why. It lives in the audit_log table. Server functions (src/lib/db/audit.ts) write it with the
// actor taken from the verified admin; `useAuditLog` reads it for the Activity page and for each
// record's history. `logChange` stays for admin code that has not moved to the database yet: it
// sends the entry to a server function (fire and forget, with an error toast). Without a database
// configured (tests) everything falls back to an empty log kept in this browser. There is no
// sample log.
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { readJson, useJson, writeJson } from "@/lib/store";
import { getCurrentAdmin } from "@/lib/admin-team";
import { dbConfigured } from "@/lib/db/client";
import { fetchAuditFn, logChangeFn } from "@/lib/db/audit";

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

const KEY = "instayhomes-admin-audit-demo";
export const auditLogKey = ["admin", "audit-log"] as const;
const NONE: AuditEntry[] = [];

let activeClient: QueryClient | null = null;
/** The activity log, newest first. From the database; empty (kept in this browser) when no database is configured. */
export function useAuditLog(): AuditEntry[] {
  const client = useQueryClient();
  activeClient = client;
  const local = useJson<AuditEntry[]>(KEY, NONE);
  const { data } = useQuery({
    queryKey: auditLogKey,
    queryFn: () => fetchAuditFn({ data: {} }),
    enabled: dbConfigured,
    staleTime: 15_000,
    retry: 1,
  });
  return dbConfigured ? (data ?? NONE) : local;
}
/** No database only: empties the in-browser log. */
export const resetAuditLog = () => writeJson(KEY, null);
/** Re-read the log (after a change was written). */
export const refreshAuditLog = () => activeClient?.invalidateQueries({ queryKey: auditLogKey });

/**
 * Areas whose server functions already write their own audit_log rows (with the verified actor).
 * `logChange` does not write them a second time when a database is configured.
 */
export const SERVER_LOGGED_AREAS: readonly AuditArea[] = ["listings", "universities"];

let counter = 0;
type ChangeInput = Pick<AuditEntry, "area" | "entityId" | "entityLabel" | "action" | "summary"> & {
  reason?: string | null;
};
/**
 * Record a change. With a database it goes to the server, which names the actor from the verified
 * session (nothing about who is sent from here); a failure shows a toast. Returns the entry only
 * without a database.
 */
export function logChange(entry: ChangeInput): AuditEntry | null {
  if (!dbConfigured) {
    const me = getCurrentAdmin();
    const full: AuditEntry = {
      reason: null,
      ...entry,
      id: `log-${Date.now()}-${++counter}`,
      by: me.name,
      byId: me.id,
      at: new Date().toISOString(),
    };
    writeJson(KEY, [full, ...readJson<AuditEntry[]>(KEY, NONE)]);
    return full;
  }
  if (SERVER_LOGGED_AREAS.includes(entry.area)) return null;
  void logChangeFn({
    data: {
      area: entry.area,
      entityId: entry.entityId,
      entityLabel: entry.entityLabel,
      action: entry.action,
      summary: entry.summary,
      reason: entry.reason ?? null,
    },
  })
    .then(() => refreshAuditLog())
    .catch((e: unknown) =>
      toast.error(
        `The change was made, but it could not be added to the activity log. ${e instanceof Error ? e.message : ""}`.trim(),
      ),
    );
  return null;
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
export function auditPeople(
  log: AuditEntry[],
  members: { id: string; name: string; userId?: string | null }[] = [],
) {
  // Audit rows carry the auth user id once people sign in (the in-browser team uses the member id).
  const people = new Map<string, string>(members.map((m) => [m.userId ?? m.id, m.name]));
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

/** Whether this team member made the change (rows carry their auth user id, or the in-browser member id). */
export const isBy = (e: Pick<AuditEntry, "byId">, m: { id: string; userId?: string | null }) =>
  !!e.byId && (e.byId === m.id || e.byId === m.userId);
