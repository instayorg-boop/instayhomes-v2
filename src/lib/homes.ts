// Homes students can browse. They come from the database (src/lib/db/homes.ts) into a small
// in-memory catalog; the helpers at the bottom (homeById, searchHomes, homeCard...) read it.
// The hard-coded `homes` array below is DEMO DATA, kept ONLY as a fallback for when the database
// is not configured, errors or has no live listings yet (and as the tests' fixture).
import { useEffect, useSyncExternalStore } from "react";
import { universityById } from "@/lib/universities";
import { dbConfigured } from "@/lib/db/client";
import { fetchLiveHomes, getLandlordContact } from "@/lib/db/homes";
import type { VideoTour } from "@/lib/video";

export type Photo = { src: string; alt: string };

export type RoomDeposit = "month" | number;

export type Room = {
  id: string;
  name: string;
  shortName: string;
  price: number;
  /** How many students share the room. Missing or 1 means the student has it to themselves. */
  sharing?: number;
  /** This room's deposit: "month" for one month's rent, a kwacha amount, or 0 for none.
   *  Missing: the home's deposit applies. */
  deposit?: RoomDeposit;
  size: string;
  bed: string;
  floor: string;
  available: string;
  availableRooms: number;
  description: string;
  features: string[];
  images: Photo[];
};

export type HomeType = "Hostel" | "Boarding house" | "Apartment";
export type Gender = "mixed" | "male" | "female";

export type Home = {
  id: string;
  title: string;
  /** Short name used in breadcrumbs and the gallery title. */
  shortTitle: string;
  area: string;
  city: string;
  type: HomeType;
  gender: Gender;
  rating: string;
  /** "listed", or "removed" once the landlord takes it down (links to it still work). */
  status: "listed" | "removed";
  universities: { id: string; distance: string }[];
  photos: Photo[];
  /** One video tour of the home (a YouTube link). Optional: most homes start with photos only. */
  video?: VideoTour;
  rooms: Room[];
  /** True for homes loaded from the database (their landlord contact is fetched separately). */
  fromDb?: boolean;
  /** What the home offers and its rules. Missing: the listing shows the standard set below. */
  offers?: string[];
  rules?: string[];
  about: string;
  deposit: string;
  minStay: string;
  bills: string;
  /** The landlord is verified AND active (from listings.landlord_verified). Missing means not verified. */
  landlordVerified?: boolean;
  landlord: {
    firstName: string;
    photo: string;
    years: number;
    /** WhatsApp number. Empty when the landlord only takes calls. */
    whatsapp: string;
    /** Number for calls (often the same as WhatsApp). */
    phone: string;
  };
};

