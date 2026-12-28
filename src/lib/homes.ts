// Homes students can browse. They come from the database (src/lib/db/homes.ts) into a small
// in-memory catalog; the helpers at the bottom (homeById, searchHomes, homeCard...) read it.
// Nothing is hard-coded: with no database, or no live listings, the catalog is simply empty.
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
  /** This room's security deposit: "month" for one month's rent, a kwacha amount, or 0 for none.
   *  Missing: the home's security deposit applies. */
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

export type HomeCampus = { id: string; universityId: string; name: string; distance: string };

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
  universities: { id: string; distance: string; campusName?: string }[];
  /** Active campus links for campus-specific search and nearest-campus sorting. */
  campuses?: HomeCampus[];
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
  /** Featured by Instay (listings.featured): shown first in search, on the larger card. */
  featured?: boolean;
  /** When it was featured (listings.featured_at). Featured longest shows first. */
  featuredSince?: string;
  /**
   * The home's map position rounded to 2 decimal places (about 1 km, neighbourhood level), for
   * search engines. The exact position never goes into a Home, so it can't reach page HTML.
   */
  approxGeo?: { lat: number; lng: number };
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

// ---------- the catalog: homes from the database ----------

type CatalogState = {
  status: "loading" | "ready";
  /** "database" whenever a database is configured (even with no homes); "none" when it is not. */
  source: "database" | "none";
  /** The database call failed (the catalog is empty). */
  failed: boolean;
};

const initialState: CatalogState = { status: "loading", source: "none", failed: false };
let catalog: Home[] = [];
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
      catalog = [];
      setState({ status: "ready", source: "none", failed: false });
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
        // The database is connected and has no live homes: show that.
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
 * Re-reads every loaded landlord contact (without blanking the page). Call after access starts or
 * ends: the server only returns real numbers to someone with a running plan.
 */
export function refreshLandlordContacts(): Promise<void> {
  const ids = [...landlordDone];
  return Promise.all(
    ids.map((id) =>
      getLandlordContact({ data: { listingId: id } })
        .then((landlord) => {
          if (landlord) catalog = catalog.map((h) => (h.id === id ? { ...h, landlord } : h));
        })
        .catch((error) => console.warn("Could not refresh the landlord's details.", error)),
    ),
  ).then(() => setState({}));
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

/** The home shown when a link names none: the first in the catalog, or null when there are none. */
export const currentDefaultHome = (): Home | null => catalog[0] ?? null;

/** TEST ONLY: puts fixture homes straight into the catalog. App code never calls this. */
export function seedCatalogForTests(list: Home[]) {
  catalog = list;
  loadedAt = Date.now();
  state = { status: "ready", source: "database", failed: false };
}

export const homeById = (id: string | null | undefined) =>
  catalog.find((home) => home.id === id) ?? null;

export const isListed = (home: Home) => home.status === "listed";

/** Rooms that still have space. */
export const openRooms = (home: Home) => home.rooms.filter((r) => r.availableRooms > 0);
export const roomsLeft = (home: Home) =>
  openRooms(home).reduce((total, r) => total + r.availableRooms, 0);
/** Every room is taken. A home with no rooms listed yet is not "full": students can still ask. */
export const isFullyBooked = (home: Home) => home.rooms.length > 0 && roomsLeft(home) === 0;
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
  rooms?: { sharing: number; price: number; title?: string }[];
  /** Set in a university search: the searched university (or campus) and how far it is. */
  near?: { name: string; distance: string };
  /** Featured homes only: what the larger featured card shows beyond the normal card. */
  featured?: {
    /** Highest open room price, when it differs from the lowest. */
    priceTo?: number;
    /** Nearest campus, e.g. { name: "UNILUS Silverest", distance: "0.6 km" }. */
    nearest?: { name: string; distance: string };
    video?: VideoTour;
    photoCount: number;
    /** When it was featured, so the home featured longest stays on top. */
    since?: string;
  };
};

/** Highest price among the rooms a card prices from. */
const toPrice = (home: Home) =>
  home.rooms.length === 0
    ? 0
    : Math.max(...(openRooms(home).length ? openRooms(home) : home.rooms).map((r) => r.price));

