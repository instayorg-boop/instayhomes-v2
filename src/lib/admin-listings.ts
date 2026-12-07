// DEMO admin data for Listings, shaped like the future tables (listings, listing_photos,
// listing_rooms, room_photos, listing_campuses). Kept in this browser only, seeded from
// `adminListings` in admin-sample.ts. When the database is connected, swap `useListingDb` and
// the actions below for real queries; the pages only use what this file exports.
import { readJson, useJson, writeJson } from "@/lib/store";
import { adminListings } from "@/lib/admin-sample";
import { logChange } from "@/lib/admin-audit";
import { haversineKm, isValidLatLng, roundKm, seedUniversityDb, type Campus } from "@/lib/admin-universities";
import type { HomeType } from "@/lib/homes";

/* ── Table shapes ── */
export type ListingStatus = "draft" | "live" | "hidden";
export type ListingGender = "mixed" | "male" | "female";
export type { HomeType };

export type ListingPhoto = { id: string; src: string; alt: string };

export type ListingRoom = {
  id: string;
  name: string;
  price: number; // K per month
  deposit?: "month" | number | undefined; // one month's rent, or K (0 = none); unset = not given
  available: number; // how many of this room type are free
  availableFrom: string; // YYYY-MM-DD, or "" for "available now"
  photos: ListingPhoto[];
};

/** A link between a listing and a campus. `manual` means an admin typed the distance. */
export type ListingCampus = { campusId: string; distanceKm: number; manual: boolean };

export type Listing = {
  id: string;
  title: string;
  area: string;
  city: string;
  gender: ListingGender;
  homeType: HomeType;
  landlordId: string | null;
  description: string;
  lat: number | null;
  lng: number | null;
  photos: ListingPhoto[]; // in display order
  coverPhotoId: string | null; // falls back to the first photo
  rooms: ListingRoom[];
  amenities: string[];
  rules: string[];
  campuses: ListingCampus[];
  status: ListingStatus;
  createdAt: string; // ISO
  updatedAt: string; // ISO, bumped on every change
  publishedAt: string | null;
};

export type ListingDb = { listings: Listing[] };

/* ── Labels ── */
export const homeTypes: HomeType[] = ["Hostel", "Boarding house", "Apartment"];
export const genderLabel: Record<ListingGender, string> = { mixed: "Mixed", male: "Men only", female: "Women only" };
export const statusLabel: Record<ListingStatus, string> = { draft: "Draft", live: "Live", hidden: "Hidden" };

/** The steps of "Add a listing". Step 1 is /admin/listings/new; the rest are /admin/listings/$id?step=... */
export const listingSteps = [
  { id: "basics", label: "Basics" },
  { id: "location", label: "Map location" },
  { id: "photos", label: "Photos" },
  { id: "rooms", label: "Rooms" },
  { id: "details", label: "Amenities and rules" },
  { id: "campuses", label: "Nearby campuses" },
  { id: "review", label: "Check and go live" },
] as const;
export type ListingStep = (typeof listingSteps)[number]["id"];
export const isListingStep = (s: unknown): s is ListingStep => listingSteps.some((x) => x.id === s);

export const suggestedAmenities = ["Wi-Fi", "Backup power", "Borehole water", "Security guard", "Washing machine", "Study room", "Parking", "Furnished", "Kitchen", "Garden"];
export const suggestedRules = ["No smoking", "Quiet after 22:00", "Guests until 20:00", "No pets", "No parties", "Women only", "Men only"];

/* ── Pure helpers (tested) ── */
export const STALE_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

export const daysSinceUpdate = (l: Pick<Listing, "updatedAt">, now = Date.now()) => Math.floor((now - Date.parse(l.updatedAt)) / DAY);
/** Not updated for 30 days or more. Drafts count too: they're probably forgotten. */
export const isStale = (l: Pick<Listing, "updatedAt">, now = Date.now()) => daysSinceUpdate(l, now) >= STALE_DAYS;

