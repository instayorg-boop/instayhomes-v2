// Listings in the database. The pure row <-> Listing mapping lives here, in one place, and the
// admin reads/writes are createServerFn handlers that use the service-role client (drafts and
// hidden listings are not readable with the anon key). Never import `adminClient` elsewhere
// in client code. The UI-facing wrapper is src/lib/admin-listings.ts.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { adminClient } from "@/lib/db/service.server";
import type { Tables, TablesInsert } from "@/lib/db/types";
import type { ListingExportData } from "@/lib/listing-export";
import {
  goLiveProblems,
  type Listing,
  type ListingGender,
  type ListingPhoto,
  type ListingRoom,
  type ListingStatus,
} from "@/lib/admin-listings";
import type { HomeType } from "@/lib/homes";
import { videoLink } from "@/lib/video";
import {
  assertSavableImageSrc,
  extForType,
  MAX_DATA_URL_CHARS,
  MEDIA_BUCKET,
} from "@/lib/db/uploads";
import { uploadR2Object } from "@/lib/db/r2.server";

/* ── Row <-> Listing mapping (pure) ── */
type ListingRow = Tables<"listings">;
type PhotoRow = Tables<"listing_photos">;
type RoomRow = Tables<"listing_rooms">;
type RoomPhotoRow = Tables<"room_photos">;
type CampusLinkRow = Tables<"listing_campuses">;

export type ListingRows = {
  listing: ListingRow;
  photos: PhotoRow[];
  rooms: RoomRow[];
  roomPhotos: RoomPhotoRow[];
  campuses: CampusLinkRow[];
};

/** DB deposit columns -> the UI's one value: "month" (one month's rent), a kwacha amount, or undefined (not given). */
export const depositFromRow = (
  r: Pick<RoomRow, "deposit_months" | "deposit_amount">,
): ListingRoom["deposit"] => (r.deposit_months ? "month" : (r.deposit_amount ?? undefined));
export const depositToRow = (
  d: ListingRoom["deposit"],
): Pick<RoomRow, "deposit_months" | "deposit_amount"> =>
  d === "month"
    ? { deposit_months: true, deposit_amount: null }
    : { deposit_months: false, deposit_amount: typeof d === "number" ? d : null };

const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;
const toPhoto = (p: { id: string; src: string; alt: string }): ListingPhoto => ({
  id: p.id,
  src: p.src,
  alt: p.alt,
});

export function listingFromRows({
  listing: l,
  photos,
  rooms,
  roomPhotos,
  campuses,
}: ListingRows): Listing {
  return {
    id: l.id,
    title: l.title,
    area: l.area,
    city: l.city,
    gender: l.gender as ListingGender,
    homeType: l.home_type as HomeType,
    landlordId: l.landlord_id,
    description: l.description,
    lat: l.lat,
    lng: l.lng,
    photos: photos
      .filter((p) => p.listing_id === l.id)
      .sort(byPosition)
      .map(toPhoto),
    coverPhotoId: l.cover_photo_id,
    videoUrl: l.video_url ?? "",
    rooms: rooms
      .filter((r) => r.listing_id === l.id)
      .sort(byPosition)
      .map((r) => {
        const room: ListingRoom = {
          id: r.id,
          name: r.name,
          price: r.price,
          description: r.description,
          available: r.available_rooms,
          availableFrom: r.available_from ?? "",
          photos: roomPhotos
            .filter((p) => p.room_id === r.id)
            .sort(byPosition)
            .map(toPhoto),
        };
        const deposit = depositFromRow(r);
        if (deposit !== undefined) room.deposit = deposit;
        return room;
      }),
    amenities: l.amenities,
    rules: l.rules,
    campuses: campuses
      .filter((c) => c.listing_id === l.id)
      .map((c) => ({ campusId: c.campus_id, distanceKm: Number(c.distance_km), manual: c.manual })),
    status: l.status as ListingStatus,
    createdAt: l.created_at,
    updatedAt: l.updated_at,
    publishedAt: l.published_at,
    ...(l.featured ? { featured: true } : {}),
  };
}

