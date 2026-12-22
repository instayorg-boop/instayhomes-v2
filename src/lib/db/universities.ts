// Universities and campuses in the database.
// Reads use the browser-safe anon client (RLS: public read). Writes are createServerFn handlers
// that use the service-role client (adminClient: admin only) and also write an audit_log row whose
// actor is the verified admin.
import { queryOptions } from "@tanstack/react-query";
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import { dbConfigured, supabase } from "@/lib/db/client";
import type { Tables } from "@/lib/db/types";
import { LOGO_MAX_BYTES } from "@/lib/db/uploads";

export { LOGO_MAX_BYTES };
import type { AdminUniversity, Campus, UniversityDb } from "@/lib/admin-universities";

type UniversityRow = Tables<"universities">;
type CampusRow = Tables<"campuses">;

/* ── Row mapping (pure) ── */
export const toAdminUniversity = (r: UniversityRow): AdminUniversity => ({
  id: r.id,
  name: r.name,
  short: r.short,
  city: r.city,
  logo: r.logo,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});
export const toCampus = (r: CampusRow): Campus => ({
  id: r.id,
  universityId: r.university_id,
  name: r.name,
  city: r.city,
  lat: r.lat,
  lng: r.lng,
  active: r.active,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** Live listings per university (a listing near two campuses of one university counts once). */
export function countListingsByUniversity(
  links: { campus_id: string; listing_id: string }[],
  campuses: Pick<Campus, "id" | "universityId">[],
  liveListingIds: readonly string[],
) {
  const uniOf = new Map(campuses.map((c) => [c.id, c.universityId]));
  const liveIds = new Set(liveListingIds);
  const seen = new Map<string, Set<string>>();
  for (const l of links) {
    if (!liveIds.has(l.listing_id)) continue;
    const uid = uniOf.get(l.campus_id);
    if (!uid) continue;
    if (!seen.has(uid)) seen.set(uid, new Set());
    seen.get(uid)!.add(l.listing_id);
  }
  return Object.fromEntries([...seen].map(([uid, set]) => [uid, set.size]));
}

/** Live listings per campus id, for the phone search's campus step. */
export function countListingsByCampus(
  links: { campus_id: string; listing_id: string }[],
  liveListingIds: readonly string[],
) {
  const liveIds = new Set(liveListingIds);
  const counts: Record<string, number> = {};
  for (const l of links)
    if (liveIds.has(l.listing_id)) counts[l.campus_id] = (counts[l.campus_id] ?? 0) + 1;
  return counts;
}

/* ── Reads (anon client) ── */
export async function fetchUniversityDb(): Promise<UniversityDb> {
  const [u, c, liveListings] = await Promise.all([
    supabase.from("universities").select("*").order("name"),
    supabase.from("campuses").select("*").order("name"),
    supabase.from("listings").select("id").eq("status", "live"),
  ]);
  if (u.error) throw u.error;
  if (c.error) throw c.error;
  if (liveListings.error) throw liveListings.error;
  const campuses = c.data.map(toCampus);
  const liveIds = liveListings.data.map((listing) => listing.id);
  let links: { campus_id: string; listing_id: string }[] = [];
  if (liveIds.length > 0) {
    const result = await supabase
      .from("listing_campuses")
      .select("campus_id, listing_id")
      .in("listing_id", liveIds);
    if (result.error) throw result.error;
    links = result.data;
  }
  return {
    universities: u.data.map(toAdminUniversity),
    campuses,
    listingCounts: countListingsByUniversity(links, campuses, liveIds),
    campusListingCounts: countListingsByCampus(links, liveIds),
  };
}

export const universityDbKey = ["universities-db"] as const;
export const universityDbQuery = queryOptions({
  queryKey: universityDbKey,
  queryFn: fetchUniversityDb,
  enabled: dbConfigured,
  staleTime: 60_000,
  retry: 1,
});

/* ── Writes (server only) ── */
const audit = z.object({
  /** Ignored by the server (the actor is the verified admin); accepted so existing callers keep working. */
  actor: z.string().max(120).optional(),
  reason: z.string().max(1000).nullish(),
});
const text = (max: number) => z.string().trim().min(1).max(max);
const universityFields = {
  name: text(200),
  short: text(40),
  city: z.string().trim().max(120).default(""),
  logo: z.string().max(2000).default(""),
};
const campusFields = {
  name: text(200),
  city: text(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "item";
export const uniqueId = (base: string, taken: string[]) => {
  let id = base;
  for (let i = 2; taken.includes(id); i++) id = `${base}-${i}`;
  return id;
};

// createServerOnlyFn: the client build replaces this body, so the service-role client never ships.
const db = createServerOnlyFn(async () => {
  const { adminClient } = await import("@/lib/db/service.server");
  return adminClient("universities");
});
async function writeAudit(
  sb: Awaited<ReturnType<typeof db>>,
  a: {
    entityId: string;
    entityLabel: string;
    action: string;
    summary: string;
    reason?: string | null | undefined;
    /** Ignored: the actor is the verified admin behind `sb`. Kept so older callers still compile. */
    actor?: string | undefined;
  },
) {
  const { insertAudit } = await import("@/lib/db/audit");
  try {
    await insertAudit(sb, {
      area: "universities",
      entityId: a.entityId,
      entityLabel: a.entityLabel,
      action: a.action,
      summary: a.summary,
      reason: a.reason,
    });
  } catch (e) {
    throw new Error(`Saved, but the activity log failed: ${e instanceof Error ? e.message : e}`);
  }
}
const uniName = async (sb: Awaited<ReturnType<typeof db>>, id: string) =>
  (await sb.from("universities").select("name").eq("id", id).maybeSingle()).data?.name ?? id;

export const createUniversityFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ ...universityFields, ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: existing, error: e1 } = await sb.from("universities").select("id");
    if (e1) throw new Error(e1.message);
    const id = uniqueId(slugify(data.short || data.name), [...existing.map((r) => r.id), "new"]);
    const { error } = await sb.from("universities").insert({
      id,
      name: data.name,
      short: data.short,
      city: data.city,
      logo: data.logo,
    });
    if (error) throw new Error(error.message);
    await writeAudit(sb, {
      entityId: id,
      entityLabel: data.name,
      action: "create",
      summary: `Added ${data.name} (${data.short})`,
      reason: data.reason,
      actor: data.actor,
    });
    return { id };
  });

export const updateUniversityFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(100), ...universityFields, ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { error } = await sb
      .from("universities")
      .update({ name: data.name, short: data.short, city: data.city, logo: data.logo })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(sb, {
      entityId: data.id,
      entityLabel: data.name,
      action: "update",
      summary: `Updated ${data.name} (${data.short})`,
      reason: data.reason,
      actor: data.actor,
    });
    return { id: data.id };
  });

