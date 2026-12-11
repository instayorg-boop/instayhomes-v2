import { beforeEach, describe, expect, it } from "vitest";
import {
  campusCities,
  haversineKm,
  isValidLatLng,
  osmEmbedUrl,
  roundKm,
  universitiesSearch,
  type Campus,
} from "@/lib/admin-universities";
import {
  computedDistance,
  goLiveProblems,
  isStale,
  moveItem,
  readListingDb,
  resetListingDb,
  saveUploadedListingPhoto,
  seedListingDbForTests,
  setListingStatus,
  setRoomAvailability,
  unlinkCampus,
  updateAvailability,
  withComputedDistances,
  type Listing,
} from "@/lib/admin-listings";
import {
  availabilityChanges,
  checkInText,
  listingsSearch,
  sortListings,
} from "@/lib/admin-listings";
import {
  landlordGroup,
  landlordsSearch,
  setVerification,
  readLandlordDb,
  resetLandlordDb,
  seedLandlordDbForTests,
  verificationMissing,
} from "@/lib/admin-landlords";
import { readJson } from "@/lib/store";
import { listingsFixture } from "./fixtures/listings";
import { landlordsFixture } from "./fixtures/landlords";
import { universitiesFixture } from "./fixtures/universities";
import type { AuditEntry } from "@/lib/admin-audit";

const NOW = Date.parse("2026-11-29T12:00:00Z");
const campus = (id: string, lat: number, lng: number): Campus => ({
  id,
  universityId: "u",
  name: id,
  city: "Lusaka",
  lat,
  lng,
  active: true,
  createdAt: "",
  updatedAt: "",
});
const gre = campus("unza-great-east-road", -15.3925, 28.3283);
const ridgeway = campus("unza-ridgeway", -15.4305, 28.3135);

const listing = (p: Partial<Listing> = {}): Listing => ({
  id: "l1",
  title: "Test house",
  area: "Kabulonga",
  city: "Lusaka",
  gender: "mixed",
  homeType: "Hostel",
  landlordId: "ll-daniel",
  description: "",
  lat: -15.4195,
  lng: 28.342,
  photos: [{ id: "p1", src: "x", alt: "" }],
  coverPhotoId: null,
  rooms: [{ id: "r1", name: "Single", price: 2000, available: 2, availableFrom: "", photos: [] }],
  amenities: [],
  rules: [],
  campuses: [{ campusId: gre.id, distanceKm: 0, manual: false }],
  status: "draft",
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-20T00:00:00Z",
  publishedAt: null,
  ...p,
});

describe("haversine distance", () => {
  it("is zero for the same point", () => expect(haversineKm(gre, gre)).toBe(0));
  it("one degree of latitude is about 111 km", () =>
    expect(haversineKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.19, 1));
  it("UNZA Great East Road to Ridgeway is about 4.5 km", () => {
    const d = haversineKm(gre, ridgeway);
    expect(d).toBeGreaterThan(4);
    expect(d).toBeLessThan(5);
    expect(haversineKm(ridgeway, gre)).toBeCloseTo(d, 9);
  });
  it("Lusaka to Kitwe is roughly 290 km", () =>
    expect(
      haversineKm({ lat: -15.4167, lng: 28.2833 }, { lat: -12.8167, lng: 28.2 }),
    ).toBeGreaterThan(280));
  it("rounds to 0.1 km", () => expect(roundKm(3.14159)).toBe(3.1));
  it("rejects missing or impossible locations", () => {
    expect(isValidLatLng({ lat: NaN, lng: 28 })).toBe(false);
    expect(isValidLatLng({ lat: 95, lng: 28 })).toBe(false);
    expect(isValidLatLng({ lat: 0, lng: 0 })).toBe(false);
    expect(isValidLatLng(gre)).toBe(true);
  });
  it("builds an OpenStreetMap embed with a marker", () =>
    expect(osmEmbedUrl({ lat: -15, lng: 28 })).toContain("marker=-15,28"));
});

describe("campus distances on a listing", () => {
  it("computes from the map location, or null without one", () => {
    expect(computedDistance(listing(), gre)).toBe(
      roundKm(haversineKm({ lat: -15.4195, lng: 28.342 }, gre)),
    );
    expect(computedDistance(listing({ lat: null, lng: null }), gre)).toBeNull();
  });
  it("recomputes automatic distances but keeps ones the admin typed", () => {
    const l = listing({
      campuses: [
        { campusId: gre.id, distanceKm: 99, manual: false },
        { campusId: ridgeway.id, distanceKm: 1.5, manual: true },
      ],
    });
    const out = withComputedDistances(l, [gre, ridgeway]);
    expect(out.campuses[0]!.distanceKm).toBe(computedDistance(l, gre));
    expect(out.campuses[1]!.distanceKm).toBe(1.5);
  });
  it("seeded automatic distances already match the map", () => {
    const kab = listingsFixture.listings.find((x) => x.id === "kabulonga-house")!;
    const c = universitiesFixture.campuses.find((x) => x.id === "unza-great-east-road")!;
    expect(kab.campuses.find((x) => x.campusId === c.id)!.distanceKm).toBe(
      computedDistance(kab, c),
    );
  });
});