/** The editable columns of a listing (everything the admin form owns). Status and dates are set elsewhere. */
export function listingToRow(
  l: Listing,
): Omit<TablesInsert<"listings">, "status" | "published_at"> {
  return {
    id: l.id,
    title: l.title,
    area: l.area,
    city: l.city,
    gender: l.gender,
    home_type: l.homeType,
    landlord_id: l.landlordId,
    description: l.description,
    lat: l.lat,
    lng: l.lng,
    cover_photo_id: l.coverPhotoId,
    video_url: videoLink(l.videoUrl ?? ""),
    amenities: l.amenities,
    rules: l.rules,
  };
}

/** Only the columns the admin form edits, so other room columns (size, bed, features...) are kept on update. */
export const roomToRow = (
  listingId: string,
  r: ListingRoom,
  position: number,
): TablesInsert<"listing_rooms"> => ({
  id: r.id,
  listing_id: listingId,
  name: r.name,
  price: Math.max(0, Math.round(r.price)),
  description: r.description?.trim() ?? "",
  available_rooms: Math.max(0, Math.floor(r.available)),
  available_from: r.availableFrom || null,
  position,
  ...depositToRow(r.deposit),
});

/* ── Server helpers ── */
// Admin checks happen in adminClient() (src/lib/db/service.server.ts), which verifies the caller's token.

const MEDIA = MEDIA_BUCKET;

/**
 * Photos are uploaded straight to R2 by the browser (src/lib/db/uploads.ts), so only URLs are
 * saved. Safety net: a small `data:` URL (e.g. a tiny icon) is still hosted; a large one is refused.
 */
async function ensureHosted(src: string, folder: string, id: string): Promise<string> {
  assertSavableImageSrc(src);
  const m = /^data:([^;,]+);base64,(.*)$/s.exec(src);
  if (!m) return src;
  const [, type = "image/jpeg", b64 = ""] = m;
  const path = `listings/${folder}/${id}.${extForType(type) ?? "jpg"}`;
  return uploadR2Object(path, type, Buffer.from(b64, "base64"));
}

const must = <T>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};
const ok = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
};

type AuditTarget = { id: string; title: string };
const labelOf = (title: string | null | undefined) => title?.trim() || "Untitled listing";

async function audit(
  db: Awaited<ReturnType<typeof adminClient>>,
  target: AuditTarget,
  action: string,
  summary: string,
  reason: string | null = null,
) {
  // The actor (by_name, by_id) is the verified admin behind `db`, never client input. The audit log
  // is best effort: it never blocks the change.
  try {
    const { insertAudit } = await import("@/lib/db/audit");
    await insertAudit(db, {
      area: "listings",
      entityId: target.id,
      entityLabel: labelOf(target.title),
      action,
      summary,
      reason,
    });
  } catch (e) {
    console.error("audit_log insert failed", e instanceof Error ? e.message : e);
  }
}

/** id -> title for audit labels. Best effort: a failed lookup just yields an "Untitled listing" label. */
async function titlesOf(
  db: Awaited<ReturnType<typeof adminClient>>,
  ids: string[],
): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await db.from("listings").select("id, title").in("id", ids);
  return new Map((data ?? []).map((r) => [r.id, r.title]));
}
const targetOf = async (
  db: Awaited<ReturnType<typeof adminClient>>,
  id: string,
): Promise<AuditTarget> => ({
  id,
  title: (await titlesOf(db, [id])).get(id) ?? "",
});

async function loadRows(
  db: Awaited<ReturnType<typeof adminClient>>,
  ids?: string[],
): Promise<Listing[]> {
  const q = db.from("listings").select("*").order("updated_at", { ascending: false });
  const listings = must(await (ids ? q.in("id", ids) : q));
  if (!listings.length) return [];
  const lid = listings.map((l) => l.id);
  const [photos, rooms, campuses] = await Promise.all([
    db.from("listing_photos").select("*").in("listing_id", lid),
    db.from("listing_rooms").select("*").in("listing_id", lid),
    db.from("listing_campuses").select("*").in("listing_id", lid),
  ]);
  const roomRows = must(rooms);
  const roomPhotos = roomRows.length
    ? must(
        await db
          .from("room_photos")
          .select("*")
          .in(
            "room_id",
            roomRows.map((r) => r.id),
          ),
      )
    : [];
  const [p, c] = [must(photos), must(campuses)];
  return listings.map((listing) =>
    listingFromRows({ listing, photos: p, rooms: roomRows, roomPhotos, campuses: c }),
  );
}

