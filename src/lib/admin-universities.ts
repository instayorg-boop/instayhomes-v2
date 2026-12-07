// Admin data for Universities and campuses. Reads come from the database (src/lib/db/universities.ts);
// writes go through server functions that also write the audit_log table. The sample rows below
// are only a fallback while the database loads or is unreachable, and seed other demo stores.
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { universities as publicUniversities } from "@/lib/universities";
import { logChange } from "@/lib/admin-audit";
import { getCurrentAdmin } from "@/lib/admin-team";
import {
  createCampusFn, createUniversityFn, deleteCampusFn, LOGO_MAX_BYTES, universityDbKey, universityDbQuery, updateCampusFn, updateUniversityFn,
  uploadUniversityLogoFn,
} from "@/lib/db/universities";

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
  createdAt: string;
  updatedAt: string;
};

export type UniversityDb = {
  universities: AdminUniversity[];
  campuses: Campus[];
  /** Live listings per university id, when read from the database. */
  listingCounts?: Record<string, number>;
};

/* ── Maths and map links ── */
export type LatLng = { lat: number; lng: number };

/** Straight-line distance in km between two points (haversine, Earth radius 6371 km). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Rounded to 0.1 km, the way we show it. */
export const roundKm = (km: number) => Math.round(km * 10) / 10;

export const isValidLatLng = (p: Partial<LatLng> | null | undefined): p is LatLng =>
  !!p && typeof p.lat === "number" && typeof p.lng === "number" && Number.isFinite(p.lat) && Number.isFinite(p.lng) &&
  Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 && !(p.lat === 0 && p.lng === 0);

export const osmEmbedUrl = ({ lat, lng }: LatLng, pad = 0.01) =>
  `https://www.openstreetmap.org/export/embed.html?bbox=${lng - pad},${lat - pad},${lng + pad},${lat + pad}&layer=mapnik&marker=${lat},${lng}`;