describe("go-live validation", () => {
  it("a complete listing can go live", () => expect(goLiveProblems(listing(), [gre])).toEqual([]));
  it("lists everything that's missing", () => {
    const p = goLiveProblems(
      listing({ photos: [], rooms: [], campuses: [], landlordId: null, title: " " }),
    );
    expect(p).toEqual([
      "Give the listing a name",
      "Pick a landlord",
      "Add at least one photo",
      "Add at least one room",
      "Link at least one nearby campus",
    ]);
  });
  it("rooms need a name and a price", () => {
    const p = goLiveProblems(
      listing({
        rooms: [{ id: "r", name: "", price: 0, available: 1, availableFrom: "", photos: [] }],
      }),
    );
    expect(p).toContain("Room 1 needs a name");
    expect(p).toContain("Set a price for room 1");
  });
  it("a link to a deleted campus doesn't count", () =>
    expect(goLiveProblems(listing(), [ridgeway])).toContain("Link at least one nearby campus"));
});

describe("stale listings", () => {
  it("29 days is fresh, 30 is stale", () => {
    expect(isStale({ updatedAt: "2026-10-31T12:00:01Z" }, NOW)).toBe(false);
    expect(isStale({ updatedAt: "2026-10-30T12:00:00Z" }, NOW)).toBe(true);
  });
});

describe("availability", () => {
  it("sets one room type and bumps the updated date", () => {
    const out = setRoomAvailability(listing(), "r1", 5, "2026-11-29T00:00:00Z");
    expect(out.rooms[0]!.available).toBe(5);
    expect(out.updatedAt).toBe("2026-11-29T00:00:00Z");
  });
  it("clamps to whole numbers of zero or more", () => {
    expect(setRoomAvailability(listing(), "r1", -3).rooms[0]!.available).toBe(0);
    expect(setRoomAvailability(listing(), "r1", 2.7).rooms[0]!.available).toBe(2);
  });
  it("returns the same object when nothing changes", () => {
    const l = listing();
    expect(setRoomAvailability(l, "r1", 2)).toBe(l);
    expect(setRoomAvailability(l, "nope", 4)).toBe(l);
  });
});

describe("photo reordering", () => {
  it("moves an item", () => expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]));
  it("ignores moves out of range", () => expect(moveItem(["a", "b"], 0, 5)).toEqual(["a", "b"]));
});

describe("with no data", () => {
  it("the stores start empty, with no sample rows", () => {
    resetListingDb();
    resetLandlordDb();
    expect(readListingDb().listings).toEqual([]);
    expect(readLandlordDb().landlords).toEqual([]);
    expect(campusCities({ universities: [], campuses: [] })).toEqual([]);
  });
});

describe("store actions (kept in this browser)", () => {
  beforeEach(() => {
    localStorage.clear();
    seedListingDbForTests(listingsFixture);
    seedLandlordDbForTests(landlordsFixture);
  });
  const audit = () => readJson<AuditEntry[]>("instayhomes-admin-audit-demo", []);

  it("quick availability edit saves and writes to the activity log", () => {
    updateAvailability("kabulonga-house", "aurora", 1);
    const l = readListingDb().listings.find((x) => x.id === "kabulonga-house")!;
    expect(l.rooms.find((r) => r.id === "aurora")!.available).toBe(1);
    expect(audit()[0]).toMatchObject({
      area: "listings",
      entityId: "kabulonga-house",
      action: "availability",
      summary: "Aurora: 3 → 1 free",
    });
  });
  it("saves an uploaded photo without saving other editor changes", async () => {
    const before = readListingDb().listings.find((l) => l.id === "kabulonga-house")!;
    const photo = { id: "new-photo", src: "https://example.test/photo.webp", alt: "Bedroom" };

    expect(await saveUploadedListingPhoto(before.id, photo, universitiesFixture.campuses)).toBe(true);

    const saved = readListingDb().listings.find((l) => l.id === before.id)!;
    expect(saved.photos).toContainEqual(photo);
    expect(saved.title).toBe(before.title);
    expect(await saveUploadedListingPhoto(before.id, photo, universitiesFixture.campuses)).toBe(true);
    expect(readListingDb().listings.find((l) => l.id === before.id)!.photos).toHaveLength(
      before.photos.length + 1,
    );
  });
  it("blocks going live with missing parts and says why", () => {
    const problems = setListingStatus("chalala-annex", "live", universitiesFixture.campuses);
    expect(problems).toContain("Add at least one photo");
    expect(readListingDb().listings.find((x) => x.id === "chalala-annex")!.status).toBe("draft");
  });
  it("unlinking a campus removes it from listings", () => {
    expect(unlinkCampus("unza-ridgeway", "Ridgeway")).toBe(1);
    expect(
      readListingDb().listings.some((l) => l.campuses.some((c) => c.campusId === "unza-ridgeway")),
    ).toBe(false);
  });
  it("verified needs the NRC and ownership checks", () => {
    expect(verificationMissing({ id: true, ownership: false, visited: true })).toEqual([
      "Proof they own or manage the home",
    ]);
    expect(
      setVerification("ll-ruth", "verified", { id: true, ownership: false, visited: false }),
    ).toHaveLength(1);
    expect(
      setVerification("ll-ruth", "verified", { id: true, ownership: true, visited: false }),
    ).toEqual([]);
    expect(readLandlordDb().landlords.find((l) => l.id === "ll-ruth")!.verification).toBe(
      "verified",
    );
  });
});