export const totalAvailable = (l: Pick<Listing, "rooms">) => l.rooms.reduce((t, r) => t + r.available, 0);
export const coverPhoto = (l: Pick<Listing, "photos" | "coverPhotoId">) => l.photos.find((p) => p.id === l.coverPhotoId) ?? l.photos[0] ?? null;
export const priceRange = (l: Pick<Listing, "rooms">) => {
  const prices = l.rooms.map((r) => r.price).filter((p) => p > 0);
  return prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null;
};
export const availableFromLabel = (iso: string, now = Date.now()) =>
  !iso || Date.parse(iso) <= now ? "Available now" : `From ${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;

/** What's stopping the listing going live. Empty means it can go live. */
export function goLiveProblems(l: Listing, campuses: Pick<Campus, "id">[] | null = null): string[] {
  const p: string[] = [];
  if (!l.title.trim()) p.push("Give the listing a name");
  if (!l.landlordId) p.push("Pick a landlord");
  if (l.photos.length === 0) p.push("Add at least one photo");
  if (l.rooms.length === 0) p.push("Add at least one room");
  l.rooms.forEach((r, i) => {
    if (!r.name.trim()) p.push(`Room ${i + 1} needs a name`);
    if (!(r.price > 0)) p.push(`Set a price for ${r.name.trim() || `room ${i + 1}`}`);
  });
  const linked = campuses ? l.campuses.filter((c) => campuses.some((x) => x.id === c.campusId)) : l.campuses;
  if (linked.length === 0) p.push("Link at least one nearby campus");
  return p;
}

/** Moves item `from` to position `to` (for photo reordering). */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it!);
  return next;
}

/** Straight-line distance from the listing to a campus, or null without a map location. */
export function computedDistance(l: Pick<Listing, "lat" | "lng">, campus: Pick<Campus, "lat" | "lng">): number | null {
  const at = { lat: l.lat ?? NaN, lng: l.lng ?? NaN };
  return isValidLatLng(at) ? roundKm(haversineKm(at, campus)) : null;
}

/** Recomputes every distance the admin didn't type in, e.g. after the map location changed. */
export function withComputedDistances(l: Listing, campuses: Campus[]): Listing {
  return {
    ...l,
    campuses: l.campuses.map((lc) => {
      if (lc.manual) return lc;
      const c = campuses.find((x) => x.id === lc.campusId);
      const d = c ? computedDistance(l, c) : null;
      return d === null ? lc : { ...lc, distanceKm: d };
    }),
  };
}

/** Pure: sets how many of one room type are free. Clamps to whole numbers of 0 or more. */
export function setRoomAvailability(l: Listing, roomId: string, available: number, now = new Date().toISOString()): Listing {
  const n = Math.max(0, Math.floor(Number.isFinite(available) ? available : 0));
  const room = l.rooms.find((r) => r.id === roomId);
  if (!room || room.available === n) return l;
  return { ...l, updatedAt: now, rooms: l.rooms.map((r) => (r.id === roomId ? { ...r, available: n } : r)) };
}

/** Which statuses a listing can move to from here. */
export const nextStatuses = (s: ListingStatus): ListingStatus[] => (s === "draft" ? ["live"] : s === "live" ? ["hidden"] : ["live", "draft"]);

/** Short list of which parts changed, for the audit log. */
export function changedParts(a: Listing, b: Listing): string[] {
  const parts: [string, (l: Listing) => unknown][] = [
    ["name", (l) => l.title], ["area or city", (l) => [l.area, l.city]], ["gender", (l) => l.gender], ["home type", (l) => l.homeType],
    ["landlord", (l) => l.landlordId], ["description", (l) => l.description], ["map location", (l) => [l.lat, l.lng]],
    ["photos", (l) => [l.photos, l.coverPhotoId]], ["rooms", (l) => l.rooms], ["amenities", (l) => l.amenities],
    ["house rules", (l) => l.rules], ["nearby campuses", (l) => l.campuses],
  ];
  return parts.filter(([, f]) => JSON.stringify(f(a)) !== JSON.stringify(f(b))).map(([name]) => name);
}

/* ── Sample rows (from admin-sample.ts) ── */
const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;
const pool = [
  "photo-1505693416388-ac5ce068fe85", "photo-1560185893-a55cbc8c57e8", "photo-1522771739844-6a9f6d5f14af",
  "photo-1616594039964-ae9021a400a0", "photo-1590490360182-c33d57733427", "photo-1618773928121-c32242e63f39",
];
const extra = ["photo-1556909114-f6e7ad7d3136", "photo-1584622650111-993a426fbf0a"]; // kitchen, bathroom

const landlordIdByName: Record<string, string> = { "Daniel Mwale": "ll-daniel", "Grace Banda": "ll-grace", "Peter Chanda": "ll-peter", "Ruth Phiri": "ll-ruth" };
const seedExtra: Record<string, Pick<Listing, "lat" | "lng" | "homeType" | "updatedAt" | "createdAt" | "description"> & { campuses: ListingCampus[]; noPhotos?: boolean }> = {
  "kabulonga-house": { lat: -15.4195, lng: 28.3420, homeType: "Boarding house", createdAt: "2026-08-14T09:00:00Z", updatedAt: "2026-11-21T10:00:00Z", description: "A quiet shared house on a tarred road, a short bus ride from UNZA.",
    campuses: [{ campusId: "unza-great-east-road", distanceKm: 3.1, manual: false }, { campusId: "unza-ridgeway", distanceKm: 3.5, manual: false }] },
  "rhodes-park-flat": { lat: -15.4090, lng: 28.3010, homeType: "Apartment", createdAt: "2026-09-03T09:00:00Z", updatedAt: "2026-10-20T12:00:00Z", description: "A women-only flat with a study room, walking distance to UNILUS.",
    campuses: [{ campusId: "unilus-main", distanceKm: 0.8, manual: true }] },
  "riverside-rooms": { lat: -12.8150, lng: 28.2290, homeType: "Hostel", createdAt: "2026-10-04T09:00:00Z", updatedAt: "2026-10-12T15:00:00Z", description: "Ensuite rooms for men near CBU's Riverside campus.",
    campuses: [{ campusId: "cbu-riverside", distanceKm: 1.9, manual: false }] },
  "chalala-annex": { lat: -15.4640, lng: 28.3630, homeType: "Boarding house", createdAt: "2026-11-18T09:00:00Z", updatedAt: "2026-11-26T09:00:00Z", description: "",
    campuses: [{ campusId: "cavendish-longacres", distanceKm: 7.4, manual: false }], noPhotos: true },
};
const fromMap: Record<string, string> = { Now: "", "15 Jan": "2027-01-15", "1 Feb": "2027-02-01", "1 Mar": "2027-03-01", "1 Apr": "2027-04-01" };
const genderMap = { Male: "male", Female: "female", Mixed: "mixed" } as const;

function seed(): ListingDb {
  return {
    listings: adminListings.map((s) => withComputedDistances(seedOne(s), seedUniversityDb.campuses)),
  };
}

function seedOne(s: (typeof adminListings)[number]): Listing {
      const x = seedExtra[s.id];
      const photos: ListingPhoto[] = x?.noPhotos ? [] : [
        { id: `${s.id}-p1`, src: s.image, alt: `${s.title}, outside` },
        ...extra.map((e, i) => ({ id: `${s.id}-p${i + 2}`, src: img(e), alt: i === 0 ? "Kitchen" : "Bathroom" })),
      ];
      return {
        id: s.id, title: s.title, area: s.area, city: s.city, gender: genderMap[s.gender], homeType: x?.homeType ?? "Boarding house",
        landlordId: landlordIdByName[s.landlord] ?? null, description: x?.description ?? "", lat: x?.lat ?? null, lng: x?.lng ?? null,
        photos, coverPhotoId: photos[0]?.id ?? null,
        rooms: s.rooms.map((r) => ({
          id: r.id, name: r.name, price: r.price, available: r.available, availableFrom: fromMap[r.availableFrom] ?? "",
          photos: Array.from({ length: r.photos }, (_, i) => ({ id: `${s.id}-${r.id}-p${i + 1}`, src: img(pool[i % pool.length]!), alt: `${r.name} room` })),
        })),
        amenities: [...s.amenities], rules: [...s.rules], campuses: x?.campuses ?? [], status: s.status,
        createdAt: x?.createdAt ?? "2026-08-01T09:00:00Z", updatedAt: x?.updatedAt ?? "2026-08-01T09:00:00Z",
        publishedAt: s.status === "draft" ? null : x?.createdAt ?? "2026-08-01T09:00:00Z",
      };
}

const seedDb = seed();

/* ── Store ── */
const KEY = "instayhomes-admin-listings-demo";
export const useListingDb = () => useJson<ListingDb>(KEY, seedDb);
export const readListingDb = () => readJson<ListingDb>(KEY, seedDb);
const save = (db: ListingDb) => writeJson(KEY, db);
export const resetListingDb = () => writeJson(KEY, null);

export const listingById = (db: ListingDb, id: string) => db.listings.find((l) => l.id === id) ?? null;
export const listingsUsingCampus = (db: ListingDb, campusId: string) => db.listings.filter((l) => l.campuses.some((c) => c.campusId === campusId));
export const listingsOfLandlord = (db: ListingDb, landlordId: string) => db.listings.filter((l) => l.landlordId === landlordId);

const log = (l: Pick<Listing, "id" | "title">, action: string, summary: string, reason: string | null = null) =>
  logChange({ area: "listings", entityId: l.id, entityLabel: l.title || "Untitled listing", action, summary, reason });

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ── Actions (each writes to the audit log, area "listings") ── */
export type ListingBasics = Pick<Listing, "title" | "area" | "city" | "gender" | "homeType" | "landlordId">;

/** Creates a draft from the basics and returns its id. */
export function createListing(basics: ListingBasics): string {
  const db = readListingDb();
  const now = new Date().toISOString();
  const slug = basics.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "listing";
  let id = slug;
  for (let i = 2; db.listings.some((l) => l.id === id); i++) id = `${slug}-${i}`;
  const l: Listing = {
    ...basics, title: basics.title.trim(), area: basics.area.trim(), city: basics.city.trim(), id, description: "", lat: null, lng: null,
    photos: [], coverPhotoId: null, rooms: [], amenities: [], rules: [], campuses: [], status: "draft", createdAt: now, updatedAt: now, publishedAt: null,
  };
  db.listings.push(l);
  save(db);
  log(l, "create", "Created as a draft");
  return id;
}

/** Saves an edited listing. Recomputes automatic distances. Status is changed with `setListingStatus`. */
export function saveListing(next: Listing, campuses: Campus[]): boolean {
  const db = readListingDb();
  const i = db.listings.findIndex((l) => l.id === next.id);
  if (i < 0) return false;
  const before = db.listings[i]!;
  const merged = withComputedDistances({ ...next, status: before.status, publishedAt: before.publishedAt, createdAt: before.createdAt }, campuses);
  const parts = changedParts(before, merged);
  if (!parts.length) return false;
  db.listings[i] = { ...merged, updatedAt: new Date().toISOString() };
  save(db);
  log(merged, "update", `Changed ${parts.join(", ")}`);
  return true;
}

/** Moves between draft, live and hidden. Going live is checked first; returns the problems if it can't. */
export function setListingStatus(id: string, status: ListingStatus, campuses: Campus[], reason: string | null = null): string[] {
  const db = readListingDb();
  const l = listingById(db, id);
  if (!l) return ["Listing not found"];
  if (l.status === status) return [];
  if (status === "live") {
    const problems = goLiveProblems(l, campuses);
    if (problems.length) return problems;
  }
  const now = new Date().toISOString();
  const from = l.status;
  Object.assign(l, { status, updatedAt: now, publishedAt: status === "live" ? l.publishedAt ?? now : l.publishedAt });
  save(db);
  log(l, "status", `${statusLabel[from]} → ${statusLabel[status]}`, reason);
  return [];
}

/** Quick edit from the table: how many of one room type are free. */
export function updateAvailability(listingId: string, roomId: string, available: number) {
  const db = readListingDb();
  const i = db.listings.findIndex((l) => l.id === listingId);
  if (i < 0) return;
  const before = db.listings[i]!;
  const after = setRoomAvailability(before, roomId, available);
  if (after === before) return;
  db.listings[i] = after;
  save(db);
  const room = after.rooms.find((r) => r.id === roomId)!;
  const was = before.rooms.find((r) => r.id === roomId)!.available;
  log(after, "availability", `${room.name}: ${was} → ${room.available} free`);
}

/** Marks a listing as checked and still correct, without changing anything else. */
export function confirmUpToDate(listingId: string) {
  const db = readListingDb();
  const l = listingById(db, listingId);
  if (!l) return;
  l.updatedAt = new Date().toISOString();
  save(db);
  log(l, "confirm", "Checked with the landlord: still correct");
}

/** Before deleting a campus: removes it from every listing that uses it. Returns how many changed. */
export function unlinkCampus(campusId: string, campusName: string, reason: string | null = null): number {
  const db = readListingDb();
  const now = new Date().toISOString();
  const hit = listingsUsingCampus(db, campusId);
  hit.forEach((l) => {
    l.campuses = l.campuses.filter((c) => c.campusId !== campusId);
    l.updatedAt = now;
    log(l, "campus-unlink", `Unlinked campus ${campusName} (campus deleted)`, reason);
  });
  if (hit.length) save(db);
  return hit.length;
}

/** When a landlord is deactivated: hides their live listings. Returns how many. */
export function hideListingsOfLandlord(landlordId: string, reason: string): number {
  const db = readListingDb();
  const now = new Date().toISOString();
  const hit = listingsOfLandlord(db, landlordId).filter((l) => l.status === "live");
  hit.forEach((l) => {
    Object.assign(l, { status: "hidden", updatedAt: now });
    log(l, "status", "Live → Hidden (landlord deactivated)", reason);
  });
  if (hit.length) save(db);
  return hit.length;
}

/* ── List page helpers (search params, filters, messages) ── */
const flag = (v: unknown) => v === true || v === "true" || v === "1" || v === 1;

export type ListingsSearch = { status?: ListingStatus; listing?: string; add?: true };
/** Search params of /admin/listings: ?status=, ?listing=<id> (opens the drawer) and ?add=1 (opens "Add a listing"). */
export function listingsSearch(s: Record<string, unknown>): ListingsSearch {
  const out: ListingsSearch = {};
  if (s["status"] === "live" || s["status"] === "hidden" || s["status"] === "draft") out.status = s["status"];
  if (typeof s["listing"] === "string" && s["listing"]) out.listing = s["listing"];
  if (flag(s["add"])) out.add = true;
  return out;
}

export type ListingSort = "oldest-update" | "newest-update" | "name" | "most-free";
export function sortListings(rows: Listing[], sort: ListingSort): Listing[] {
  return [...rows].sort((a, b) => {
    if (sort === "newest-update") return b.updatedAt.localeCompare(a.updatedAt);
    if (sort === "name") return a.title.localeCompare(b.title);
    if (sort === "most-free") return totalAvailable(b) - totalAvailable(a) || a.title.localeCompare(b.title);
    return a.updatedAt.localeCompare(b.updatedAt); // oldest update first: those need checking
  });
}

/** Rooms whose free count differs between the listing and `counts` (room id → count). */
export const availabilityChanges = (l: Pick<Listing, "rooms">, counts: Record<string, number>) =>
  l.rooms.filter((r) => counts[r.id] !== undefined && Math.max(0, Math.floor(counts[r.id]!)) !== r.available).map((r) => ({ roomId: r.id, available: Math.max(0, Math.floor(counts[r.id]!)) }));

/** A friendly WhatsApp message to check a listing is still right. */
export function checkInText(landlordName: string, listingTitle: string, from: string) {
  return `Hi ${landlordName.split(" ")[0]}, it's ${from.split(" ")[0]} from Instayhomes. Quick check on ${listingTitle}: are the prices and free rooms on the site still right? Reply here with any changes and we'll update it.`;
}
