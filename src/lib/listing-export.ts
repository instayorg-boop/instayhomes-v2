import { strToU8, zipSync } from "fflate";
import type { Tables } from "@/lib/db/types";

export type ListingExportData = {
  listing: Tables<"listings">;
  listingPhotos: Tables<"listing_photos">[];
  rooms: Tables<"listing_rooms">[];
  roomPhotos: Tables<"room_photos">[];
  campusLinks: Tables<"listing_campuses">[];
  campuses: Tables<"campuses">[];
  universities: Tables<"universities">[];
  landlord: Pick<
    Tables<"landlords">,
    "id" | "first_name" | "phone" | "whatsapp" | "email" | "photo"
  > | null;
};

type Photo = Pick<Tables<"listing_photos">, "id" | "src" | "alt" | "position">;

const extensionByMimeType: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/svg+xml": "svg",
  "image/webp": "webp",
};

export function safeExportSegment(value: string): string {
  const cleaned = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return cleaned || "untitled";
}

function extensionFromUrl(src: string): string | null {
  try {
    const extension = new URL(src).pathname.match(/\.([a-z0-9]{1,6})$/i)?.[1]?.toLowerCase();
    if (!extension) return null;
    return extension === "jpeg" ? "jpg" : extension;
  } catch {
    return null;
  }
}

export type ExportPhotoKind = "listing" | "room";
/** Gets one photo's file. The admin passes one that goes through our own server. */
export type LoadPhoto = (photo: Photo, kind: ExportPhotoKind) => Promise<Response>;

const loadFromHost: LoadPhoto = (photo) =>
  fetch(photo.src, { mode: "cors", credentials: "omit", cache: "no-store" });

const TRIES = 3;
const PARALLEL = 4;

type PhotoFile = { bytes: Uint8Array; extension: string };

/** Tries a few times, as phone connections drop, and straight from the image host last. */
async function downloadPhoto(
  photo: Photo,
  kind: ExportPhotoKind,
  load: LoadPhoto,
  retryDelay: number,
): Promise<PhotoFile> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await readPhoto(photo, await (attempt === TRIES ? loadFromHost : load)(photo, kind));
    } catch {
      if (attempt === TRIES) {
        throw new Error(
          `Couldn't download the photo "${photo.alt || photo.id}". Check your internet and try again. If it keeps failing, open the listing and check that photo.`,
        );
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelay * attempt));
    }
  }
}

async function readPhoto(photo: Photo, response: Response): Promise<PhotoFile> {
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length === 0) {
    throw new Error("The image is empty.");
  }
  const mimeType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  return {
    bytes,
    extension: (mimeType && extensionByMimeType[mimeType]) || extensionFromUrl(photo.src) || "img",
  };
}

export async function createListingArchive(
  data: ListingExportData,
  onProgress?: (completed: number, total: number) => void,
  load: LoadPhoto = loadFromHost,
  retryDelay = 800,
): Promise<Uint8Array> {
  const root = `${safeExportSegment(data.listing.title)}-${safeExportSegment(data.listing.id)}`;
  const photosById = new Map<string, string>();
  const roomPhotosById = new Map<string, string>();
  const files: Record<string, Uint8Array> = {};
  const sortedListingPhotos = [...data.listingPhotos].sort((a, b) => a.position - b.position);
  const sortedRooms = [...data.rooms].sort((a, b) => a.position - b.position);
  const sortedRoomPhotos = [...data.roomPhotos].sort((a, b) => a.position - b.position);
  const total = sortedListingPhotos.length + sortedRoomPhotos.length;
  let completed = 0;
  const exportedListing = Object.fromEntries(
    Object.entries(data.listing).filter(
      ([key]) => !["landlord_verified", "featured", "featured_at"].includes(key),
    ),
  );

  const addPhoto = async (
    photo: Photo,
    kind: ExportPhotoKind,
    destination: string,
    index: number,
    pathMap: Map<string, string>,
  ) => {
    const { bytes, extension } = await downloadPhoto(photo, kind, load, retryDelay);
    const name = `${String(index + 1).padStart(3, "0")}-${safeExportSegment(photo.alt || photo.id)}.${extension}`;
    const relativePath = `${destination}/${name}`;
    files[`${root}/${relativePath}`] = bytes;
    pathMap.set(photo.id, relativePath);
    completed += 1;
    onProgress?.(completed, total);
  };

  const jobs = sortedListingPhotos.map(
    (photo, index) => () => addPhoto(photo, "listing", "General", index, photosById),
  );

  for (const room of sortedRooms) {
    const roomPhotos = sortedRoomPhotos.filter((photo) => photo.room_id === room.id);
    const roomDirectory = `Rooms/${safeExportSegment(room.name)}-${safeExportSegment(room.id)}`;
    for (const [index, photo] of roomPhotos.entries()) {
      jobs.push(() => addPhoto(photo, "room", roomDirectory, index, roomPhotosById));
    }
  }
  // A few at a time: quick enough for 40 photos, light enough for a phone. One failure stops all.
  let next = 0;
  let failure: unknown;
  const worker = async () => {
    while (!failure && next < jobs.length) {
      try {
        await jobs[next++]!();
      } catch (error) {
        failure ??= error;
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  if (failure) throw failure;

  const manifest = {
    schema_version: 1,
    exported_at: new Date().toISOString(),
    listing: exportedListing,
    landlord: data.landlord
      ? {
          id: data.landlord.id,
          name: data.landlord.first_name,
          phone: data.landlord.phone,
          whatsapp: data.landlord.whatsapp,
          email: data.landlord.email,
          photo_url: data.landlord.photo,
        }
      : null,
    campuses: data.campusLinks.map((link) => ({
      ...link,
      campus: data.campuses.find((campus) => campus.id === link.campus_id) ?? null,
    })),
    universities: data.universities,
    listing_photos: sortedListingPhotos.map((photo) => ({
      ...photo,
      export_path: photosById.get(photo.id) ?? null,
    })),
    rooms: sortedRooms.map((room) => ({
      ...room,
      photos: sortedRoomPhotos
        .filter((photo) => photo.room_id === room.id)
        .map((photo) => ({
          ...photo,
          export_path: roomPhotosById.get(photo.id) ?? null,
        })),
    })),
  };

  files[`${root}/listing.json`] = strToU8(JSON.stringify(manifest, null, 2));
  return zipSync(files, { level: 0 });
}