/** A campus as students say it: "UNILUS Silverest", without the bracketed place detail. */
const campusLabel = (short?: string, campusName?: string) => {
  const campus = campusName?.replace(/\s*\([^)]*\)\s*$/, "").trim();
  if (short && campus?.toLowerCase().startsWith(`${short.toLowerCase()} `)) return campus;
  return [short, campus].filter(Boolean).join(" ");
};

/** The home's nearest campus, named as students say it ("UNILUS Silverest"). */
const nearestCampus = (home: Home) => {
  const nearest = [...home.universities].sort(
    (a, b) => parseFloat(a.distance) - parseFloat(b.distance),
  )[0];
  if (!nearest) return undefined;
  const uni = universityById(nearest.id);
  const name = campusLabel(uni?.short, nearest.campusName);
  return name ? { name, distance: nearest.distance } : undefined;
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
      title: [r.name, r.shortName].filter(Boolean).join(" "),
    })),
    ...(home.featured && home.status === "listed"
      ? {
          featured: {
            ...(toPrice(home) > fromPrice(home) ? { priceTo: toPrice(home) } : {}),
            ...(nearestCampus(home) ? { nearest: nearestCampus(home) } : {}),
            ...(home.video ? { video: home.video } : {}),
            photoCount: home.photos.length,
            ...(home.featuredSince ? { since: home.featuredSince } : {}),
          },
        }
      : {}),
  };
}

/** A card for a university search: its distance is to the searched university or campus. */
export function homeCardNear(
  home: Home,
  university: { id: string; short: string },
  campusId?: string,
): HomeCard {
  const campus = campusId
    ? home.campuses?.find((c) => c.id === campusId && c.universityId === university.id)
    : undefined;
  const nearest = home.universities.find((u) => u.id === university.id);
  const distance = campus?.distance ?? nearest?.distance;
  const card = homeCard(home);
  if (!distance) return card;
  const name = campusLabel(university.short, campus?.name ?? nearest?.campusName);
  return { ...card, near: { name, distance } };
}

/**
 * Featured homes first, the one featured longest on top (unknown dates after known ones). The
 * rest keep the order they came in.
 */
export const featuredFirst = <T extends { featured?: { since?: string } }>(cards: readonly T[]) => {
  const since = (card: T) => card.featured?.since ?? "\uffff";
  return [
    ...cards
      .filter((card) => card.featured)
      .map((card, index) => ({ card, index }))
      .sort((a, b) => since(a.card).localeCompare(since(b.card)) || a.index - b.index)
      .map(({ card }) => card),
    ...cards.filter((card) => !card.featured),
  ];
};

/** Kilometres from a home to a university or selected campus (99 when unknown). */
export const kmTo = (home: Home, universityId: string, campusId?: string) =>
  parseFloat(
    campusId
      ? (home.campuses?.find(
          (campus) => campus.id === campusId && campus.universityId === universityId,
        )?.distance ?? "99")
      : (home.universities.find((u) => u.id === universityId)?.distance ?? "99"),
  );

/** Of these homes, the listed ones near a university or campus, nearest first. Pure. */
export const nearestFirst = (homes: readonly Home[], universityId: string, campusId?: string) =>
  homes
    .filter(
      (home) =>
        isListed(home) &&
        home.universities.some((u) => u.id === universityId) &&
        (!campusId ||
          home.campuses?.some(
            (campus) => campus.id === campusId && campus.universityId === universityId,
          )),
    )
    .sort((a, b) => kmTo(a, universityId, campusId) - kmTo(b, universityId, campusId));

/** Listed homes near a university or campus, nearest first. */
export const homesNear = (universityId: string, campusId?: string) =>
  nearestFirst(catalog, universityId, campusId);

/** Campuses with at least one listed home near the selected university. */
export function campusesNear(universityId: string) {
  const campuses = new Map<string, { id: string; name: string }>();
  for (const home of catalog) {
    if (!isListed(home)) continue;
    for (const campus of home.campuses ?? []) {
      if (campus.universityId === universityId) {
        campuses.set(campus.id, { id: campus.id, name: campus.name });
      }
    }
  }
  return [...campuses.values()].sort((a, b) => a.name.localeCompare(b.name));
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
    ? `Hi! I found ${room.shortName} (${formatKwacha(room.price)}/month) at your ${home.shortTitle} on Instay Homes. Is it still available?`
    : `Hi! I found your ${home.shortTitle} on Instay Homes. Which rooms are still available?`;
}
