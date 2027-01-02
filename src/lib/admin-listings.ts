// Admin Listings. Data lives in Supabase (see src/lib/db/listings.ts: server functions on the
// service-role client, row mapping). This file keeps the exported types and pure helpers, plus a
// small client cache so the pages keep their synchronous API: `useListingDb()` reads the cache,
// and every action updates it at once, then saves through a server function (in order). The
// cache is loaded from the database on first use. Without Supabase env vars (tests, plain
// previews) it starts empty and works in memory only.
import { isFileNameAlt } from "@/lib/photo-alt";
import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { dbConfigured } from "@/lib/db/client";
import { uploadImage, validateImageFile } from "@/lib/db/uploads";
import { deleteAdminResource } from "@/lib/db/admin-deletion";
import {
  confirmListingFn,
  createListingFn,
  fetchAdminListings,
  hideLandlordListingsFn,
  saveListingFn,
  setListingFeaturedFn,
  setListingStatusFn,
  unlinkCampusFn,
  updateAvailabilityFn,
} from "@/lib/db/listings";
import { logChange } from "@/lib/admin-audit";
import { haversineKm, isValidLatLng, roundKm, type Campus } from "@/lib/admin-universities";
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
  description?: string | undefined;
  deposit?: "month" | number | undefined; // security deposit: one month's rent, K amount, or 0 for none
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
  videoUrl?: string | undefined; // YouTube tour, "" or missing for none
  rooms: ListingRoom[];
  amenities: string[];
  rules: string[];
  campuses: ListingCampus[];
  status: ListingStatus;
  createdAt: string; // ISO
  updatedAt: string; // ISO, bumped on every change
  publishedAt: string | null;
  /** Shown first in search on the featured card (listings.featured). Missing means not featured. */
  featured?: boolean;
};

export type ListingDb = { listings: Listing[] };

/* ── Labels ── */
export const homeTypes: HomeType[] = ["Hostel", "Boarding house", "Apartment"];
export const genderLabel: Record<ListingGender, string> = {
  mixed: "Mixed",
  male: "Men only",
  female: "Women only",
};
export const statusLabel: Record<ListingStatus, string> = {
  draft: "Draft",
  live: "Live",
  hidden: "Hidden",
};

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

export const suggestedAmenities = [
  "Wi-Fi",
  "Backup power",
  "Borehole water",
  "Security guard",
  "Washing machine",
  "Study room",
  "Parking",
  "Furnished",
  "Kitchen",
  "Garden",
];
export const suggestedRules = [
  "No smoking",
  "Quiet after 22:00",
  "Guests until 20:00",
  "No pets",
  "No parties",
  "Women only",
  "Men only",
];

/* ── Pure helpers (tested) ── */
export const STALE_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

export const daysSinceUpdate = (l: Pick<Listing, "updatedAt">, now = Date.now()) =>
  Math.floor((now - Date.parse(l.updatedAt)) / DAY);
/** Not updated for 30 days or more. Drafts count too: they're probably forgotten. */
export const isStale = (l: Pick<Listing, "updatedAt">, now = Date.now()) =>
  daysSinceUpdate(l, now) >= STALE_DAYS;

export const totalAvailable = (l: Pick<Listing, "rooms">) =>
  l.rooms.reduce((t, r) => t + r.available, 0);
export const coverPhoto = (l: Pick<Listing, "photos" | "coverPhotoId">) =>
  l.photos.find((p) => p.id === l.coverPhotoId) ?? l.photos[0] ?? null;