/* ── Input validation (bounds are generous for real data, tight enough to stop abuse) ── */
const ID = /^[A-Za-z0-9_-]{1,100}$/;
const idField = z.string().regex(ID, "Invalid id.");
const str = (max: number) => z.string().max(max);
const photoSchema = z.object({
  id: idField,
  src: str(MAX_DATA_URL_CHARS), // http(s) URLs, or a small data: URL (larger ones are refused later)
  alt: str(300),
});
const roomSchema = z.object({
  id: idField,
  name: z.string().trim().min(1).max(120),
  price: z.number().finite().min(0).max(10_000_000),
  description: str(10_000).optional(),
  deposit: z.union([z.literal("month"), z.number().finite().min(0).max(10_000_000)]).optional(),
  available: z.number().finite().min(0).max(10_000),
  availableFrom: str(10),
  photos: z.array(photoSchema).max(20),
});
export const LISTING_LIMITS = { photos: 40, rooms: 30, campuses: 30, amenities: 60, rules: 60 };
export const listingSchema = z.object({
  id: idField,
  title: z.string().max(200),
  area: str(200),
  city: str(200),
  gender: z.enum(["mixed", "male", "female"]),
  homeType: z.enum(["Hostel", "Boarding house", "Apartment"]),
  landlordId: idField.nullable(),
  description: str(10_000),
  lat: z.number().finite().min(-90).max(90).nullable(),
  lng: z.number().finite().min(-180).max(180).nullable(),
  photos: z.array(photoSchema).max(LISTING_LIMITS.photos),
  coverPhotoId: idField.nullable(),
  videoUrl: str(500).optional(),
  rooms: z.array(roomSchema).max(LISTING_LIMITS.rooms),
  amenities: z.array(str(100)).max(LISTING_LIMITS.amenities),
  rules: z.array(str(300)).max(LISTING_LIMITS.rules),
  campuses: z
    .array(
      z.object({
        campusId: str(200).min(1),
        distanceKm: z.number().finite().min(0).max(10_000),
        manual: z.boolean(),
      }),
    )
    .max(LISTING_LIMITS.campuses),
  status: z.enum(["draft", "live", "hidden"]),
  createdAt: str(40),
  updatedAt: str(40),
  publishedAt: str(40).nullable(),
});
const reasonField = z.string().trim().max(1000).nullable();
export const createListingSchema = z.object({ listing: listingSchema });
export const saveListingSchema = z.object({
  listing: listingSchema,
  changed: z.array(str(100)).max(50),
});
const statusSchema = z.object({
  id: idField,
  status: z.enum(["draft", "live", "hidden"]),
  reason: reasonField,
});
const availabilitySchema = z.object({
  listingId: idField,
  roomId: idField,
  available: z.number().finite().min(0).max(10_000),
});
const idOnly = z.object({ id: idField });
const featuredSchema = z.object({ id: idField, featured: z.boolean() });
const unlinkSchema = z.object({ campusId: str(200).min(1), reason: reasonField });
const hideSchema = z.object({ landlordId: idField, reason: z.string().trim().max(1000) });

/* ── Server functions ── */
/** Who may READ every listing: the areas whose screens show listings. */
const LISTING_READ = ["listings", "landlords", "universities", "reports", "users.view"] as const;
/** Every listing in every status, with photos, rooms and campus links. */
export const fetchAdminListings = createServerFn({ method: "GET" }).handler(
  async (): Promise<Listing[]> => {
    return loadRows(await adminClient(LISTING_READ));
  },
);

