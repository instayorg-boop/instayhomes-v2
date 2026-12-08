// Test fixture: listings. Not used by app code.
import {
  withComputedDistances,
  type Listing,
  type ListingCampus,
  type ListingDb,
  type ListingPhoto,
} from "@/lib/admin-listings";
import { universitiesFixture } from "./universities";

const img0 = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=70`;
type AdminRoom = {
  id: string;
  name: string;
  price: number;
  available: number;
  availableFrom: string;
  photos: number;
};
type AdminListing = {
  id: string;
  title: string;
  city: string;
  area: string;
  university: string;
  distanceKm: number;
  gender: "Male" | "Female" | "Mixed";
  status: "live" | "hidden" | "draft";
  image: string;
  landlord: string;
  amenities: string[];
  rules: string[];
  rooms: AdminRoom[];
};

const adminListings: AdminListing[] = [
  {
    id: "kabulonga-house",
    title: "Kabulonga shared house",
    city: "Lusaka",
    area: "Kabulonga",
    university: "University of Zambia",
    distanceKm: 2.4,
    gender: "Mixed",
    status: "live",
    image: img0("photo-1522708323590-d24dbb6b0267"),
    landlord: "Daniel Mwale",
    amenities: ["Wi-Fi", "Washing machine", "Backup power", "Security guard"],
    rules: ["No smoking", "Quiet after 22:00", "Guests until 20:00"],
    rooms: [
      { id: "aurora", name: "Aurora", price: 2500, available: 3, availableFrom: "Now", photos: 3 },
      {
        id: "linden",
        name: "Linden",
        price: 2800,
        available: 2,
        availableFrom: "1 Feb",
        photos: 3,
      },
      {
        id: "willow",
        name: "Willow",
        price: 2200,
        available: 1,
        availableFrom: "15 Jan",
        photos: 3,
      },
    ],
  },
  {
    id: "rhodes-park-flat",
    title: "Rhodes Park ladies' flat",
    city: "Lusaka",
    area: "Rhodes Park",
    university: "University of Lusaka",
    distanceKm: 1.1,
    gender: "Female",
    status: "live",
    image: img0("photo-1560448204-e02f11c3d0e2"),
    landlord: "Grace Banda",
    amenities: ["Wi-Fi", "Study room", "Borehole water"],
    rules: ["Women only", "No pets"],
    rooms: [
      { id: "a", name: "Single room", price: 1900, available: 2, availableFrom: "Now", photos: 4 },
      { id: "b", name: "Shared room", price: 1400, available: 4, availableFrom: "Now", photos: 2 },
    ],
  },
  {
    id: "riverside-rooms",
    title: "Riverside student rooms",
    city: "Kitwe",
    area: "Riverside",
    university: "Copperbelt University",
    distanceKm: 3.0,
    gender: "Male",
    status: "hidden",
    image: img0("photo-1560185893-a55cbc8c57e8"),
    landlord: "Peter Chanda",
    amenities: ["Wi-Fi", "Parking"],
    rules: ["Men only", "No parties"],
    rooms: [
      { id: "a", name: "Ensuite", price: 2100, available: 1, availableFrom: "1 Mar", photos: 3 },
    ],
  },
  {
    id: "chalala-annex",
    title: "Chalala garden annex",
    city: "Lusaka",
    area: "Chalala",
    university: "Cavendish University",
    distanceKm: 4.6,
    gender: "Mixed",
    status: "draft",
    image: img0("photo-1600607687939-ce8a6c25118c"),
    landlord: "Ruth Phiri",
    amenities: ["Garden", "Backup power"],
    rules: ["No smoking"],
    rooms: [
      {
        id: "a",
        name: "Garden room",
        price: 2300,
        available: 0,
        availableFrom: "1 Apr",
        photos: 0,
      },
    ],
  },
];

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;
const pool = [
  "photo-1505693416388-ac5ce068fe85",
  "photo-1560185893-a55cbc8c57e8",
  "photo-1522771739844-6a9f6d5f14af",
  "photo-1616594039964-ae9021a400a0",
  "photo-1590490360182-c33d57733427",
  "photo-1618773928121-c32242e63f39",
];
const extra = ["photo-1556909114-f6e7ad7d3136", "photo-1584622650111-993a426fbf0a"]; // kitchen, bathroom

const landlordIdByName: Record<string, string> = {
  "Daniel Mwale": "ll-daniel",
  "Grace Banda": "ll-grace",
  "Peter Chanda": "ll-peter",
  "Ruth Phiri": "ll-ruth",
};
const seedExtra: Record<
  string,
  Pick<Listing, "lat" | "lng" | "homeType" | "updatedAt" | "createdAt" | "description"> & {
    campuses: ListingCampus[];
    noPhotos?: boolean;
  }
> = {
  "kabulonga-house": {
    lat: -15.4195,
    lng: 28.342,
    homeType: "Boarding house",
    createdAt: "2026-08-14T09:00:00Z",
    updatedAt: "2026-11-21T10:00:00Z",
    description: "A quiet shared house on a tarred road, a short bus ride from UNZA.",
    campuses: [
      { campusId: "unza-great-east-road", distanceKm: 3.1, manual: false },
      { campusId: "unza-ridgeway", distanceKm: 3.5, manual: false },
    ],
  },
  "rhodes-park-flat": {
    lat: -15.409,
    lng: 28.301,
    homeType: "Apartment",
    createdAt: "2026-09-03T09:00:00Z",
    updatedAt: "2026-10-20T12:00:00Z",
    description: "A women-only flat with a study room, walking distance to UNILUS.",
    campuses: [{ campusId: "unilus-main", distanceKm: 0.8, manual: true }],
  },
  "riverside-rooms": {
    lat: -12.815,
    lng: 28.229,
    homeType: "Hostel",
    createdAt: "2026-10-04T09:00:00Z",
    updatedAt: "2026-10-12T15:00:00Z",
    description: "Ensuite rooms for men near CBU's Riverside campus.",
    campuses: [{ campusId: "cbu-riverside", distanceKm: 1.9, manual: false }],
  },
  "chalala-annex": {
    lat: -15.464,
    lng: 28.363,
    homeType: "Boarding house",
    createdAt: "2026-11-18T09:00:00Z",
    updatedAt: "2026-11-26T09:00:00Z",
    description: "",
    campuses: [{ campusId: "cavendish-longacres", distanceKm: 7.4, manual: false }],
    noPhotos: true,
  },
};
const fromMap: Record<string, string> = {
  Now: "",
  "15 Jan": "2027-01-15",
  "1 Feb": "2027-02-01",
  "1 Mar": "2027-03-01",
  "1 Apr": "2027-04-01",
};
const genderMap = { Male: "male", Female: "female", Mixed: "mixed" } as const;

function seed(): ListingDb {
  return {
    listings: adminListings.map((s) =>
      withComputedDistances(seedOne(s), universitiesFixture.campuses),
    ),
  };
}

function seedOne(s: (typeof adminListings)[number]): Listing {
  const x = seedExtra[s.id];
  const photos: ListingPhoto[] = x?.noPhotos
    ? []
    : [
        { id: `${s.id}-p1`, src: s.image, alt: `${s.title}, outside` },
        ...extra.map((e, i) => ({
          id: `${s.id}-p${i + 2}`,
          src: img(e),
          alt: i === 0 ? "Kitchen" : "Bathroom",
        })),
      ];
  return {
    id: s.id,
    title: s.title,
    area: s.area,
    city: s.city,
    gender: genderMap[s.gender],
    homeType: x?.homeType ?? "Boarding house",
    landlordId: landlordIdByName[s.landlord] ?? null,
    description: x?.description ?? "",
    lat: x?.lat ?? null,
    lng: x?.lng ?? null,
    photos,
    coverPhotoId: photos[0]?.id ?? null,
    rooms: s.rooms.map((r) => ({
      id: r.id,
      name: r.name,
      price: r.price,
      available: r.available,
      availableFrom: fromMap[r.availableFrom] ?? "",
      photos: Array.from({ length: r.photos }, (_, i) => ({
        id: `${s.id}-${r.id}-p${i + 1}`,
        src: img(pool[i % pool.length]!),
        alt: `${r.name} room`,
      })),
    })),
    amenities: [...s.amenities],
    rules: [...s.rules],
    campuses: x?.campuses ?? [],
    status: s.status,
    createdAt: x?.createdAt ?? "2026-08-01T09:00:00Z",
    updatedAt: x?.updatedAt ?? "2026-08-01T09:00:00Z",
    publishedAt: s.status === "draft" ? null : (x?.createdAt ?? "2026-08-01T09:00:00Z"),
  };
}

export const listingsFixture: ListingDb = {
  listings: adminListings.map((s) =>
    withComputedDistances(seedOne(s), universitiesFixture.campuses),
  ),
};