export const priceRange = (l: Pick<Listing, "rooms">) => {
  const prices = l.rooms.map((r) => r.price).filter((p) => p > 0);
  return prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null;
};
export const availableFromLabel = (iso: string, now = Date.now()) =>
  !iso || Date.parse(iso) <= now
    ? "Available now"
    : `From ${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;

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
  const linked = campuses
    ? l.campuses.filter((c) => campuses.some((x) => x.id === c.campusId))
    : l.campuses;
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
export function computedDistance(
  l: Pick<Listing, "lat" | "lng">,
  campus: Pick<Campus, "lat" | "lng">,
): number | null {
  const at = { lat: l.lat ?? NaN, lng: l.lng ?? NaN };
  return isValidLatLng(at) ? roundKm(haversineKm(at, campus)) : null;
}

/** Default "nearby" radius for auto-linking campuses, in km. */
export const NEARBY_KM = 5;

/**
 * Pure: links every campus within `radiusKm` of the listing's map location, with the straight-line
 * distance. Campuses already linked keep their entry (a typed distance stays); others are added.
 */
export function autoLinkCampuses(l: Listing, campuses: Campus[], radiusKm = NEARBY_KM): Listing {
  const have = new Set(l.campuses.map((c) => c.campusId));
  const added: ListingCampus[] = [];
  for (const c of campuses) {
    if (have.has(c.id)) continue;
    const d = computedDistance(l, c);
    if (d !== null && d <= radiusKm) added.push({ campusId: c.id, distanceKm: d, manual: false });
  }
  return withComputedDistances(
    { ...l, campuses: [...l.campuses, ...added].sort((a, b) => a.distanceKm - b.distanceKm) },
    campuses,
  );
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
export function setRoomAvailability(
  l: Listing,
  roomId: string,
  available: number,
  now = new Date().toISOString(),
): Listing {
  const n = Math.max(0, Math.floor(Number.isFinite(available) ? available : 0));
  const room = l.rooms.find((r) => r.id === roomId);
  if (!room || room.available === n) return l;
  return {
    ...l,
    updatedAt: now,
    rooms: l.rooms.map((r) => (r.id === roomId ? { ...r, available: n } : r)),
  };
}

/** Which statuses a listing can move to from here. */
export const nextStatuses = (s: ListingStatus): ListingStatus[] =>
  s === "draft" ? ["live"] : s === "live" ? ["hidden"] : ["live", "draft"];

/** Short list of which parts changed, for the audit log. */
export function changedParts(a: Listing, b: Listing): string[] {
  const parts: [string, (l: Listing) => unknown][] = [
    ["name", (l) => l.title],
    ["area or city", (l) => [l.area, l.city]],
    ["gender", (l) => l.gender],
    ["home type", (l) => l.homeType],
    ["landlord", (l) => l.landlordId],
    ["description", (l) => l.description],
    ["map location", (l) => [l.lat, l.lng]],
    ["photos", (l) => [l.photos, l.coverPhotoId]],
    ["video tour", (l) => l.videoUrl ?? ""],
    ["rooms", (l) => l.rooms],
    ["amenities", (l) => l.amenities],
    ["house rules", (l) => l.rules],
    ["nearby campuses", (l) => l.campuses],
  ];
  return parts
    .filter(([, f]) => JSON.stringify(f(a)) !== JSON.stringify(f(b)))
    .map(([name]) => name);
}

/* ── Client cache ── */
let state: ListingDb = { listings: [] };
let loadStarted = false;
const subs = new Set<() => void>();
const publish = (next: ListingDb) => {
  state = next;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

/** Replaces one listing in the cache (or adds it). */
const putListing = (l: Listing) =>
  publish({
    listings: state.listings.some((x) => x.id === l.id)
      ? state.listings.map((x) => (x.id === l.id ? l : x))
      : [l, ...state.listings],
  });

async function reload() {
  try {
    publish({ listings: await fetchAdminListings() });
  } catch (e) {
    console.error("Could not load listings", e);
    toast.error("Could not load listings");
  }
}

// Saves run one after another, so "save, then go live" always reaches the database in that order.
let queue: Promise<unknown> = Promise.resolve();
function persist<T>(job: () => Promise<T>, onDone?: (r: T) => void): Promise<boolean> {
  if (!dbConfigured) return Promise.resolve(true);
  const pending = queue.then(job).then(
    (r) => {
      onDone?.(r);
      return true;
    },
    async (e) => {
      console.error("Saving listing failed", e);
      toast.error("Could not save to the database. Showing what is stored.");
      await reload();
      return false;
    },
  );
  queue = pending;
  return pending;
}

export const useListingDb = (): ListingDb => {
  useEffect(() => {
    if (dbConfigured && !loadStarted) {
      loadStarted = true;
      void reload();
    }
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
};
export const readListingDb = (): ListingDb => state;
/** Back to the stored data (the database, or empty without one). */
export const resetListingDb = () => {
  if (dbConfigured) void reload();
  else publish({ listings: [] });
};
/** Test only: replaces the cache with fixture data. Never called by app code. */
export const seedListingDbForTests = (db: ListingDb) => publish(db);

export const listingById = (db: ListingDb, id: string) =>
  db.listings.find((l) => l.id === id) ?? null;
export const listingsUsingCampus = (db: ListingDb, campusId: string) =>
  db.listings.filter((l) => l.campuses.some((c) => c.campusId === campusId));
export const listingsOfLandlord = (db: ListingDb, landlordId: string) =>
  db.listings.filter((l) => l.landlordId === landlordId);

const log = (
  l: Pick<Listing, "id" | "title">,
  action: string,
  summary: string,
  reason: string | null = null,
) =>
  logChange({
    area: "listings",
    entityId: l.id,
    entityLabel: l.title || "Untitled listing",
    action,
    summary,
    reason,
  });

/** A client-side id for new photos and rooms (ids are text in the database). */
export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Copies a room type without reusing its database identity or photo identities. */
export function duplicateRoom(room: ListingRoom): ListingRoom {
  return {
    ...room,
    id: newId("room"),
    photos: room.photos.map((photo) => ({ ...photo, id: newId("ph") })),
  };
}

/* ── Actions (each writes to the audit log, area "listings") ── */
export type ListingBasics = Pick<
  Listing,
  "title" | "area" | "city" | "gender" | "homeType" | "landlordId"
>;

/** Creates a draft from the basics and returns its id. */
export function createListing(
  basics: ListingBasics,
  at: { lat: number; lng: number } | null = null,
  campuses: Campus[] = [],
): string {
  const now = new Date().toISOString();
  const slug =
    basics.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "listing";
  let id = slug;
  for (let i = 2; state.listings.some((l) => l.id === id); i++) id = `${slug}-${i}`;
  const l0: Listing = {
    ...basics,
    title: basics.title.trim(),
    area: basics.area.trim(),
    city: basics.city.trim(),
    id,
    description: "",
    lat: at?.lat ?? null,
    lng: at?.lng ?? null,
    photos: [],
    coverPhotoId: null,
    rooms: [],
    amenities: [],
    rules: [],
    campuses: [],
    status: "draft",
    createdAt: now,
    updatedAt: now,
    publishedAt: null,
  };
  const l = at ? autoLinkCampuses(l0, campuses) : l0;
  putListing(l);
  persist(() => createListingFn({ data: { listing: l } }), putListing);
  log(l, "create", "Created as a draft");
  return id;
}

/** Saves an edited listing. Recomputes automatic distances. Status is changed with `setListingStatus`. */
function commitListing(
  next: Listing,
  campuses: Campus[],
): { changed: boolean; saved: Promise<boolean> } {
  const i = state.listings.findIndex((l) => l.id === next.id);
  if (i < 0) return { changed: false, saved: Promise.resolve(false) };
  const before = state.listings[i]!;
  const merged = withComputedDistances(
    {
      ...next,
      status: before.status,
      publishedAt: before.publishedAt,
      createdAt: before.createdAt,
    },
    campuses,
  );
  const parts = changedParts(before, merged);
  if (!parts.length) return { changed: false, saved: Promise.resolve(true) };
  const saved = { ...merged, updatedAt: new Date().toISOString() };
  putListing(saved);
  // Photos are already in Storage (see `addPhotoFiles`), so only URLs reach the server.
  const persisted = persist(
    () => saveListingFn({ data: { listing: saved, changed: parts } }),
    putListing,
  );
  log(merged, "update", `Changed ${parts.join(", ")}`);
  return { changed: true, saved: persisted };
}

/** Saves an edited listing. Recomputes automatic distances. Status is changed with `setListingStatus`. */
export function saveListing(next: Listing, campuses: Campus[]): boolean {
  return commitListing(next, campuses).changed;
}

/** Persists one uploaded photo without committing other unsaved editor changes. */
export async function saveUploadedListingPhoto(
  listingId: string,
  photo: ListingPhoto,
  campuses: Campus[],
): Promise<boolean> {
  const current = listingById(readListingDb(), listingId);
  if (!current) return false;
  if (current.photos.some((existing) => existing.id === photo.id)) return true;
  const result = commitListing({ ...current, photos: [...current.photos, photo] }, campuses);
  return result.saved;
}

/** Moves between draft, live and hidden. Going live is checked first; returns the problems if it can't. */
export function setListingStatus(
  id: string,
  status: ListingStatus,
  campuses: Campus[],
  reason: string | null = null,
): string[] {
  const l = listingById(state, id);
  if (!l) return ["Listing not found"];
  if (l.status === status) return [];
  if (status === "live") {
    const problems = goLiveProblems(l, campuses);
    if (problems.length) return problems;
  }
  const now = new Date().toISOString();
  putListing({
    ...l,
    status,
    updatedAt: now,
    publishedAt: status === "live" ? (l.publishedAt ?? now) : l.publishedAt,
  });
  persist(
    () => setListingStatusFn({ data: { id, status, reason } }),
    (r) => {
      if (r.listing) putListing(r.listing);
      if (r.problems.length) toast.error(r.problems.join(". "));
    },
  );
  log(l, "status", `${statusLabel[l.status]} → ${statusLabel[status]}`, reason);
  return [];
}

/** Features a home in search (first, on the larger card), or stops featuring it. */
export function setListingFeatured(id: string, featured: boolean) {
  const l = listingById(state, id);
  if (!l || !!l.featured === featured) return;
  putListing({ ...l, featured });
  persist(
    () => setListingFeaturedFn({ data: { id, featured } }),
    (r) => {
      if (r) putListing(r);
    },
  );
  log(l, "featured", featured ? "Featured in search" : "No longer featured");
}

/** Turn a listing's featured spot in search on or off, with the same message wherever it's done. */
export function toggleFeatured(l: Listing) {
  const next = !l.featured;
  setListingFeatured(l.id, next);
  toast.success(
    next
      ? l.status === "live"
        ? "Featured. It now shows first in search."
        : "Featured. It shows first in search once it's live."
      : "No longer featured.",
  );
}

/** Quick edit from the table: how many of one room type are free. */
export function updateAvailability(listingId: string, roomId: string, available: number) {
  const before = listingById(state, listingId);
  if (!before) return;
  const after = setRoomAvailability(before, roomId, available);
  if (after === before) return;
  putListing(after);
  const room = after.rooms.find((r) => r.id === roomId)!;
  const was = before.rooms.find((r) => r.id === roomId)!.available;
  persist(() => updateAvailabilityFn({ data: { listingId, roomId, available: room.available } }));
  log(after, "availability", `${room.name}: ${was} → ${room.available} free`);
}

/** Marks a listing as checked and still correct, without changing anything else. */
export function confirmUpToDate(listingId: string) {
  const l = listingById(state, listingId);
  if (!l) return;
  putListing({ ...l, updatedAt: new Date().toISOString() });
  persist(() => confirmListingFn({ data: { id: listingId } }));
  log(l, "confirm", "Checked with the landlord: still correct");
}

/** Permanently deletes a listing after the emailed code and typed confirmation are validated. */
export async function deleteListing(
  id: string,
  challengeId: string,
  code: string,
  confirmation: string,
) {
  await deleteAdminResource({
    targetType: "listing",
    targetId: id,
    challengeId,
    code,
    confirmation,
  });
  publish({ listings: state.listings.filter((x) => x.id !== id) });
}

/** Before deleting a campus: removes it from every listing that uses it. Returns how many changed. */
export function unlinkCampus(
  campusId: string,
  campusName: string,
  reason: string | null = null,
): number {
  const now = new Date().toISOString();
  const hit = listingsUsingCampus(state, campusId);
  if (!hit.length) return 0;
  publish({
    listings: state.listings.map((l) =>
      hit.includes(l)
        ? { ...l, campuses: l.campuses.filter((c) => c.campusId !== campusId), updatedAt: now }
        : l,
    ),
  });
  persist(() => unlinkCampusFn({ data: { campusId, reason } }));
  hit.forEach((l) =>
    log(l, "campus-unlink", `Unlinked campus ${campusName} (campus deleted)`, reason),
  );
  return hit.length;
}

/** When a landlord is deactivated: hides their live listings. Returns how many. */
export function hideListingsOfLandlord(landlordId: string, reason: string): number {
  const now = new Date().toISOString();
  const hit = listingsOfLandlord(state, landlordId).filter((l) => l.status === "live");
  if (!hit.length) return 0;
  publish({
    listings: state.listings.map((l) =>
      hit.includes(l) ? { ...l, status: "hidden" as const, updatedAt: now } : l,
    ),
  });
  persist(() => hideLandlordListingsFn({ data: { landlordId, reason } }));
  hit.forEach((l) => log(l, "status", "Live → Hidden (landlord deactivated)", reason));
  return hit.length;
}

/* ── List page helpers (search params, filters, messages) ── */
const flag = (v: unknown) => v === true || v === "true" || v === "1" || v === 1;

export type ListingsSearch = { status?: ListingStatus; listing?: string; add?: true };
/** Search params of /admin/listings: ?status=, ?listing=<id> (opens the drawer) and ?add=1 (opens "Add a listing"). */
export function listingsSearch(s: Record<string, unknown>): ListingsSearch {
  const out: ListingsSearch = {};
  if (s["status"] === "live" || s["status"] === "hidden" || s["status"] === "draft")
    out.status = s["status"];
  if (typeof s["listing"] === "string" && s["listing"]) out.listing = s["listing"];
  if (flag(s["add"])) out.add = true;
  return out;
}

export type ListingSort = "oldest-update" | "newest-update" | "name" | "most-free";
export function sortListings(rows: Listing[], sort: ListingSort): Listing[] {
  return [...rows].sort((a, b) => {
    if (sort === "newest-update") return b.updatedAt.localeCompare(a.updatedAt);
    if (sort === "name") return a.title.localeCompare(b.title);
    if (sort === "most-free")
      return totalAvailable(b) - totalAvailable(a) || a.title.localeCompare(b.title);
    return a.updatedAt.localeCompare(b.updatedAt); // oldest update first: those need checking
  });
}

/** Rooms whose free count differs between the listing and `counts` (room id → count). */
export const availabilityChanges = (l: Pick<Listing, "rooms">, counts: Record<string, number>) =>
  l.rooms
    .filter(
      (r) => counts[r.id] !== undefined && Math.max(0, Math.floor(counts[r.id]!)) !== r.available,
    )
    .map((r) => ({ roomId: r.id, available: Math.max(0, Math.floor(counts[r.id]!)) }));

/** A friendly WhatsApp message to check a listing is still right. */
export function checkInText(landlordName: string, listingTitle: string, from: string) {
  return `Hi ${landlordName.split(" ")[0]}, it's ${from.split(" ")[0]} from Instay Homes. Quick check on ${listingTitle}: are the prices and free rooms on the site still right? Reply here with any changes and we'll update it.`;
}

/** Reads a file as a data URL. Only used when no database is configured (in-memory); never sent to a server. */
const toDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });

/**
 * Validates, downscales and uploads picked image files straight to Storage concurrently.
 * Returns the photos that worked and a readable message per file that did not.
 */
export async function addPhotoFiles(
  files: File[],
  listingId: string | null,
  onUploaded?: (photo: ListingPhoto) => void | Promise<void>,
): Promise<{ photos: ListingPhoto[]; errors: string[] }> {
  const results = await Promise.all(
    files.map(async (f) => {
      // A file name like "WhatsApp Image 2026…" says nothing: leave the description empty so the
      // form asks for one (the site describes the photo from the listing until then).
      const name = f.name.replace(/\.[^.]+$/, "");
      const alt = isFileNameAlt(name) ? "" : name;
      let photo: ListingPhoto;
      try {
        const problem = validateImageFile(f, "photo");
        if (problem) throw new Error(problem);
        const src = dbConfigured
          ? await uploadImage(f, "photo", { kind: "listing", listingId })
          : await toDataUrl(f);
        photo = { id: newId("ph"), src, alt };
      } catch (e) {
        return {
          photo: null,
          error: e instanceof Error ? e.message : `${f.name}: could not upload.`,
        };
      }
      try {
        await onUploaded?.(photo);
        return { photo, error: null };
      } catch (e) {
        return {
          photo,
          error: e instanceof Error ? e.message : `${f.name}: could not save the uploaded photo.`,
        };
      }
    }),
  );
  return {
    photos: results.flatMap((result) => (result.photo ? [result.photo] : [])),
    errors: results.flatMap((result) => (result.error ? [result.error] : [])),
  };
}