export const fetchListingExportFn = createServerFn({ method: "POST" })
  .inputValidator(idOnly)
  .handler(async ({ data }): Promise<ListingExportData> => {
    const db = await adminClient("listings");
    const listing = must<ListingRow>(
      await db.from("listings").select("*").eq("id", data.id).single(),
    );
    const [listingPhotos, rooms, campusLinks] = await Promise.all([
      db.from("listing_photos").select("*").eq("listing_id", data.id).order("position"),
      db.from("listing_rooms").select("*").eq("listing_id", data.id).order("position"),
      db.from("listing_campuses").select("*").eq("listing_id", data.id),
    ]);
    const photoRows = must(listingPhotos);
    const roomRows = must(rooms);
    const campusRows = must(campusLinks);
    const roomPhotoRows = roomRows.length
      ? must(
          await db
            .from("room_photos")
            .select("*")
            .in(
              "room_id",
              roomRows.map((room) => room.id),
            )
            .order("position"),
        )
      : [];
    const campusDetails = campusRows.length
      ? must(
          await db
            .from("campuses")
            .select("*")
            .in(
              "id",
              campusRows.map((campus) => campus.campus_id),
            ),
        )
      : [];
    const universityIds = [...new Set(campusDetails.map((campus) => campus.university_id))];
    const universities = universityIds.length
      ? must(await db.from("universities").select("*").in("id", universityIds))
      : [];
    const landlord = listing.landlord_id
      ? must<
          Pick<Tables<"landlords">, "id" | "first_name" | "phone" | "whatsapp" | "email" | "photo">
        >(
          await db
            .from("landlords")
            .select("id, first_name, phone, whatsapp, email, photo")
            .eq("id", listing.landlord_id)
            .single(),
        )
      : null;
    return {
      listing,
      listingPhotos: photoRows,
      rooms: roomRows,
      roomPhotos: roomPhotoRows,
      campusLinks: campusRows,
      campuses: campusDetails,
      universities,
      landlord,
    };
  });

/** Where listing photos are stored. The export only ever fetches from here. */
export const isOwnPhotoUrl = (src: string): boolean => {
  try {
    const url = new URL(src);
    return url.protocol === "https:" && /^images(-dev)?\.instayhomes\.com$/.test(url.host);
  } catch {
    return false;
  }
};

/**
 * One photo's file for the listing export, sent through our server. Fetched straight from the
 * image host, phones often refuse it (CORS), even when the same photo shows on the page.
 */
export const fetchExportPhotoFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: idField, kind: z.enum(["listing", "room"]) }))
  .handler(async ({ data }): Promise<Response> => {
    const db = await adminClient("listings");
    const { src } = must<{ src: string }>(
      await db
        .from(data.kind === "listing" ? "listing_photos" : "room_photos")
        .select("src")
        .eq("id", data.id)
        .single(),
    );
    if (!isOwnPhotoUrl(src)) throw new Error("This photo isn't stored with Instay Homes.");
    const photo = await fetch(src, { redirect: "error", signal: AbortSignal.timeout(20_000) });
    const type = photo.headers.get("content-type") ?? "";
    if (!photo.ok || !type.startsWith("image/"))
      throw new Error(`The photo couldn't be loaded (HTTP ${photo.status}).`);
    return new Response(photo.body, {
      headers: { "content-type": type, "cache-control": "private, no-store" },
    });
  });

export const createListingFn = createServerFn({ method: "POST" })
  .inputValidator(createListingSchema)
  .handler(async ({ data }): Promise<Listing> => {
    const db = await adminClient("listings");
    ok(await db.from("listings").insert({ ...listingToRow(data.listing), status: "draft" }));
    await audit(db, data.listing, "create", "Created as a draft");
    return (await loadRows(db, [data.listing.id]))[0]!;
  });

/**
 * Saves the whole edited listing: the listing row, photos (order = array order; only URLs are
 * saved, tiny data: URLs are hosted and large ones refused), rooms and room photos, and campus links. Rows missing from `listing` are
 * deleted. Status and published_at are never changed here (see `setListingStatusFn`).
 */