/** Turns one campus on or off for the public site. Inactive campuses stay editable and assignable. */
export const setCampusActiveFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(200), active: z.boolean(), ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: row, error } = await sb
      .from("campuses")
      .update({ active: data.active })
      .eq("id", data.id)
      .select("name, university_id")
      .single();
    if (error) throw new Error(error.message);
    const { data: uni } = await sb
      .from("universities")
      .select("name, short")
      .eq("id", row.university_id)
      .maybeSingle();
    await writeAudit(sb, {
      entityId: row.university_id,
      entityLabel: uni?.name ?? row.university_id,
      action: data.active ? "activate" : "deactivate",
      summary: `${data.active ? "Activated" : "Deactivated"} ${uni?.short ?? row.university_id} – ${row.name}`,
      reason: data.reason,
      actor: data.actor,
    });
    return { id: data.id, active: data.active };
  });

/** Turns every campus of a university on or off at once (one audit entry). */
export const setUniversityCampusesActiveFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ universityId: text(100), active: z.boolean(), ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: rows, error } = await sb
      .from("campuses")
      .update({ active: data.active })
      .eq("university_id", data.universityId)
      .select("id");
    if (error) throw new Error(error.message);
    const { data: uni } = await sb
      .from("universities")
      .select("name, short")
      .eq("id", data.universityId)
      .maybeSingle();
    await writeAudit(sb, {
      entityId: data.universityId,
      entityLabel: uni?.name ?? data.universityId,
      action: data.active ? "activate" : "deactivate",
      summary: `${data.active ? "Activated" : "Deactivated"} all campuses of ${uni?.short ?? data.universityId}`,
      reason: data.reason,
      actor: data.actor,
    });
    return { universityId: data.universityId, active: data.active, count: rows.length };
  });

export const createCampusFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ universityId: text(100), ...campusFields, ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: existing, error: e1 } = await sb.from("campuses").select("id");
    if (e1) throw new Error(e1.message);
    const id = uniqueId(
      `${data.universityId}-${slugify(data.name)}`,
      existing.map((r) => r.id),
    );
    const { error } = await sb.from("campuses").insert({
      id,
      university_id: data.universityId,
      name: data.name,
      city: data.city,
      lat: data.lat,
      lng: data.lng,
      active: false,
    });
    if (error) throw new Error(error.message);
    await writeAudit(sb, {
      entityId: data.universityId,
      entityLabel: await uniName(sb, data.universityId),
      action: "campus-create",
      summary: `Added campus ${data.name} (${data.city})`,
      reason: data.reason,
      actor: data.actor,
    });
    return { id };
  });

export const updateCampusFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(200), ...campusFields, ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: row, error } = await sb
      .from("campuses")
      .update({ name: data.name, city: data.city, lat: data.lat, lng: data.lng })
      .eq("id", data.id)
      .select("university_id")
      .single();
    if (error) throw new Error(error.message);
    await writeAudit(sb, {
      entityId: row.university_id,
      entityLabel: await uniName(sb, row.university_id),
      action: "campus-update",
      summary: `Updated campus ${data.name} (${data.city})`,
      reason: data.reason,
      actor: data.actor,
    });
    return { id: data.id };
  });

/** Deletes the campus; listing_campuses rows cascade, so listings lose the link. */
export const deleteCampusFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(200), ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: row, error: e1 } = await sb
      .from("campuses")
      .select("university_id, name")
      .eq("id", data.id)
      .maybeSingle();
    if (e1) throw new Error(e1.message);
    if (!row) return { id: data.id };
    const { error } = await sb.from("campuses").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(sb, {
      entityId: row.university_id,
      entityLabel: await uniName(sb, row.university_id),
      action: "campus-delete",
      summary: `Deleted campus ${row.name}`,
      reason: data.reason,
      actor: data.actor,
    });
    return { id: data.id };
  });