export const googleMapsUrl = ({ lat, lng }: LatLng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

/* ── Sample rows ── */
const SEEDED = "2026-08-01T08:00:00Z";
const campus = (universityId: string, slug: string, name: string, city: string, lat: number, lng: number): Campus =>
  ({ id: `${universityId}-${slug}`, universityId, name, city, lat, lng, createdAt: SEEDED, updatedAt: SEEDED });

function seed(): UniversityDb {
  return {
    universities: publicUniversities.map((u) => ({ id: u.id, name: u.name, short: u.short, logo: u.logo, city: u.city, createdAt: SEEDED, updatedAt: SEEDED })),
    campuses: [
      campus("unza", "great-east-road", "Great East Road", "Lusaka", -15.3925, 28.3283),
      campus("unza", "ridgeway", "Ridgeway", "Lusaka", -15.4305, 28.3135),
      campus("cbu", "riverside", "Riverside", "Kitwe", -12.8029, 28.2410),
      campus("cbu", "ndola-medicine", "School of Medicine, Ndola", "Ndola", -12.9700, 28.6350),
      campus("unilus", "main", "Main campus, Alick Nkhata Road", "Lusaka", -15.4045, 28.3075),
      campus("mulungushi", "great-north-road", "Great North Road", "Kabwe", -14.2930, 28.5520),
      campus("cavendish", "villa-elizabetta", "Villa Elizabetta", "Lusaka", -15.3840, 28.2760),
      campus("cavendish", "longacres", "Longacres", "Lusaka", -15.4150, 28.3085),
      campus("zcas", "dedan-kimathi", "Dedan Kimathi Road", "Lusaka", -15.4180, 28.2870),
      campus("chreso", "makeni", "Makeni", "Lusaka", -15.4730, 28.2550),
      campus("northrise", "ndola", "Ndola", "Ndola", -12.9250, 28.6100),
      campus("mukuba", "itimpi", "Itimpi", "Kitwe", -12.8300, 28.1800),
      campus("kwame-nkrumah", "kabwe", "Kabwe", "Kabwe", -14.4440, 28.4520),
    ],
  };
}

const seedDb = seed();
/** The sample rows, for other demo stores to seed from. */
export const seedUniversityDb: UniversityDb = seedDb;

/* ── Store: the database, with the sample rows as a fallback while loading or offline ── */
let activeClient: QueryClient | null = null;
/** The universities and campuses. Falls back to the sample rows until the database answers. */
export function useUniversityDb(): UniversityDb {
  const client = useQueryClient();
  activeClient = client;
  const { data } = useQuery(universityDbQuery);
  return data ?? seedDb;
}
const refresh = () => activeClient?.invalidateQueries({ queryKey: universityDbKey });
const actor = () => getCurrentAdmin().name;

/* ── Lookups ── */
export const campusesOf = (db: UniversityDb, universityId: string) =>
  db.campuses.filter((c) => c.universityId === universityId).sort((a, b) => a.name.localeCompare(b.name));
export const universityOf = (db: UniversityDb, campus: Campus) => db.universities.find((u) => u.id === campus.universityId) ?? null;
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

/** A logo picked from disk is a data URL: upload it to Storage and use the public link instead. */
async function resolveLogo(logo: string, key: string) {
  const m = /^data:([^;,]+);base64,(.*)$/s.exec(logo);
  if (!m) return logo;
  const { url } = await uploadUniversityLogoFn({ data: { universityKey: key, contentType: m[1]!, base64: m[2]! } });
  return url;
}

export async function createUniversity(input: UniversityInput): Promise<string> {
  const logo = await resolveLogo(input.logo, input.short || input.name);
  const { id } = await createUniversityFn({ data: { name: input.name, short: input.short, city: input.city ?? "", logo, actor: actor() } });
  await refresh();
  logChange({ area: "universities", entityId: id, entityLabel: input.name.trim(), action: "create", summary: `Added ${input.name.trim()} (${input.short.trim()})` });
  return id;
}

export async function updateUniversity(id: string, input: UniversityInput) {
  const u = readCache()?.universities.find((x) => x.id === id);
  const logo = await resolveLogo(input.logo, id);
  const changed: string[] = [];
  if (!u || u.name !== input.name.trim()) changed.push(`name to "${input.name.trim()}"`);
  if (!u || u.short !== input.short.trim()) changed.push(`short name to "${input.short.trim()}"`);
  if (!u || u.logo !== logo) changed.push("the logo");
  if (!changed.length) return;
  await updateUniversityFn({ data: { id, name: input.name, short: input.short, city: input.city ?? u?.city ?? "", logo, actor: actor() } });
  await refresh();
  logChange({ area: "universities", entityId: id, entityLabel: input.name.trim(), action: "update", summary: `Changed ${changed.join(", ")}` });
}

export type CampusInput = { name: string; city: string; lat: number; lng: number };

export async function createCampus(universityId: string, input: CampusInput): Promise<string> {
  const { id } = await createCampusFn({ data: { universityId, ...input, actor: actor() } });
  await refresh();
  const u = readCache()?.universities.find((x) => x.id === universityId);
  logChange({ area: "universities", entityId: universityId, entityLabel: u?.name ?? universityId, action: "campus-create", summary: `Added campus ${input.name.trim()} (${input.city.trim()})` });
  return id;
}

export async function updateCampus(campusId: string, input: CampusInput) {
  const c = readCache()?.campuses.find((x) => x.id === campusId);
  const changed: string[] = [];
  if (!c || c.name !== input.name.trim()) changed.push(`name to "${input.name.trim()}"`);
  if (!c || c.city !== input.city.trim()) changed.push(`city to ${input.city.trim()}`);
  if (!c || c.lat !== input.lat || c.lng !== input.lng) changed.push(`map location to ${input.lat}, ${input.lng}`);
  if (!changed.length) return;
  await updateCampusFn({ data: { id: campusId, ...input, actor: actor() } });
  await refresh();
  const u = c && readCache()?.universities.find((x) => x.id === c.universityId);
  logChange({ area: "universities", entityId: c?.universityId ?? campusId, entityLabel: u?.name ?? c?.universityId ?? campusId, action: "campus-update", summary: `Campus ${c?.name ?? input.name}: changed ${changed.join(", ")}` });
}

/** Deletes the campus row (listing links cascade in the database). Also unlink it in admin-listings so the demo listing store matches. */
export async function deleteCampus(campusId: string, reason: string | null = null) {
  const c = readCache()?.campuses.find((x) => x.id === campusId);
  await deleteCampusFn({ data: { id: campusId, reason, actor: actor() } });
  await refresh();
  if (!c) return;
  const u = readCache()?.universities.find((x) => x.id === c.universityId);
  logChange({ area: "universities", entityId: c.universityId, entityLabel: u?.name ?? c.universityId, action: "campus-delete", summary: `Deleted campus ${c.name}`, reason });
}

/** Reads an image file as a data URL (for logos and photos kept in this browser). */
export const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });

/** Logo uploads over this size are refused by the server. */
export const BIG_IMAGE_BYTES = LOGO_MAX_BYTES;

/* ── List page helpers ── */
export type UniversitiesSearch = { university?: string; add?: true };
/** Search params of /admin/universities: ?university=<id> (opens the drawer) and ?add=1 (opens "Add a university"). */
export function universitiesSearch(s: Record<string, unknown>): UniversitiesSearch {
  const out: UniversitiesSearch = {};
  if (typeof s["university"] === "string" && s["university"]) out.university = s["university"];
  if (s["add"] === true || s["add"] === "true" || s["add"] === "1" || s["add"] === 1) out.add = true;
  return out;
}

/** Cities that have at least one campus, A–Z. */
export const campusCities = (db: UniversityDb) => [...new Set(db.campuses.map((c) => c.city))].sort((a, b) => a.localeCompare(b));