export const saveListingFn = createServerFn({ method: "POST" })
  .inputValidator(saveListingSchema)
  .handler(async ({ data }): Promise<Listing> => {
    const db = await adminClient("listings");
    const l = data.listing;
    ok(await db.from("listings").update(listingToRow(l)).eq("id", l.id));

    const photos = await Promise.all(
      l.photos.map(async (p, i) => ({
        listing_id: l.id,
        id: p.id,
        alt: p.alt,
        position: i,
        src: await ensureHosted(p.src, l.id, p.id),
      })),
    );
    const roomPhotos = await Promise.all(
      l.rooms.flatMap((r) =>
        r.photos.map(async (p, i) => ({
          room_id: r.id,
          id: p.id,
          alt: p.alt,
          position: i,
          src: await ensureHosted(p.src, `${l.id}/rooms`, p.id),
        })),
      ),
    );

    // Rooms first so room photos have a parent; deletes cascade to room photos.
    const keepRooms = l.rooms.map((r) => r.id);
    const oldRooms = must(await db.from("listing_rooms").select("id").eq("listing_id", l.id)).map(
      (r) => r.id,
    );
    const dropRooms = oldRooms.filter((id) => !keepRooms.includes(id));
    if (dropRooms.length) ok(await db.from("listing_rooms").delete().in("id", dropRooms));
    if (l.rooms.length)
      ok(await db.from("listing_rooms").upsert(l.rooms.map((r, i) => roomToRow(l.id, r, i))));

    const oldPhotos = must(await db.from("listing_photos").select("id").eq("listing_id", l.id)).map(
      (r) => r.id,
    );
    const dropPhotos = oldPhotos.filter((id) => !photos.some((p) => p.id === id));
    if (dropPhotos.length) ok(await db.from("listing_photos").delete().in("id", dropPhotos));
    if (photos.length) ok(await db.from("listing_photos").upsert(photos));

    if (keepRooms.length) {
      const oldRoomPhotos = must(
        await db.from("room_photos").select("id").in("room_id", keepRooms),
      ).map((r) => r.id);
      const dropRoomPhotos = oldRoomPhotos.filter((id) => !roomPhotos.some((p) => p.id === id));
      if (dropRoomPhotos.length) ok(await db.from("room_photos").delete().in("id", dropRoomPhotos));
    }
    if (roomPhotos.length) ok(await db.from("room_photos").upsert(roomPhotos));

    // The cover is a photo id; if its src was re-hosted the id is unchanged. Clear it if the photo is gone.
    if (l.coverPhotoId && !photos.some((p) => p.id === l.coverPhotoId))
      ok(await db.from("listings").update({ cover_photo_id: null }).eq("id", l.id));

    ok(await db.from("listing_campuses").delete().eq("listing_id", l.id));
    if (l.campuses.length)
      ok(
        await db.from("listing_campuses").insert(
          l.campuses.map((c) => ({
            listing_id: l.id,
            campus_id: c.campusId,
            distance_km: c.distanceKm,
            manual: c.manual,
          })),
        ),
      );

    await audit(
      db,
      l,
      "update",
      data.changed.length ? `Changed ${data.changed.join(", ")}` : "Saved the listing",
    );
    return (await loadRows(db, [l.id]))[0]!;
  });

/** Moves between draft/live/hidden. Going live is re-checked here against the campuses in the database. */
export const setListingStatusFn = createServerFn({ method: "POST" })
  .inputValidator(statusSchema)
  .handler(async ({ data }): Promise<{ problems: string[]; listing: Listing | null }> => {
    const db = await adminClient("listings");
    const current = (await loadRows(db, [data.id]))[0];
    if (!current) return { problems: ["Listing not found"], listing: null };
    if (current.status === data.status) return { problems: [], listing: current };
    if (data.status === "live") {
      const campuses = must(await db.from("campuses").select("id"));
      const problems = goLiveProblems(current, campuses);
      if (problems.length) return { problems, listing: current };
    }
    const patch: { status: ListingStatus; published_at?: string } = { status: data.status };
    if (data.status === "live" && !current.publishedAt)
      patch.published_at = new Date().toISOString();
    ok(await db.from("listings").update(patch).eq("id", data.id));
    await audit(
      db,
      current,
      "status",
      `Changed status from ${current.status} to ${data.status}`,
      data.reason || null,
    );
    return { problems: [], listing: (await loadRows(db, [data.id]))[0]! };
  });

