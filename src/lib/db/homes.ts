// Student-facing homes from the database (public read of status='live' listings through RLS).
// Landlord contact details are NOT readable by the browser client (service role only), so they
// come from the getLandlordContact server function, one home at a time.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/lib/db/client";
import type { Gender, Home, HomeType, Photo, Room } from "@/lib/homes";
import { photoAlt } from "@/lib/photo-alt";

export type HomeQuery = {
  universityId?: string | undefined;
  city?: string | undefined;
  gender?: Gender | undefined;
  types?: HomeType[] | undefined;
  /** Kwacha per month: keeps homes with at least one room inside the range. */
  min?: number | undefined;
  max?: number | undefined;
  /** Free text over title, area and city. */
  q?: string | undefined;
};

// Every listing column the pages use, and deliberately not lat/lng: this query runs in the
// browser too, so the exact position would reach anyone who opens the developer tools. The
// rounded position comes from getApproxGeo, on the server.
export const SELECT = `
  id, title, short_title, area, city, gender, home_type, description, cover_photo_id, amenities,
  rules, deposit, min_stay, bills, video_url, status, published_at, landlord_verified,
  listing_photos(id, src, alt, position),
  listing_rooms(*, room_photos(id, src, alt, position)),
  listing_campuses(distance_km, campuses(id, name, university_id, active))
` as const;

type Row = NonNullable<Awaited<ReturnType<typeof runQuery>>["data"]>[number];

const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;
/** Maps photo rows, describing the ones saved under a file name (see photo-alt.ts). */
const photo =
  (fallback: string) =>
  (p: { src: string; alt: string }, index: number): Photo => ({
    src: p.src,
    alt: photoAlt(p.alt, fallback, index),
  });

