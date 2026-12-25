import { afterEach, describe, expect, it, vi } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import {
  createListingArchive,
  safeExportSegment,
  type ListingExportData,
} from "@/lib/listing-export";
import { isOwnPhotoUrl } from "@/lib/db/listings";

const data: ListingExportData = {
  listing: {
    amenities: [],
    area: "Central",
    bills: "",
    city: "Lusaka",
    cover_photo_id: "general-photo",
    created_at: "2026-01-01T00:00:00Z",
    deposit: "",
    description: "Listing description",
    gender: "any",
    home_type: "apartment",
    id: "listing-01",
    landlord_id: null,
    landlord_verified: false,
    featured: false,
    featured_at: null,
    lat: null,
    lng: null,
    min_stay: "",
    published_at: null,
    rules: [],
    short_title: "",
    status: "draft",
    title: "Central / Heights",
    updated_at: "2026-01-01T00:00:00Z",
    video_url: null,
  },
  listingPhotos: [
    {
      alt: "Front door",
      id: "general-photo",
      listing_id: "listing-01",
      position: 0,
      src: "https://images.example/front.jpg",
    },
  ],
  rooms: [
    {
      available_from: null,
      available_rooms: 1,
      bed: "queen",
      deposit_amount: null,
      deposit_months: false,
      description: "",
      features: [],
      floor: "1",
      id: "room-01",
      listing_id: "listing-01",
      name: "Queen / Ensuite",
      position: 0,
      price: 1000,
      sharing: 1,
      short_name: "Queen",
      size: "",
    },
  ],
  roomPhotos: [
    {
      alt: "Bedroom",
      id: "room-photo",
      position: 0,
      room_id: "room-01",
      src: "https://images.example/bedroom",
    },
  ],
  campusLinks: [],
  campuses: [],
  universities: [],
  landlord: {
    id: "landlord-01",
    first_name: "A Landlord",
    phone: "+260000000",
    whatsapp: "+260000000",
    email: "landlord@example.com",
    photo: "",
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("listing archive export", () => {
  it("sanitizes path segments and includes organized photos with manifest paths", async () => {
    expect(safeExportSegment("../../Central / Heights")).toBe("central-heights");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { "content-type": "image/jpeg" },
          }),
      ),
    );
    const progress: Array<[number, number]> = [];

    const archive = await createListingArchive(data, (completed, total) => {
      progress.push([completed, total]);
    });
    const files = unzipSync(archive);
    const root = "central-heights-listing-01";
    const manifest = JSON.parse(strFromU8(files[`${root}/listing.json`]!)) as {
      listing: Record<string, unknown>;
      listing_photos: Array<{ export_path: string }>;
      rooms: Array<{ photos: Array<{ export_path: string }> }>;
      landlord: { phone: string };
    };

    expect(Object.keys(files)).toEqual(
      expect.arrayContaining([
        `${root}/General/001-front-door.jpg`,
        `${root}/Rooms/queen-ensuite-room-01/001-bedroom.jpg`,
        `${root}/listing.json`,
      ]),
    );
    expect(manifest.listing).not.toHaveProperty("landlord_verified");
    expect(manifest.listing_photos[0]?.export_path).toBe("General/001-front-door.jpg");
    expect(manifest.rooms[0]?.photos[0]?.export_path).toBe(
      "Rooms/queen-ensuite-room-01/001-bedroom.jpg",
    );
    expect(manifest.landlord.phone).toBe("+260000000");
    expect(progress).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });

  it("fails clearly instead of silently omitting a photo that can't be downloaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(createListingArchive(data, undefined, undefined, 0)).rejects.toThrow(
      /Couldn't download the photo/,
    );
  });

  it("gets photos through the given loader, trying again when the connection drops", async () => {
    const direct = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", direct);
    let calls = 0;
    const load = vi.fn(async () => {
      if (++calls === 1) throw new TypeError("Load failed");
      return new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } });
    });

    const files = unzipSync(await createListingArchive(data, undefined, load, 0));
    expect(Object.keys(files)).toHaveLength(3);
    expect(load).toHaveBeenCalledTimes(3);
    expect(load.mock.calls.map((call) => (call as unknown[])[1]).sort()).toContain("room");
    expect(direct).not.toHaveBeenCalled();
  });

  it("only lets the server fetch photos from our own image hosts", () => {
    expect(isOwnPhotoUrl("https://images.instayhomes.com/listings/a/b.jpg")).toBe(true);
    expect(isOwnPhotoUrl("https://images-dev.instayhomes.com/listings/a/b.jpg")).toBe(true);
    expect(isOwnPhotoUrl("http://images.instayhomes.com/a.jpg")).toBe(false);
    expect(isOwnPhotoUrl("https://images.instayhomes.com.evil.com/a.jpg")).toBe(false);
    expect(isOwnPhotoUrl("http://169.254.169.254/latest")).toBe(false);
  });
});
