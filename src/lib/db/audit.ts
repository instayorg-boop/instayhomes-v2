// The activity log (audit_log table). Writes are server only: the actor (by_name, by_id) always
// comes from the verified admin, never from the request body. Reads are admin only (RLS allows the
// same). Pure mapping is unit tested in src/test/db-audit.test.ts.
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Tables } from "@/lib/db/types";
import type { AuditArea, AuditEntry } from "@/lib/admin-audit";
import { allPermissions, can, type Permission, type TeamMember } from "@/lib/team-core";

const AREAS = [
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
] as const satisfies readonly AuditArea[];

/** Permissions that let a member WRITE a history entry for an area (any one is enough). */
export const AREA_WRITE: Record<AuditArea, readonly Permission[]> = {
  users: ["users.grant", "users.manage"],
  finance: ["users.manage", "finance.revenue", "finance.expenses"],
  listings: ["listings"],
  landlords: ["landlords"],
  universities: ["universities"],
  promos: ["promos"],
  partners: ["promos"],
  traffic: ["traffic"],
  reports: ["reports"],
  blog: ["blog"],
  team: ["team"],
};
/** Permissions that let a member READ an area's history (record drawers show it). */
export const AREA_READ: Record<AuditArea, readonly Permission[]> = {
  users: ["users.view"],
  finance: ["finance.revenue", "finance.expenses"],
  listings: ["listings"],
  landlords: ["landlords"],
  universities: ["universities"],
  promos: ["promos"],
  partners: ["promos"],
  traffic: ["traffic"],
  reports: ["reports"],
  blog: ["blog"],
  team: ["team"],
};

/** The areas a member may read: everything with the "activity" permission, else their own areas. */
export function readableAreas(member: Pick<TeamMember, "role" | "status">): AuditArea[] {
  const every = Object.keys(AREA_READ) as AuditArea[];
  if (can(member, "activity")) return every;
  return every.filter((a) => AREA_READ[a].some((p) => can(member, p)));
}

export const LOG_LIMIT = 1000;
const FALLBACK_NAME = "An admin";

/** audit_log row -> what the UI shows. Older rows without by_name fall back to the legacy `actor`. */
export const toAuditEntry = (r: Tables<"audit_log">): AuditEntry => ({
  id: String(r.id),
  area: r.area as AuditArea,
  entityId: r.entity_id,
  entityLabel: r.entity_label,
  action: r.action,
  summary: r.summary,
  reason: r.reason,
  by: r.by_name || r.actor || "",
  byId: r.by_id ?? "",
  at: r.created_at,
});

export type Actor = { name: string; id: string };

/** A short readable name from an email, for admins who have no team row or profile name. */
export const nameFromEmail = (email: string | null | undefined) =>
  email?.split("@")[0]?.trim() || FALLBACK_NAME;

type AdminDb = Awaited<ReturnType<typeof import("@/lib/db/service.server").adminClient>>;
const actors = new WeakMap<object, Promise<Actor>>();

/** Who is making this change: the verified admin behind `sb` (from adminClient()). Cached per client. */
export const auditActor = createServerOnlyFn((sb: AdminDb): Promise<Actor> => {
  let p = actors.get(sb);
  if (!p) {
    p = (async () => {
      const { adminUserOf } = await import("@/lib/db/service.server");
      const user = adminUserOf(sb);
      if (!user) throw new Error("No verified admin for this request.");
      const team = await sb
        .from("team_members")
        .select("name")
        .eq("user_id", user.id)
        .maybeSingle();
      let name = team.data?.name?.trim();
      if (!name) {
        const prof = await sb.from("profiles").select("name").eq("id", user.id).maybeSingle();
        name = prof.data?.name?.trim() || nameFromEmail(user.email);
      }
      return { name, id: user.id };
    })();
    actors.set(sb, p);
  }
  return p;
});

export type AuditInput = {
  area: AuditArea;
  entityId: string;
  entityLabel: string;
  action: string;
  summary: string;
  reason?: string | null | undefined;
};

/** Writes one audit row as the verified admin behind `sb`. Throws if the insert fails. */
export async function insertAudit(sb: AdminDb, e: AuditInput): Promise<void> {
  const actor = await auditActor(sb);
  const { error } = await sb.from("audit_log").insert({
    area: e.area,
    entity_id: e.entityId,
    entity_label: e.entityLabel,
    action: e.action,
    summary: e.summary,
    reason: e.reason?.trim() || null,
    by_name: actor.name,
    by_id: actor.id,
  });
  if (error) throw new Error(error.message);
}

export const logChangeSchema = z.object({
  area: z.enum(AREAS),
  entityId: z.string().trim().min(1).max(200),
  entityLabel: z.string().trim().max(300).default(""),
  action: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(1000),
  reason: z.string().trim().max(1000).nullish(),
});

/** Record a change made in the admin. The actor is the verified caller. */
export const logChangeFn = createServerFn({ method: "POST" })
  .inputValidator(logChangeSchema)
  .handler(async ({ data }) => {
    const { adminClient } = await import("@/lib/db/service.server");
    const sb = await adminClient(AREA_WRITE[data.area]);
    await insertAudit(sb, data);
    return { ok: true as const };
  });

export const fetchAuditSchema = z.object({
  area: z.enum(AREAS).optional(),
  entityId: z.string().max(200).optional(),
  limit: z.number().int().min(1).max(LOG_LIMIT).optional(),
});

/**
 * Newest first. Any active team member may call this (the record histories in the drawers use
 * it), but the rows are limited to the areas their role may see; the "activity" permission sees
 * every area. Admins without a team row are denied.
 */
export const fetchAuditFn = createServerFn({ method: "POST" })
  .inputValidator(fetchAuditSchema)
  .handler(async ({ data }): Promise<AuditEntry[]> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { requirePermission } = await import("@/lib/db/auth.server");
    const { asAdmin } = await import("@/lib/db/service.server");
    const { user, member } = await requirePermission(getRequest(), allPermissions);
    const areas = readableAreas(member).filter((a) => !data.area || a === data.area);
    if (!areas.length) return [];
    const sb = asAdmin(user);
    let q = sb.from("audit_log").select("*").in("area", areas);
    if (data.entityId) q = q.eq("entity_id", data.entityId);
    const { data: rows, error } = await q
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(data.limit ?? LOG_LIMIT);
    if (error) throw new Error(error.message);
    return (rows ?? []).map(toAuditEntry);
  });