describe("list pages: search params, sorting and quick edits", () => {
  it("reads the Listings search params and drops unknown values", () => {
    expect(
      listingsSearch({ status: "live", listing: "kabulonga-house", add: "1", other: "x" }),
    ).toEqual({ status: "live", listing: "kabulonga-house", add: true });
    expect(listingsSearch({ status: "nope", listing: "", add: "0" })).toEqual({});
  });
  it("reads the Landlords and Universities search params", () => {
    expect(landlordsSearch({ status: "deactivated", landlord: "ll-ruth" })).toEqual({
      status: "deactivated",
      landlord: "ll-ruth",
    });
    expect(landlordsSearch({ status: "all", add: true })).toEqual({ add: true });
    expect(universitiesSearch({ university: "unza", add: 1 })).toEqual({
      university: "unza",
      add: true,
    });
    expect(universitiesSearch({ university: 3 })).toEqual({});
  });
  it("groups landlords: deactivated wins over verification", () => {
    expect(landlordGroup({ active: true, verification: "pending" })).toBe("pending");
    expect(landlordGroup({ active: false, verification: "verified" })).toBe("deactivated");
  });
  it("sorts listings by oldest update first by default, or by rooms free", () => {
    const a = listing({ id: "a", title: "B", updatedAt: "2026-10-01T00:00:00Z" });
    const b = listing({
      id: "b",
      title: "A",
      updatedAt: "2026-11-01T00:00:00Z",
      rooms: [{ id: "r", name: "x", price: 1, available: 5, availableFrom: "", photos: [] }],
    });
    expect(sortListings([b, a], "oldest-update").map((l) => l.id)).toEqual(["a", "b"]);
    expect(sortListings([a, b], "newest-update").map((l) => l.id)).toEqual(["b", "a"]);
    expect(sortListings([a, b], "name").map((l) => l.id)).toEqual(["b", "a"]);
    expect(sortListings([a, b], "most-free").map((l) => l.id)).toEqual(["b", "a"]);
  });
  it("lists only the rooms whose free count changed, as whole numbers of 0 or more", () => {
    const l = listing({
      rooms: [
        { id: "r1", name: "Single", price: 1, available: 2, availableFrom: "", photos: [] },
        { id: "r2", name: "Double", price: 1, available: 0, availableFrom: "", photos: [] },
      ],
    });
    expect(availabilityChanges(l, { r1: 2, r2: 0 })).toEqual([]);
    expect(availabilityChanges(l, { r1: 3, r2: -4 })).toEqual([{ roomId: "r1", available: 3 }]);
  });
  it("lists campus cities once, A–Z", () => {
    expect(campusCities(universitiesFixture)).toEqual(["Kabwe", "Kitwe", "Lusaka", "Ndola"]);
  });
  it("writes a friendly check-in message with first names", () => {
    expect(checkInText("Grace Banda", "Rhodes Park flat", "Bupe Sakala")).toMatch(
      /^Hi Grace, it's Bupe from Instay Homes\. Quick check on Rhodes Park flat/,
    );
  });
});

import { autoLinkCampuses as _auto } from "@/lib/admin-listings";
import { toPlaces as _toPlaces } from "@/lib/mapbox";
describe("address search and nearby campuses", () => {
  it("shortens a Mapbox feature to address, city, country", () => {
    const [p] = _toPlaces([
      {
        geometry: { coordinates: [28.3, -15.4] },
        properties: {
          name: "Kabulonga Road",
          place_formatted: "Lusaka, Zambia",
          context: { neighborhood: { name: "Kabulonga" }, place: { name: "Lusaka" } },
        },
      },
    ]);
    expect(p).toMatchObject({
      label: "Kabulonga Road, Lusaka, Zambia",
      area: "Kabulonga",
      city: "Lusaka",
      lat: -15.4,
      lng: 28.3,
    });
  });
  it("links only campuses within the radius, nearest first", () => {
    const l = { lat: -15.4, lng: 28.3, campuses: [] } as never;
    const near = { id: "a", lat: -15.41, lng: 28.3 };
    const far = { id: "b", lat: -14.0, lng: 28.3 };
    const out = _auto(l, [far, near] as never);
    expect(out.campuses.map((c) => c.campusId)).toEqual(["a"]);
  });
});
