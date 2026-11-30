// DEMO admin data for Universities and campuses, shaped like the future tables
// (universities, campuses). Kept in this browser only. When the database is connected, swap
// `useUniversityDb` and the actions below for real queries; the pages only use what this
// file exports. Seeded from src/lib/universities.ts plus realistic campuses.
import { readJson, useJson, writeJson } from "@/lib/store";
import { universities as publicUniversities } from "@/lib/universities";
import { logChange } from "@/lib/admin-audit";

/* ── Table shapes ── */
export type AdminUniversity = {
  id: string;
  name: string;
  short: string;
  /** An image URL, or an uploaded image kept as a data URL. Empty for none. */
  logo: string;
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

export type UniversityDb = { universities: AdminUniversity[]; campuses: Campus[] };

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
    universities: publicUniversities.map((u) => ({ id: u.id, name: u.name, short: u.short, logo: u.logo, createdAt: SEEDED, updatedAt: SEEDED })),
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

/* ── Store ── */
const KEY = "instayhomes-admin-universities-demo";
export const useUniversityDb = () => useJson<UniversityDb>(KEY, seedDb);
export const readUniversityDb = () => readJson<UniversityDb>(KEY, seedDb);
const save = (db: UniversityDb) => writeJson(KEY, db);
export const resetUniversityDb = () => writeJson(KEY, null);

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

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
const uniqueId = (base: string, taken: string[]) => {
  let id = base;
  for (let i = 2; taken.includes(id); i++) id = `${base}-${i}`;
  return id;
};

/* ── Actions (each writes to the audit log, area "universities") ── */
export type UniversityInput = { name: string; short: string; logo: string };

export function createUniversity(input: UniversityInput): string {
  const db = readUniversityDb();
  const now = new Date().toISOString();
  const id = uniqueId(slugify(input.short || input.name), [...db.universities.map((u) => u.id), "new"]);
  const u: AdminUniversity = { id, name: input.name.trim(), short: input.short.trim(), logo: input.logo, createdAt: now, updatedAt: now };
  db.universities.push(u);
  save(db);
  logChange({ area: "universities", entityId: id, entityLabel: u.name, action: "create", summary: `Added ${u.name} (${u.short})` });
  return id;
}

export function updateUniversity(id: string, input: UniversityInput) {
  const db = readUniversityDb();
  const u = db.universities.find((x) => x.id === id);
  if (!u) return;
  const changed: string[] = [];
  if (u.name !== input.name.trim()) changed.push(`name to "${input.name.trim()}"`);
  if (u.short !== input.short.trim()) changed.push(`short name to "${input.short.trim()}"`);
  if (u.logo !== input.logo) changed.push("the logo");
  if (!changed.length) return;
  Object.assign(u, { name: input.name.trim(), short: input.short.trim(), logo: input.logo, updatedAt: new Date().toISOString() });
  save(db);
  logChange({ area: "universities", entityId: id, entityLabel: u.name, action: "update", summary: `Changed ${changed.join(", ")}` });
}

export type CampusInput = { name: string; city: string; lat: number; lng: number };

export function createCampus(universityId: string, input: CampusInput): string {
  const db = readUniversityDb();
  const now = new Date().toISOString();
  const id = uniqueId(`${universityId}-${slugify(input.name)}`, db.campuses.map((c) => c.id));
  db.campuses.push({ id, universityId, name: input.name.trim(), city: input.city.trim(), lat: input.lat, lng: input.lng, createdAt: now, updatedAt: now });
  const u = db.universities.find((x) => x.id === universityId);
  if (u) u.updatedAt = now;
  save(db);
  logChange({ area: "universities", entityId: universityId, entityLabel: u?.name ?? universityId, action: "campus-create", summary: `Added campus ${input.name.trim()} (${input.city.trim()})` });
  return id;
}

export function updateCampus(campusId: string, input: CampusInput) {
  const db = readUniversityDb();
  const c = db.campuses.find((x) => x.id === campusId);
  if (!c) return;
  const changed: string[] = [];
  if (c.name !== input.name.trim()) changed.push(`name to "${input.name.trim()}"`);
  if (c.city !== input.city.trim()) changed.push(`city to ${input.city.trim()}`);
  if (c.lat !== input.lat || c.lng !== input.lng) changed.push(`map location to ${input.lat}, ${input.lng}`);
  if (!changed.length) return;
  const before = c.name;
  const now = new Date().toISOString();
  Object.assign(c, { name: input.name.trim(), city: input.city.trim(), lat: input.lat, lng: input.lng, updatedAt: now });
  const u = db.universities.find((x) => x.id === c.universityId);
  if (u) u.updatedAt = now;
  save(db);
  logChange({ area: "universities", entityId: c.universityId, entityLabel: u?.name ?? c.universityId, action: "campus-update", summary: `Campus ${before}: changed ${changed.join(", ")}` });
}

/** Deletes the campus row only. Unlink it from listings first (see `unlinkCampus` in admin-listings). */
export function deleteCampus(campusId: string, reason: string | null = null) {
  const db = readUniversityDb();
  const c = db.campuses.find((x) => x.id === campusId);
  if (!c) return;
  db.campuses = db.campuses.filter((x) => x.id !== campusId);
  const u = db.universities.find((x) => x.id === c.universityId);
  if (u) u.updatedAt = new Date().toISOString();
  save(db);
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

/** Data URLs over this size make localStorage fill up fast. */
export const BIG_IMAGE_BYTES = 1024 * 1024;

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