/** Features a home in search, or stops featuring it. Only admins reach this (adminClient checks). */
export const setListingFeaturedFn = createServerFn({ method: "POST" })
  .inputValidator(featuredSchema)
  .handler(async ({ data }): Promise<Listing | null> => {
    const db = await adminClient("listings");
    const current = (await loadRows(db, [data.id]))[0];
    if (!current) return null;
    if (!!current.featured === data.featured) return current;
    // featured_at says who was featured first (they stay on top). Without that column yet, the
    // flag alone is still saved.
    const stamped = await db
      .from("listings")
      .update({
        featured: data.featured,
        featured_at: data.featured ? new Date().toISOString() : null,
      })
      .eq("id", data.id);
    if (stamped.error)
      ok(await db.from("listings").update({ featured: data.featured }).eq("id", data.id));
    await audit(
      db,
      current,
      "featured",
      data.featured ? "Featured in search" : "No longer featured",
    );
    return (await loadRows(db, [data.id]))[0] ?? null;
  });

export const updateAvailabilityFn = createServerFn({ method: "POST" })
  .inputValidator(availabilitySchema)
  .handler(async ({ data }) => {
    const db = await adminClient("listings");
    const available = Math.max(0, Math.floor(data.available));
    ok(
      await db
        .from("listing_rooms")
        .update({ available_rooms: available })
        .eq("id", data.roomId)
        .eq("listing_id", data.listingId),
    );
    ok(
      await db
        .from("listings")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", data.listingId),
    ); // trigger bumps updated_at
    await audit(
      db,
      await targetOf(db, data.listingId),
      "availability",
      `Set ${data.roomId} to ${available} room${available === 1 ? "" : "s"} free`,
    );
  });

/** "Still correct": bumps updated_at without changing anything else. */
export const confirmListingFn = createServerFn({ method: "POST" })
  .inputValidator(idOnly)
  .handler(async ({ data }) => {
    const db = await adminClient("listings");
    ok(
      await db.from("listings").update({ updated_at: new Date().toISOString() }).eq("id", data.id),
    );
    await audit(
      db,
      await targetOf(db, data.id),
      "confirm",
      "Confirmed the listing is still correct",
    );
  });

/** Before a campus is deleted: removes its links from every listing. */
export const unlinkCampusFn = createServerFn({ method: "POST" })
  .inputValidator(unlinkSchema)
  .handler(async ({ data }) => {
    const db = await adminClient(["listings", "universities"]);
    const links = must(
      await db
        .from("listing_campuses")
        .delete()
        .eq("campus_id", data.campusId)
        .select("listing_id"),
    );
    const ids = [...new Set(links.map((x) => x.listing_id))];
    if (ids.length)
      ok(await db.from("listings").update({ updated_at: new Date().toISOString() }).in("id", ids));
    const titles = await titlesOf(db, ids);
    await Promise.all(
      ids.map((id) =>
        audit(
          db,
          { id, title: titles.get(id) ?? "" },
          "campus-unlink",
          `Removed campus ${data.campusId} from the listing`,
          data.reason,
        ),
      ),
    );
    return ids.length;
  });

/** Landlord deactivated: hides their live listings. */
export const hideLandlordListingsFn = createServerFn({ method: "POST" })
  .inputValidator(hideSchema)
  .handler(async ({ data }) => {
    const db = await adminClient(["listings", "landlords"]);
    const hit = must(
      await db
        .from("listings")
        .update({ status: "hidden" })
        .eq("landlord_id", data.landlordId)
        .eq("status", "live")
        .select("id, title"),
    );
    await Promise.all(
      hit.map((x) =>
        audit(
          db,
          x,
          "status",
          "Changed status from live to hidden (landlord deactivated)",
          data.reason || null,
        ),
      ),
    );
    return hit.length;
  });