export function nearestCampusUniversities(campuses: Row["listing_campuses"]): Home["universities"] {
  const nearest = new Map<string, { km: number; campusName: string }>();
  for (const lc of campuses) {
    const uni = lc.campuses?.university_id;
    if (!uni || lc.campuses?.active === false) continue;
    const km = Number(lc.distance_km);
    const current = nearest.get(uni);
    if (!current || km < current.km) {
      nearest.set(uni, { km, campusName: lc.campuses?.name ?? "" });
    }
  }
  return [...nearest]
    .sort((a, b) => a[1].km - b[1].km)
    .map(([id, { km, campusName }]) => ({ id, campusName, distance: `${km} km` }));
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Available now" for no date or a past date, otherwise "Available from 1 Feb". */
export function availabilityLabel(availableFrom: string | null, today = new Date()): string {
  if (!availableFrom) return "Available now";
  const [y, m, d] = availableFrom.split("-").map(Number);
  if (!y || !m || !d) return "Available now";
  const date = new Date(Date.UTC(y, m - 1, d));
  const start = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  if (date <= start) return "Available now";
  return `Available from ${d} ${MONTHS[m - 1]}`;
}

/** Landlord details are filled in later by getLandlordContact, so the list never carries them. */
export const emptyLandlord: Home["landlord"] = {
  firstName: "",
  photo: "",
  years: 0,
  whatsapp: "",
  phone: "",
};

/** One database row (with its photos, rooms and campuses) as the Home the UI already uses. */
export function mapListing(row: Row): Home {
  const photos = [...row.listing_photos].sort(byPosition);
  const cover = row.cover_photo_id ? photos.findIndex((p) => p.id === row.cover_photo_id) : -1;
  if (cover > 0) photos.unshift(...photos.splice(cover, 1));

  const universities = nearestCampusUniversities(row.listing_campuses);
  const campuses = row.listing_campuses.flatMap((link) => {
    const campus = link.campuses;
    if (!campus?.id || !campus.university_id || campus.active === false) return [];
    return [
      {
        id: campus.id,
        universityId: campus.university_id,
        name: campus.name,
        distance: `${Number(link.distance_km)} km`,
      },
    ];
  });

  const place = row.area || row.city;
  const rooms: Room[] = [...row.listing_rooms].sort(byPosition).map((r) => {
    const room: Room = {
      // Room ids are globally unique in the DB, so some carry the listing id as a prefix
      // ("mulungushi-hostel-shared-two"). The UI, old links and saved homes use the short id.
      id: r.id.startsWith(`${row.id}-`) ? r.id.slice(row.id.length + 1) : r.id,
      name: r.name,
      shortName: r.short_name || r.name,
      price: r.price,
      sharing: r.sharing,
      size: r.size,
      bed: r.bed,
      floor: r.floor,
      available: availabilityLabel(r.available_from),
      availableRooms: r.available_rooms,
      description: r.description,
      features: r.features,
      images: [...r.room_photos].sort(byPosition).map(photo(`${r.name} at ${row.title}, ${place}`)),
    };
    if (r.deposit_months) room.deposit = "month";
    else if (r.deposit_amount !== null) room.deposit = r.deposit_amount;
    return room;
  });

  return {
    id: row.id,
    title: row.title,
    shortTitle: row.short_title || row.title,
    area: row.area,
    city: row.city,
    type: row.home_type as HomeType,
    gender: row.gender as Gender,
    rating: "",
    status: "listed",
    universities,
    campuses,
    photos: photos.map(photo(`${row.title}, ${row.home_type.toLowerCase()} in ${place}`)),
    ...(row.video_url ? { video: { url: row.video_url } } : {}),
    rooms,
    ...(row.amenities.length ? { offers: row.amenities } : {}),
    ...(row.rules.length ? { rules: row.rules } : {}),
    about: row.description,
    deposit: row.deposit,
    minStay: row.min_stay,
    bills: row.bills,
    ...(row.landlord_verified ? { landlordVerified: true } : {}),
    landlord: emptyLandlord,
    fromDb: true,
  };
}

/** Listing ids that satisfy the university and price filters (null = no such filter). */
async function idsFor(query: HomeQuery): Promise<string[] | null> {
  const sets: string[][] = [];
  if (query.universityId) {
    const campuses = await supabase
      .from("campuses")
      .select("id")
      .eq("university_id", query.universityId)
      .eq("active", true);
    if (campuses.error) throw campuses.error;
    const campusIds = campuses.data.map((c) => c.id);
    if (campusIds.length === 0) return [];
    const links = await supabase
      .from("listing_campuses")
      .select("listing_id")
      .in("campus_id", campusIds);
    if (links.error) throw links.error;
    sets.push(links.data.map((l) => l.listing_id));
  }
  if (query.min !== undefined || query.max !== undefined) {
    let rooms = supabase.from("listing_rooms").select("listing_id");
    if (query.min !== undefined) rooms = rooms.gte("price", query.min);
    if (query.max !== undefined) rooms = rooms.lte("price", query.max);
    const found = await rooms;
    if (found.error) throw found.error;
    sets.push(found.data.map((r) => r.listing_id));
  }
  if (sets.length === 0) return null;
  return sets.reduce((a, b) => a.filter((id) => b.includes(id)));
}

function runQuery(query: HomeQuery, ids: string[] | null) {
  let q = supabase.from("listings").select(SELECT).eq("status", "live");
  if (ids) q = q.in("id", ids);
  if (query.gender) q = q.eq("gender", query.gender);
  if (query.types?.length) q = q.in("home_type", query.types);
  if (query.city) q = q.ilike("city", query.city);
  const text = query.q?.trim().replace(/[%,()]/g, " ");
  if (text) q = q.or(`title.ilike.%${text}%,area.ilike.%${text}%,city.ilike.%${text}%`);
  return q.order("published_at", { ascending: false, nullsFirst: false }).order("id");
}

/** Live homes, filtered in the database. Rejects on a database error. Homes with no rooms are left out. */
export async function fetchLiveHomes(query: HomeQuery = {}): Promise<Home[]> {
  const ids = await idsFor(query);
  if (ids && ids.length === 0) return [];
  const [{ data, error }, featured] = await Promise.all([runQuery(query, ids), featuredSince()]);
  if (error) throw error;
  return data
    .map(mapListing)
    .map((home) => {
      if (!featured.has(home.id)) return home;
      const since = featured.get(home.id);
      return { ...home, featured: true, ...(since ? { featuredSince: since } : {}) };
    })
    .filter((home) => home.rooms.length > 0);
}

/**
 * Live homes Instay features, each with when it was featured (null when unknown). Asked for on
 * its own and never fatal: without the featured_at column it still finds the featured homes, and
 * without the featured column, or if the read fails, every home keeps the normal card.
 */
async function featuredSince(): Promise<Map<string, string | null>> {
  const featured = () =>
    supabase.from("listings").select("id").eq("status", "live").eq("featured", true);
  try {
    const withTime = await supabase
      .from("listings")
      .select("id, featured_at")
      .eq("status", "live")
      .eq("featured", true);
    if (!withTime.error && withTime.data)
      return new Map(withTime.data.map((row) => [row.id, row.featured_at]));
    const { data, error } = await featured();
    if (error || !data) return new Map();
    return new Map(data.map((row) => [row.id, null]));
  } catch {
    return new Map();
  }
}

/** One live home, or null when it doesn't exist or isn't live (RLS hides drafts and hidden ones). */
export async function fetchLiveHome(id: string): Promise<Home | null> {
  const { data, error } = await supabase
    .from("listings")
    .select(SELECT)
    .eq("id", id)
    .eq("status", "live")
    .maybeSingle();
  if (error) throw error;
  return data ? mapListing(data as Row) : null;
}

/**
 * Landlord details for one live home. Server-only read of the service-role landlords table,
 * and only for a listing that is live and an ACTIVE landlord, so numbers of drafts or hidden homes never leave.
 * A fully booked home returns no number to anyone, so landlords get no messages about full homes.
 */
export const getLandlordContact = createServerFn({ method: "GET" })
  .inputValidator(z.object({ listingId: z.string().trim().min(1).max(100) }))
  .handler(async ({ data }): Promise<Home["landlord"] | null> => {
    const { serviceClient } = await import("@/lib/db/service.server");
    const db = serviceClient();
    const listing = await db
      .from("listings")
      .select("landlord_id, listing_rooms(available_rooms)")
      .eq("id", data.listingId)
      .eq("status", "live")
      .maybeSingle();
    if (listing.error) throw listing.error;
    if (!listing.data?.landlord_id) return null;
    const landlord = await db
      .from("landlords")
      .select("first_name, photo, years, whatsapp, phone, active")
      .eq("id", listing.data.landlord_id)
      .maybeSingle();
    if (landlord.error) throw landlord.error;
    // A deactivated landlord's number must not be returned (their live listings are hidden too).
    if (!landlord.data || !landlord.data.active) return null;
    const l = landlord.data;
    const rooms = listing.data.listing_rooms;
    if (rooms.length > 0 && rooms.every((room) => room.available_rooms <= 0)) {
      return { firstName: l.first_name, photo: l.photo, years: l.years, whatsapp: "", phone: "" };
    }
    // Numbers only leave the server for someone with a running plan. Everyone else gets a masked
    // placeholder (still truthy, so the page knows the landlord has WhatsApp or a phone).
    const { getRequest } = await import("@tanstack/react-start/server");
    const { hasActivePlus } = await import("@/lib/db/access.server");
    const open = await hasActivePlus(getRequest());
    const mask = (n: string) => (n ? "+260 ••• ••• •••" : "");
    return {
      firstName: l.first_name,
      photo: l.photo,
      years: l.years,
      whatsapp: open ? l.whatsapp : mask(l.whatsapp),
      phone: open ? l.phone : mask(l.phone),
    };
  });

/**
 * One live home's map position rounded to 2 decimal places (about 1 km), for search engines.
 * Read on the server so the exact position never reaches the browser: the service-role client
 * where it is configured (needed once the public read of lat/lng is revoked), else the public one.
 */
export const getApproxGeo = createServerFn({ method: "GET" })
  .inputValidator(z.object({ listingId: z.string().trim().min(1).max(100) }))
  .handler(async ({ data }): Promise<{ lat: number; lng: number } | null> => {
    const { roundCoord } = await import("@/lib/seo");
    let db: typeof supabase = supabase;
    try {
      const { serviceClient } = await import("@/lib/db/service.server");
      db = serviceClient();
    } catch {
      // No service-role key on this server (local dev, previews): the public read still works
      // until the lat/lng grant is revoked.
    }
    const { data: row, error } = await db
      .from("listings")
      .select("lat, lng")
      .eq("id", data.listingId)
      .eq("status", "live")
      .maybeSingle();
    if (error || !row || row.lat === null || row.lng === null) return null;
    return { lat: roundCoord(row.lat), lng: roundCoord(row.lng) };
  });