const img = (id: string, width = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;
const photo = (id: string, alt: string): Photo => ({ src: img(id), alt });
const face = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=160&h=160&q=80`;

/** The home's first photo at a larger size, for the hero and link previews. */
export const heroImage = img("photo-1522708323590-d24dbb6b0267", 1600);

const kalunduRooms: Room[] = [
  {
    id: "aurora",
    name: "Room 1 · Aurora",
    shortName: "Aurora",
    price: 2500,
    deposit: "month",
    size: "18 m²",
    bed: "Double bed",
    floor: "Ground floor",
    available: "Available now",
    availableRooms: 3,
    description: "A calm, sunlit room with space to study and plenty of storage.",
    features: ["Study desk", "Wardrobe", "Blackout curtains", "Bed linen included"],
    images: [
      photo("photo-1505693416388-ac5ce068fe85", "Aurora double bed and bedside tables"),
      photo("photo-1560185893-a55cbc8c57e8", "Aurora furnished sleeping area"),
      photo("photo-1522771739844-6a9f6d5f14af", "Aurora bedroom and study desk"),
    ],
  },
  {
    id: "linden",
    name: "Room 2 · Linden",
    shortName: "Linden",
    price: 2800,
    deposit: 1500,
    size: "20 m²",
    bed: "Queen bed",
    floor: "First floor",
    available: "Available from 1 Feb",
    availableRooms: 2,
    description: "The largest room in the house, with a reading corner and a view over the garden.",
    features: ["Reading chair", "Large wardrobe", "Study desk", "Garden view"],
    images: [
      photo("photo-1616594039964-ae9021a400a0", "Linden queen bed and reading corner"),
      photo("photo-1590490360182-c33d57733427", "Linden bedroom with garden view"),
      photo("photo-1618773928121-c32242e63f39", "Linden bedroom and storage"),
    ],
  },
  {
    id: "willow",
    name: "Room 3 · Willow",
    shortName: "Willow",
    price: 2200,
    deposit: 500,
    size: "15 m²",
    bed: "Double bed",
    floor: "First floor",
    available: "Available from 15 Jan",
    availableRooms: 1,
    description: "A cosy, practical room with a compact desk and open shelving.",
    features: ["Compact desk", "Open shelving", "Wardrobe", "Bed linen included"],
    images: [
      photo("photo-1617104678098-de229db51175", "Willow double bedroom"),
      photo("photo-1595526114035-0d45ed16cfbf", "Willow bedroom and compact desk"),
      photo("photo-1591088398332-8a7791972843", "Willow bedroom and shelving"),
    ],
  },
];

/** A simple room for the other demo homes. */
function room(
  id: string,
  name: string,
  price: number,
  available: string,
  availableRooms: number,
  bed: string,
  size: string,
  pics: string[],
): Room {
  return {
    id,
    name,
    shortName: name,
    price,
    // Demo rooms say it in the name: "Shared room for 3".
    sharing: Number(/for (\d+)/.exec(name)?.[1] ?? 1),
    size,
    bed,
    floor: "Ground floor",
    available,
    availableRooms,
    description: "",
    features: [],
    images: pics.map((id2, i) => photo(id2, `${name}, photo ${i + 1}`)),
  };
}

/** DEMO FALLBACK: shown only when the database has nothing to show. Not real listings. */
export const homes: Home[] = [
  {
    id: "kalundu-house",
    title: "Shared student house in Kalundu",
    shortTitle: "Kalundu house",
    area: "Kalundu",
    city: "Lusaka",
    type: "Boarding house",
    gender: "mixed",
    rating: "4.8",
    status: "listed",
    universities: [
      { id: "unza", distance: "1.4 km" },
      { id: "chreso", distance: "4.1 km" },
      { id: "unilus", distance: "6.2 km" },
    ],
    photos: [
      photo("photo-1522708323590-d24dbb6b0267", "Open-plan living room and kitchen"),
      photo("photo-1560448204-e02f11c3d0e2", "Dining area beside the kitchen"),
      photo("photo-1560185008-b033106af5c3", "Bright shared lounge"),
      photo("photo-1560185127-6ed189bf02f4", "Modern fitted kitchen"),
      photo("photo-1600607687939-ce8a6c25118c", "Comfortable shared sitting area"),
      photo("photo-1600566753086-00f18fb6b3ea", "Kitchen with generous counter space"),
    ],
    // DEMO: a public university accommodation tour as a stand-in until this home has its own.
    video: { url: "https://www.youtube.com/watch?v=P6gFWVAWIqU" },
    rooms: kalunduRooms,
    about:
      "A bright, secure house on a quiet street in Kalundu, a short walk from the UNZA Great East Road campus. Cook in the shared kitchen, study in the lounge, or retreat to your own room. Shops and minibuses are a few minutes away.",
    deposit: "1 month's rent",
    minStay: "1 semester",
    bills: "Water and electricity included",
    landlordVerified: true,
    landlord: {
      firstName: "Chanda",
      photo: face("photo-1531123897727-8f129e1688ce"),
      years: 2,
      whatsapp: "+260 97 123 4545",
      phone: "+260 97 123 4545",
    },
  },
  {
    id: "great-east-road-hostel",
    title: "Student hostel on Great East Road",
    shortTitle: "Great East Road hostel",
    area: "Munali",
    city: "Lusaka",
    type: "Hostel",
    gender: "female",
    rating: "4.6",
    status: "listed",
    universities: [{ id: "unza", distance: "0.6 km" }],
    photos: [
      photo("photo-1560185007-cde436f6a4d0", "Hostel common room"),
      photo("photo-1560184897-ae75f418493e", "Shared kitchen"),
      photo("photo-1560185009-5bf9f2849488", "Study area"),
    ],
    rooms: [
      room("shared-two", "Shared room for 2", 1200, "Available now", 4, "2 single beds", "16 m²", [
        "photo-1595526114035-0d45ed16cfbf",
      ]),
      room("single", "Single room", 1900, "Available from 1 Jan", 2, "Single bed", "11 m²", [
        "photo-1617104678098-de229db51175",
      ]),
    ],
    about:
      "A female-only hostel right across from the UNZA main gate, with a guard at night, a study room and Wi-Fi.",
    deposit: "K500",
    minStay: "1 semester",
    bills: "Wi-Fi, water and electricity included",
    landlordVerified: true,
    landlord: {
      firstName: "Mutale",
      photo: face("photo-1573496359142-b8d87734a5a2"),
      years: 3,
      whatsapp: "+260 96 220 3311",
      phone: "+260 96 220 3311",
    },
  },
  {
    id: "chudleigh-rooms",
    title: "Quiet rooms in Chudleigh",
    shortTitle: "Chudleigh rooms",
    area: "Chudleigh",
    city: "Lusaka",
    type: "Boarding house",
    gender: "male",
    rating: "4.5",
    status: "listed",
    universities: [
      { id: "unza", distance: "2.3 km" },
      { id: "unilus", distance: "3.1 km" },
    ],
    photos: [
      photo("photo-1600607687939-ce8a6c25118c", "Sitting room"),
      photo("photo-1560185127-6ed189bf02f4", "Kitchen"),
    ],
    rooms: [
      room("room-a", "Single room", 1600, "Available now", 2, "Single bed", "12 m²", [
        "photo-1505693416388-ac5ce068fe85",
      ]),
    ],
    about:
      "Three rooms in a family house with a separate entrance. The landlord lives next door and takes calls, not WhatsApp.",
    deposit: "1 month's rent",
    minStay: "3 months",
    bills: "Electricity extra (prepaid meter)",
    // No WhatsApp: this landlord only takes calls.
    landlordVerified: true,
    landlord: {
      firstName: "Bwalya",
      photo: face("photo-1507003211169-0a1dd7228f2d"),
      years: 1,
      whatsapp: "",
      phone: "+260 96 555 0192",
    },
  },
  {
    id: "longacres-apartment",
    title: "Two-bedroom apartment in Longacres",
    shortTitle: "Longacres apartment",
    area: "Longacres",
    city: "Lusaka",
    type: "Apartment",
    gender: "mixed",
    rating: "4.9",
    status: "listed",
    universities: [
      { id: "cavendish", distance: "0.9 km" },
      { id: "zcas", distance: "1.8 km" },
      { id: "unilus", distance: "4.0 km" },
    ],
    photos: [
      photo("photo-1560448204-e02f11c3d0e2", "Living and dining room"),
      photo("photo-1600566753086-00f18fb6b3ea", "Kitchen"),
    ],
    rooms: [
      room("bedroom-1", "Bedroom 1", 3200, "Available now", 1, "Double bed", "16 m²", [
        "photo-1616594039964-ae9021a400a0",
      ]),
      room("bedroom-2", "Bedroom 2", 3000, "Available now", 0, "Double bed", "14 m²", [
        "photo-1590490360182-c33d57733427",
      ]),
    ],
    about:
      "A modern ground-floor flat shared by two students, with a parking bay and backup water.",
    deposit: "1 month's rent",
    minStay: "6 months",
    bills: "Bills split between tenants",
    landlordVerified: true,
    landlord: {
      firstName: "Natasha",
      photo: face("photo-1544005313-94ddf0286df2"),
      years: 4,
      whatsapp: "+260 97 700 8822",
      phone: "+260 97 700 8822",
    },
  },
  {
    id: "kabulonga-studios",
    title: "Garden studios in Kabulonga",
    shortTitle: "Kabulonga studios",
    area: "Kabulonga",
    city: "Lusaka",
    type: "Apartment",
    gender: "mixed",
    rating: "4.7",
    status: "listed",
    universities: [
      { id: "unilus", distance: "1.2 km" },
      { id: "zcas", distance: "3.0 km" },
    ],
    photos: [photo("photo-1560185893-a55cbc8c57e8", "Studio with garden view")],
    rooms: [
      room("studio", "Studio", 3500, "Available from 1 Feb", 2, "Double bed", "24 m²", [
        "photo-1560185893-a55cbc8c57e8",
        "photo-1522771739844-6a9f6d5f14af",
      ]),
    ],
    about:
      "Self-contained studios with their own kitchenette and bathroom, set around a shared garden.",
    deposit: "1 month's rent",
    minStay: "6 months",
    bills: "Water included, electricity prepaid",
    landlordVerified: true,
    landlord: {
      firstName: "Joseph",
      photo: face("photo-1500648767791-00dcc994a43e"),
      years: 2,
      whatsapp: "+260 95 410 2200",
      phone: "+260 95 410 2200",
    },
  },
  {
    id: "riverside-hostel",
    title: "Riverside student hostel",
    shortTitle: "Riverside hostel",
    area: "Riverside",
    city: "Kitwe",
    type: "Hostel",
    gender: "mixed",
    rating: "4.6",
    status: "listed",
    universities: [
      { id: "cbu", distance: "0.8 km" },
      { id: "mukuba", distance: "5.0 km" },
    ],
    photos: [
      photo("photo-1560184897-ae75f418493e", "Hostel lounge"),
      photo("photo-1560185009-5bf9f2849488", "Study corner"),
    ],
    rooms: [
      room("shared-three", "Shared room for 3", 950, "Available now", 6, "3 single beds", "20 m²", [
        "photo-1595526114035-0d45ed16cfbf",
      ]),
      room("single", "Single room", 1500, "Available now", 1, "Single bed", "10 m²", [
        "photo-1617104678098-de229db51175",
      ]),
    ],
    about:
      "A busy, friendly hostel a short walk from CBU, with a study room and a cook on weekdays.",
    deposit: "K400",
    minStay: "1 semester",
    bills: "Included",
    landlordVerified: true,
    landlord: {
      firstName: "Mwansa",
      photo: face("photo-1506794778202-cad84cf45f1d"),
      years: 5,
      whatsapp: "+260 97 330 1188",
      phone: "+260 97 330 1188",
    },
  },
  {
    id: "parklands-house",
    title: "Rooms in a family house in Parklands",
    shortTitle: "Parklands house",
    area: "Parklands",
    city: "Kitwe",
    type: "Boarding house",
    gender: "female",
    rating: "4.8",
    status: "listed",
    universities: [
      { id: "cbu", distance: "2.4 km" },
      { id: "mukuba", distance: "3.5 km" },
    ],
    photos: [
      photo("photo-1600607687939-ce8a6c25118c", "Sitting room"),
      photo("photo-1560185127-6ed189bf02f4", "Kitchen"),
    ],
    rooms: [
      room("room-1", "Single room", 1400, "Available from 15 Jan", 2, "Single bed", "12 m²", [
        "photo-1505693416388-ac5ce068fe85",
      ]),
    ],
    about: "Two rooms for female students in a quiet family home, with meals available.",
    deposit: "1 month's rent",
    minStay: "1 semester",
    bills: "Included",
    landlordVerified: true,
    landlord: {
      firstName: "Grace",
      photo: face("photo-1580489944761-15a19d654956"),
      years: 1,
      whatsapp: "+260 96 880 4400",
      phone: "+260 96 880 4400",
    },
  },
  {
    id: "mulungushi-hostel",
    title: "Hostel near Mulungushi University",
    shortTitle: "Mulungushi hostel",
    area: "Great North Road",
    city: "Kabwe",
    type: "Hostel",
    gender: "mixed",
    rating: "4.4",
    status: "listed",
    universities: [{ id: "mulungushi", distance: "1.5 km" }],
    photos: [
      photo("photo-1560185007-cde436f6a4d0", "Hostel common room"),
      photo("photo-1560184897-ae75f418493e", "Shared kitchen"),
    ],
    rooms: [
      room("shared-two", "Shared room for 2", 800, "Available now", 5, "2 single beds", "15 m²", [
        "photo-1595526114035-0d45ed16cfbf",
      ]),
    ],
    about: "A hostel on the Great North Road with transport to campus in the morning.",
    deposit: "K300",
    minStay: "1 semester",
    bills: "Included",
    landlordVerified: true,
    landlord: {
      firstName: "Peter",
      photo: face("photo-1472099645785-5658abf4ff4e"),
      years: 2,
      whatsapp: "+260 97 600 1122",
      phone: "+260 97 600 1122",
    },
  },
  {
    // Taken down by the landlord: old links and saved hearts show "no longer listed".
    id: "ibex-hill-room",
    title: "Room with en-suite in Ibex Hill",
    shortTitle: "Ibex Hill room",
    area: "Ibex Hill",
    city: "Lusaka",
    type: "Boarding house",
    gender: "mixed",
    rating: "4.7",
    status: "removed",
    universities: [{ id: "unilus", distance: "2.8 km" }],
    photos: [photo("photo-1618773928121-c32242e63f39", "En-suite bedroom")],
    rooms: [
      room("en-suite", "En-suite room", 2600, "Available now", 0, "Double bed", "17 m²", [
        "photo-1618773928121-c32242e63f39",
      ]),
    ],
    about: "",
    deposit: "1 month's rent",
    minStay: "6 months",
    bills: "Included",
    landlordVerified: true,
    landlord: {
      firstName: "Esther",
      photo: face("photo-1438761681033-6461ffad8d80"),
      years: 1,
      whatsapp: "+260 97 000 0000",
      phone: "+260 97 000 0000",
    },
  },
];

/** The demo's first home (fallback and test fixture). Pages use currentDefaultHome(). */
export const defaultHome = homes[0]!;

// ---------- the catalog: database homes, with the demo array as a fallback ----------

type CatalogState = {
  status: "loading" | "ready";
  /** "database" whenever a database is configured (even with no homes); "demo" only when none is. */
  source: "database" | "demo";
  /** The database call failed (the catalog is empty). */
  failed: boolean;
};

const initialState: CatalogState = { status: "loading", source: "demo", failed: false };
let catalog: Home[] = homes;
let state: CatalogState = initialState;
let loadedAt = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
/** Homes whose landlord contact has been fetched (or failed), so each is asked for once. */
const landlordDone = new Set<string>();
const landlordInflight = new Map<string, Promise<void>>();

function setState(next: Partial<CatalogState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

const REFRESH_MS = 60_000;

/** Loads live homes into the catalog (once, then again after a minute). Never rejects. */
export function loadCatalog(force = false): Promise<void> {
  if (inflight) return inflight;
  if (!force && state.status === "ready" && Date.now() - loadedAt < REFRESH_MS) {
    return Promise.resolve();
  }
  inflight = (async () => {
    if (!dbConfigured) {
      catalog = homes;
      setState({ status: "ready", source: "demo", failed: false });
      return;
    }
    try {
      const live = await fetchLiveHomes();
      if (live.length > 0) {
        const contacts = new Map(
          catalog.filter((h) => landlordDone.has(h.id)).map((h) => [h.id, h.landlord]),
        );
        catalog = live.map((h) =>
          contacts.has(h.id) ? { ...h, landlord: contacts.get(h.id)! } : h,
        );
        setState({ status: "ready", source: "database", failed: false });
      } else {
        // The database is connected and has no live homes: show that, never demo homes.
        catalog = [];
        setState({ status: "ready", source: "database", failed: false });
      }
    } catch (error) {
      console.warn("Could not load homes from the database.", error);
      catalog = [];
      setState({ status: "ready", source: "database", failed: true });
    }
    loadedAt = Date.now();
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

/**
 * Browser only: puts a home the route loader already fetched into the catalog, so its landlord
 * contact can be loaded for it and the page need not wait for the full catalog. Never called on
 * the server (the catalog is module state shared by every request there).
 */
export function seedHome(home: Home) {
  if (typeof window === "undefined" || !home.fromDb) return;
  const existing = catalog.find((h) => h.id === home.id);
  if (existing?.fromDb) return;
  catalog = existing ? catalog.map((h) => (h.id === home.id ? home : h)) : [...catalog, home];
}

/** Fetches the landlord's contact for one database home (server function) and stores it. */
function ensureLandlord(id: string): Promise<void> {
  const home = catalog.find((h) => h.id === id);
  if (!home?.fromDb || landlordDone.has(id)) return Promise.resolve();
  const running = landlordInflight.get(id);
  if (running) return running;
  const job = getLandlordContact({ data: { listingId: id } })
    .then((landlord) => {
      if (landlord) catalog = catalog.map((h) => (h.id === id ? { ...h, landlord } : h));
    })
    .catch((error) => console.warn("Could not load the landlord's details.", error))
    .finally(() => {
      landlordDone.add(id);
      landlordInflight.delete(id);
      setState({});
    });
  landlordInflight.set(id, job);
  return job;
}

/**
 * Subscribes a component to the catalog and starts loading it. `loading` is true until homes
 * have loaded and, for each id in `withLandlords`, until that home's landlord contact has too.
 * Render a skeleton while `loading`; the helpers below read the catalog.
 */
export function useCatalog(withLandlords: (string | null | undefined)[] = []) {
  const snapshot = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => initialState,
  );
  const key = withLandlords.join(",");
  useEffect(() => {
    void loadCatalog().then(() => {
      for (const id of key.split(",")) if (id) void ensureLandlord(id);
    });
  }, [key]);
  const waiting = withLandlords.some((id) => {
    const home = id ? catalog.find((h) => h.id === id) : null;
    return Boolean(home?.fromDb) && !landlordDone.has(home!.id);
  });
  return { ...snapshot, loading: snapshot.status === "loading" || waiting };
}

export const isCatalogReady = () => state.status === "ready";

/** The home shown when a link names none: the first in the catalog. */
export const currentDefaultHome = () => catalog[0] ?? defaultHome;

export const homeById = (id: string | null | undefined) =>
  catalog.find((home) => home.id === id) ?? null;

export const isListed = (home: Home) => home.status === "listed";

/** Rooms that still have space. */
export const openRooms = (home: Home) => home.rooms.filter((r) => r.availableRooms > 0);
export const roomsLeft = (home: Home) =>
  openRooms(home).reduce((total, r) => total + r.availableRooms, 0);
export const soonestRoom = (home: Home) =>
  openRooms(home).find((r) => r.available === "Available now") ?? openRooms(home)[0] ?? null;
export const fromPrice = (home: Home) =>
  home.rooms.length === 0
    ? 0
    : Math.min(...(openRooms(home).length ? openRooms(home) : home.rooms).map((r) => r.price));

export const formatKwacha = (amount: number) => `K${amount.toLocaleString("en")}`;
export const placeName = (home: Home) => `${home.area}, ${home.city}`;

/** What a search card needs. */
export type HomeCard = {
  id: string;
  title: string;
  area: string;
  type: HomeType;
  price: number;
  size: string;
  available: string;
  availableRooms: number;
  rating: string;
  image: string;
  removed?: boolean;
  /** The landlord is verified (and active). The card shows its badge only then. */
  landlordVerified?: boolean;
  /** Who the home is for. Missing on dev stress-test cards. */
  gender?: Gender;
  /** Rooms with space (or all rooms when it's full), for the room-type and price filters. */
  rooms?: { sharing: number; price: number }[];
};

export function homeCard(home: Home): HomeCard {
  const soonest = soonestRoom(home);
  return {
    id: home.id,
    title: home.title,
    area: placeName(home),
    type: home.type,
    price: fromPrice(home),
    size: home.rooms[0]?.size ?? "",
    available: soonest?.available ?? "Fully booked",
    availableRooms: roomsLeft(home),
    rating: home.rating,
    image: home.photos[0]?.src ?? "",
    removed: home.status === "removed",
    ...(home.landlordVerified ? { landlordVerified: true } : {}),
    gender: home.gender,
    rooms: (openRooms(home).length ? openRooms(home) : home.rooms).map((r) => ({
      sharing: r.sharing ?? 1,
      price: r.price,
    })),
  };
}

/** Listed homes near a university, nearest first. */
export function homesNear(universityId: string) {
  const km = (home: Home) =>
    parseFloat(home.universities.find((u) => u.id === universityId)?.distance ?? "99");
  return catalog
    .filter((home) => isListed(home) && home.universities.some((u) => u.id === universityId))
    .sort((a, b) => km(a) - km(b));
}

/** Free-text search over title, area, city and nearby universities. Empty query: every listed home. */
export function searchHomes(query: string) {
  const q = query.trim().toLowerCase();
  const listed = catalog.filter(isListed);
  if (!q) return listed;
  return listed.filter((home) => {
    const uniNames = home.universities.flatMap((u) => {
      const uni = universityById(u.id);
      return uni ? [uni.name, uni.short] : [];
    });
    return [home.title, home.area, home.city, home.type, ...uniNames].some((field) =>
      field.toLowerCase().includes(q),
    );
  });
}

/** Other listed homes for "Similar homes": same university first, then same city. */
export function similarHomes(home: Home, count = 3) {
  const uniIds = home.universities.map((u) => u.id);
  const others = catalog.filter((h) => h.id !== home.id && isListed(h));
  const score = (h: Home) =>
    (h.universities.some((u) => uniIds.includes(u.id)) ? 2 : 0) + (h.city === home.city ? 1 : 0);
  return [...others].sort((a, b) => score(b) - score(a)).slice(0, count);
}

/** The message is written for them: they only have to press send in WhatsApp. */
export function contactMessage(home: Home, room: Room | null) {
  return room
    ? `Hi! I found ${room.shortName} (${formatKwacha(room.price)}/month) at your ${home.shortTitle} on Instayhomes. Is it still available?`
    : `Hi! I found your ${home.shortTitle} on Instayhomes. Which rooms are still available?`;
}
