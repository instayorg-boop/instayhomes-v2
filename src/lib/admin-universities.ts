// Admin data for Universities and campuses. Reads come from the database (src/lib/db/universities.ts);
// writes go through server functions that also write the audit_log table. There is no sample data:
// until the database answers (or when it is unreachable) the store is simply empty.
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { logChange } from "@/lib/admin-audit";
import { getCurrentAdmin } from "@/lib/admin-team";
import {
  createCampusFn,
  createUniversityFn,
  deleteCampusFn,
  universityDbKey,
  setCampusActiveFn,
  setUniversityCampusesActiveFn,
  universityDbQuery,
  updateCampusFn,
  updateUniversityFn,
} from "@/lib/db/universities";
import { optimistic } from "@/lib/saved-core";
import { uploadImage } from "@/lib/db/uploads";

/* ── Table shapes ── */
export type AdminUniversity = {
  id: string;
  name: string;
  short: string;
  /** An image URL, or an uploaded image kept as a data URL. Empty for none. */
  logo: string;
  /** Main city, shown on the public site. May be empty. */
  city: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};

export type Campus = {
  id: string;
  universityId: string;
  name: string; // e.g. "Great East Road"
  city: string;
  lat: number;
  lng: number;
  /** Instay Homes serves this campus. Only active campuses are promoted on the public site. */
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UniversityDb = {
  universities: AdminUniversity[];
  campuses: Campus[];
  /** Live listings per university id, when read from the database. */
  listingCounts?: Record<string, number>;
  /** Live listings per campus id, when read from the database. */
  campusListingCounts?: Record<string, number>;
};

/* ── Maths and map links ── */
export type LatLng = { lat: number; lng: number };

/** Straight-line distance in km between two points (haversine, Earth radius 6371 km). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Rounded to 0.1 km, the way we show it. */
export const roundKm = (km: number) => Math.round(km * 10) / 10;

export const isValidLatLng = (p: Partial<LatLng> | null | undefined): p is LatLng =>
  !!p &&
  typeof p.lat === "number" &&
  typeof p.lng === "number" &&
  Number.isFinite(p.lat) &&
  Number.isFinite(p.lng) &&
  Math.abs(p.lat) <= 90 &&
  Math.abs(p.lng) <= 180 &&
  !(p.lat === 0 && p.lng === 0);

export const osmEmbedUrl = ({ lat, lng }: LatLng, pad = 0.01) =>
  `https://www.openstreetmap.org/export/embed.html?bbox=${lng - pad},${lat - pad},${lng + pad},${lat + pad}&layer=mapnik&marker=${lat},${lng}`;
export const googleMapsUrl = ({ lat, lng }: LatLng) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

/** No universities and no campuses: what the admin shows until the database answers. */
const emptyDb: UniversityDb = { universities: [], campuses: [] };

/* ── Store: the database; empty while loading or offline ── */
let activeClient: QueryClient | null = null;
/** The universities and campuses. Empty until the database answers. */
export function useUniversityDb(): UniversityDb {
  const client = useQueryClient();
  activeClient = client;
  const { data } = useQuery(universityDbQuery);
  return data ?? emptyDb;
}
const refresh = () => activeClient?.invalidateQueries({ queryKey: universityDbKey });
const actor = () => getCurrentAdmin().name;

/* ── Lookups ── */
export const campusesOf = (db: UniversityDb, universityId: string) =>
  db.campuses
    .filter((c) => c.universityId === universityId)
    .sort((a, b) => a.name.localeCompare(b.name));
/** Only the campuses Instay Homes serves (what the public site may use). */
export const activeCampuses = <C extends { active: boolean }>(campuses: readonly C[]) =>
  campuses.filter((c) => c.active);
/** A university is active (public, with its logo) when at least one of its campuses is. */
export const isUniversityActive = (
  src: UniversityDb | readonly { universityId: string; active: boolean }[],
  universityId: string,
) =>
  ("campuses" in src ? src.campuses : src).some((c) => c.universityId === universityId && c.active);
/** "Active (2 of 3 campuses)" or "Inactive". */
export const universityStatusLabel = (campuses: readonly { active: boolean }[]) => {
  const on = campuses.filter((c) => c.active).length;
  return on === 0
    ? "Inactive"
    : `Active (${on} of ${campuses.length} campus${campuses.length === 1 ? "" : "es"})`;
};
export const universityOf = (db: UniversityDb, campus: Campus) =>
  db.universities.find((u) => u.id === campus.universityId) ?? null;
/** "UNZA Great East Road" */
export const campusLabel = (db: UniversityDb, campusId: string) => {
  const c = db.campuses.find((x) => x.id === campusId);
  if (!c) return "Removed campus";
  const u = universityOf(db, c);
  return `${u?.short ?? "?"} ${c.name}`;
};

/* ── Actions (each writes to audit_log on the server, and to the local activity page for now) ── */
export type UniversityInput = { name: string; short: string; logo: string; city?: string };

const readCache = () => activeClient?.getQueryData<UniversityDb>(universityDbKey) ?? null;

/** Logos are uploaded straight to Storage when picked (see `uploadLogo`), so only a link is ever sent. */
function resolveLogo(logo: string) {
  if (logo.startsWith("data:"))
    throw new Error("The logo has not finished uploading. Pick it again.");
  return logo;
}

/** Validates (2 MB; JPG, PNG, WebP or GIF, no SVG), downscales and uploads a logo file; resolves to its public URL. */
export const uploadLogo = (file: File) => uploadImage(file, "logo", { kind: "university" });

export async function createUniversity(input: UniversityInput): Promise<string> {
  const logo = resolveLogo(input.logo);
  const { id } = await createUniversityFn({
    data: { name: input.name, short: input.short, city: input.city ?? "", logo, actor: actor() },
  });
  await refresh();
  logChange({
    area: "universities",
    entityId: id,
    entityLabel: input.name.trim(),
    action: "create",
    summary: `Added ${input.name.trim()} (${input.short.trim()})`,
  });
  return id;
}

export async function updateUniversity(id: string, input: UniversityInput) {
  const u = readCache()?.universities.find((x) => x.id === id);
  const logo = resolveLogo(input.logo);
  const changed: string[] = [];
  if (!u || u.name !== input.name.trim()) changed.push(`name to "${input.name.trim()}"`);
  if (!u || u.short !== input.short.trim()) changed.push(`short name to "${input.short.trim()}"`);
  if (!u || u.logo !== logo) changed.push("the logo");
  if (!changed.length) return;
  await updateUniversityFn({
    data: {
      id,
      name: input.name,
      short: input.short,
      city: input.city ?? u?.city ?? "",
      logo,
      actor: actor(),
    },
  });
  await refresh();
  logChange({
    area: "universities",
    entityId: id,
    entityLabel: input.name.trim(),
    action: "update",
    summary: `Changed ${changed.join(", ")}`,
  });
}

const setCampusFlags = (ids: Set<string>, value: boolean) =>
  activeClient?.setQueryData<UniversityDb>(
    universityDbKey,
    (db) =>
      db && {
        ...db,
        campuses: db.campuses.map((c) => (ids.has(c.id) ? { ...c, active: value } : c)),
      },
  );

/** Runs an optimistic campus-flag change: updates the admin list at once; undoes it if the save fails. */
async function flipCampuses(ids: Set<string>, active: boolean, save: () => Promise<unknown>) {
  const before = readCache();
  const prior = new Map(
    (before?.campuses ?? []).filter((c) => ids.has(c.id)).map((c) => [c.id, c.active]),
  );
  const error = await optimistic(
    () => setCampusFlags(ids, active),
    async () => {
      try {
        await save();
        return null;
      } catch (e) {
        return { message: e instanceof Error ? e.message : "Couldn't save. Try again." };
      }
    },
    () =>
      activeClient?.setQueryData<UniversityDb>(
        universityDbKey,
        (db) =>
          db && {
            ...db,
            campuses: db.campuses.map((c) =>
              prior.has(c.id) ? { ...c, active: prior.get(c.id)! } : c,
            ),
          },
      ),
  );
  if (error) throw new Error(error);
  await refresh();
}

/** Turns one campus on or off for the public site. Updates the admin list at once; undoes it if the save fails. */
export async function setCampusActive(id: string, active: boolean, reason: string | null = null) {
  const c = readCache()?.campuses.find((x) => x.id === id);
  if (!c || c.active === active) return;
  await flipCampuses(new Set([id]), active, () =>
    setCampusActiveFn({ data: { id, active, reason, actor: actor() } }),
  );
  const u = readCache()?.universities.find((x) => x.id === c.universityId);
  logChange({
    area: "universities",
    entityId: c.universityId,
    entityLabel: u?.name ?? c.universityId,
    action: active ? "activate" : "deactivate",
    summary: `${active ? "Activated" : "Deactivated"} ${u?.short ?? c.universityId} – ${c.name}`,
    reason,
  });
}

/** Turns every campus of a university on or off at once (one activity entry). */
export async function setUniversityCampusesActive(
  universityId: string,
  active: boolean,
  reason: string | null = null,
) {
  const mine = (readCache()?.campuses ?? []).filter((c) => c.universityId === universityId);
  const changing = mine.filter((c) => c.active !== active);
  if (!changing.length) return;
  await flipCampuses(new Set(changing.map((c) => c.id)), active, () =>
    setUniversityCampusesActiveFn({ data: { universityId, active, reason, actor: actor() } }),
  );
  const u = readCache()?.universities.find((x) => x.id === universityId);
  logChange({
    area: "universities",
    entityId: universityId,
    entityLabel: u?.name ?? universityId,
    action: active ? "activate" : "deactivate",
    summary: `${active ? "Activated" : "Deactivated"} all campuses of ${u?.short ?? universityId}`,
    reason,
  });
}

export type CampusInput = { name: string; city: string; lat: number; lng: number };

export async function createCampus(universityId: string, input: CampusInput): Promise<string> {
  const { id } = await createCampusFn({ data: { universityId, ...input, actor: actor() } });
  await refresh();
  const u = readCache()?.universities.find((x) => x.id === universityId);
  logChange({
    area: "universities",
    entityId: universityId,
    entityLabel: u?.name ?? universityId,
    action: "campus-create",
    summary: `Added campus ${input.name.trim()} (${input.city.trim()})`,
  });
  return id;
}

export async function updateCampus(campusId: string, input: CampusInput) {
  const c = readCache()?.campuses.find((x) => x.id === campusId);
  const changed: string[] = [];
  if (!c || c.name !== input.name.trim()) changed.push(`name to "${input.name.trim()}"`);
  if (!c || c.city !== input.city.trim()) changed.push(`city to ${input.city.trim()}`);
  if (!c || c.lat !== input.lat || c.lng !== input.lng)
    changed.push(`map location to ${input.lat}, ${input.lng}`);
  if (!changed.length) return;
  await updateCampusFn({ data: { id: campusId, ...input, actor: actor() } });
  await refresh();
  const u = c && readCache()?.universities.find((x) => x.id === c.universityId);
  logChange({
    area: "universities",
    entityId: c?.universityId ?? campusId,
    entityLabel: u?.name ?? c?.universityId ?? campusId,
    action: "campus-update",
    summary: `Campus ${c?.name ?? input.name}: changed ${changed.join(", ")}`,
  });
}

/** Deletes the campus row (listing links cascade in the database). */
export async function deleteCampus(campusId: string, reason: string | null = null) {
  const c = readCache()?.campuses.find((x) => x.id === campusId);
  await deleteCampusFn({ data: { id: campusId, reason, actor: actor() } });
  await refresh();
  if (!c) return;
  const u = readCache()?.universities.find((x) => x.id === c.universityId);
  logChange({
    area: "universities",
    entityId: c.universityId,
    entityLabel: u?.name ?? c.universityId,
    action: "campus-delete",
    summary: `Deleted campus ${c.name}`,
    reason,
  });
}

/* ── List page helpers ── */
export type UniversitiesSearch = { university?: string; add?: true };
/** Search params of /admin/universities: ?university=<id> (opens the drawer) and ?add=1 (opens "Add a university"). */
export function universitiesSearch(s: Record<string, unknown>): UniversitiesSearch {
  const out: UniversitiesSearch = {};
  if (typeof s["university"] === "string" && s["university"]) out.university = s["university"];
  if (s["add"] === true || s["add"] === "true" || s["add"] === "1" || s["add"] === 1)
    out.add = true;
  return out;
}

/** Cities that have at least one campus, A–Z. */
export const campusCities = (db: UniversityDb) =>
  [...new Set(db.campuses.map((c) => c.city))].sort((a, b) => a.localeCompare(b));
