// Universities and campuses in the database.
// Reads use the browser-safe anon client (RLS: public read). Writes are createServerFn handlers
// that use the service-role client and also write an audit_log row. There is no admin auth yet
// (phase 4), so these handlers trust the caller; add the auth middleware then.
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { dbConfigured, supabase } from "@/lib/db/client";
import type { Tables } from "@/lib/db/types";
import type { AdminUniversity, Campus, UniversityDb } from "@/lib/admin-universities";

type UniversityRow = Tables<"universities">;
type CampusRow = Tables<"campuses">;

/* ── Row mapping (pure) ── */
export const toAdminUniversity = (r: UniversityRow): AdminUniversity => ({
  id: r.id, name: r.name, short: r.short, city: r.city, logo: r.logo, createdAt: r.created_at, updatedAt: r.updated_at,
});
export const toCampus = (r: CampusRow): Campus => ({
  id: r.id, universityId: r.university_id, name: r.name, city: r.city, lat: r.lat, lng: r.lng, createdAt: r.created_at, updatedAt: r.updated_at,
});

/** Live listings per university (a listing near two campuses of one university counts once). */
export function countListingsByUniversity(links: { campus_id: string; listing_id: string }[], campuses: Pick<Campus, "id" | "universityId">[]) {
  const uniOf = new Map(campuses.map((c) => [c.id, c.universityId]));
  const seen = new Map<string, Set<string>>();
  for (const l of links) {
    const uid = uniOf.get(l.campus_id);
    if (!uid) continue;
    if (!seen.has(uid)) seen.set(uid, new Set());
    seen.get(uid)!.add(l.listing_id);
  }
  return Object.fromEntries([...seen].map(([uid, set]) => [uid, set.size]));
}

/* ── Reads (anon client) ── */
export async function fetchUniversityDb(): Promise<UniversityDb> {
  const [u, c, l] = await Promise.all([
    supabase.from("universities").select("*").order("name"),
    supabase.from("campuses").select("*").order("name"),
    supabase.from("listing_campuses").select("campus_id, listing_id"), // RLS only returns live listings
  ]);
  if (u.error) throw u.error;
  if (c.error) throw c.error;
  if (l.error) throw l.error;
  const campuses = c.data.map(toCampus);
  return { universities: u.data.map(toAdminUniversity), campuses, listingCounts: countListingsByUniversity(l.data, campuses) };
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
const audit = z.object({ actor: z.string().max(120).optional(), reason: z.string().max(1000).nullish() });
const text = (max: number) => z.string().trim().min(1).max(max);
const universityFields = { name: text(200), short: text(40), city: z.string().trim().max(120).default(""), logo: z.string().max(2000).default("") };
const campusFields = { name: text(200), city: text(120), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) };

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
export const uniqueId = (base: string, taken: string[]) => {
  let id = base;
  for (let i = 2; taken.includes(id); i++) id = `${base}-${i}`;
  return id;
};

async function db() {
  // Imported lazily so the service-role client never reaches the browser bundle.
  const { adminClient } = await import("@/lib/db/server");
  return adminClient();
}
async function writeAudit(sb: Awaited<ReturnType<typeof db>>, a: { entityId: string; action: string; reason?: string | null | undefined; actor?: string | undefined }) {
  const { error } = await sb.from("audit_log").insert({ area: "universities", entity_id: a.entityId, action: a.action, reason: a.reason ?? null, actor: a.actor ?? null });
  if (error) throw new Error(`Saved, but the activity log failed: ${error.message}`);
}

export const createUniversityFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ ...universityFields, ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: existing, error: e1 } = await sb.from("universities").select("id");
    if (e1) throw new Error(e1.message);
    const id = uniqueId(slugify(data.short || data.name), [...existing.map((r) => r.id), "new"]);
    const { error } = await sb.from("universities").insert({ id, name: data.name, short: data.short, city: data.city, logo: data.logo });
    if (error) throw new Error(error.message);
    await writeAudit(sb, { entityId: id, action: "create", reason: data.reason, actor: data.actor });
    return { id };
  });

export const updateUniversityFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(100), ...universityFields, ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { error } = await sb.from("universities").update({ name: data.name, short: data.short, city: data.city, logo: data.logo }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(sb, { entityId: data.id, action: "update", reason: data.reason, actor: data.actor });
    return { id: data.id };
  });

export const createCampusFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ universityId: text(100), ...campusFields, ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: existing, error: e1 } = await sb.from("campuses").select("id");
    if (e1) throw new Error(e1.message);
    const id = uniqueId(`${data.universityId}-${slugify(data.name)}`, existing.map((r) => r.id));
    const { error } = await sb.from("campuses").insert({ id, university_id: data.universityId, name: data.name, city: data.city, lat: data.lat, lng: data.lng });
    if (error) throw new Error(error.message);
    await writeAudit(sb, { entityId: data.universityId, action: "campus-create", reason: data.reason, actor: data.actor });
    return { id };
  });

export const updateCampusFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(200), ...campusFields, ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: row, error } = await sb.from("campuses").update({ name: data.name, city: data.city, lat: data.lat, lng: data.lng }).eq("id", data.id).select("university_id").single();
    if (error) throw new Error(error.message);
    await writeAudit(sb, { entityId: row.university_id, action: "campus-update", reason: data.reason, actor: data.actor });
    return { id: data.id };
  });

/** Deletes the campus; listing_campuses rows cascade, so listings lose the link. */
export const deleteCampusFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: text(200), ...audit.shape }))
  .handler(async ({ data }) => {
    const sb = await db();
    const { data: row, error: e1 } = await sb.from("campuses").select("university_id").eq("id", data.id).maybeSingle();
    if (e1) throw new Error(e1.message);
    if (!row) return { id: data.id };
    const { error } = await sb.from("campuses").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(sb, { entityId: row.university_id, action: "campus-delete", reason: data.reason, actor: data.actor });
    return { id: data.id };
  });

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg" };

/** Uploads a logo (base64) to the public "media" bucket and returns its public URL. */
export const uploadUniversityLogoFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ universityKey: z.string().trim().max(100).default("new"), contentType: z.string().max(100), base64: z.string().max(Math.ceil(LOGO_MAX_BYTES * 1.4)) }))
  .handler(async ({ data }) => {
    const ext = LOGO_TYPES[data.contentType];
    if (!ext) throw new Error("Use a PNG, JPG, WebP, GIF or SVG image.");
    const bytes = Buffer.from(data.base64, "base64");
    if (bytes.byteLength > LOGO_MAX_BYTES) throw new Error("That image is over 2 MB. Use a smaller file.");
    const sb = await db();
    const path = `universities/${slugify(data.universityKey)}-${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from("media").upload(path, bytes, { contentType: data.contentType, upsert: false });
    if (error) throw new Error(error.message);
    return { url: sb.storage.from("media").getPublicUrl(path).data.publicUrl };
  });
