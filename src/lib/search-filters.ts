// Search filters as data: reading and writing them in the URL, and matching homes against them.
// The chips and panels that edit them live in src/components/search-filters.tsx.
import type { Gender, HomeCard, HomeType } from "@/lib/homes";

/** "1" is a single room; "6" is the highest sharing category. */
export type RoomKind = "1" | "2" | "3" | "4" | "5" | "6";
export type Filters = {
  gender?: Gender | undefined;
  min?: number | undefined;
  max?: number | undefined;
  rooms?: RoomKind[] | undefined;
  types?: HomeType[] | undefined;
};

// ---------- URL <-> filters ----------

const typeSlugs: Record<string, HomeType> = {
  hostel: "Hostel",
  "boarding-house": "Boarding house",
  apartment: "Apartment",
};
const slugOfType = (type: HomeType) =>
  Object.keys(typeSlugs).find((slug) => typeSlugs[slug] === type)!;
const list = (value: unknown) => (typeof value === "string" && value ? value.split(",") : []);
export const amount = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
};

/** Reads the filters from the search params (unknown values are dropped). */
export function readFilters(search: Record<string, unknown>): Filters {
  const gender = search["gender"];
  const rooms = list(search["rooms"]).filter((r): r is RoomKind =>
    ["1", "2", "3", "4", "5", "6"].includes(r),
  );
  const types = list(search["types"]).flatMap((slug) => (typeSlugs[slug] ? [typeSlugs[slug]] : []));
  return {
    gender: gender === "female" || gender === "male" || gender === "mixed" ? gender : undefined,
    min: amount(search["min"]),
    max: amount(search["max"]),
    rooms: rooms.length ? rooms : undefined,
    types: types.length ? types : undefined,
  };
}

/** The filters as search params, with empty ones left out of the URL. */
export type FilterParams = {
  gender?: Gender | undefined;
  min?: number | undefined;
  max?: number | undefined;
  rooms?: string | undefined;
  types?: string | undefined;
};

export function writeFilters(filters: Filters): FilterParams {
  return {
    gender: filters.gender,
    min: filters.min,
    max: filters.max,
    rooms: filters.rooms?.length ? filters.rooms.join(",") : undefined,
    types: filters.types?.length ? filters.types.map(slugOfType).join(",") : undefined,
  };
}

// ---------- matching ----------

const kindOf = (sharing: number): RoomKind => String(Math.min(Math.floor(sharing), 6)) as RoomKind;

function sharingFromTitle(title: string): number | undefined {
  const count =
    title.match(
      /\b([1-6])\s*\+?\s*(?:sharing|share|shared|people|persons?|pax|beds?|in\s+(?:(?:a|the)\s+)?room)\b/i,
    ) ?? title.match(/\b(?:for|shared by|accommodates?)\s*([1-6])\b/i);
  if (count) return Number(count[1]);
  return /\b(?:private|single)\b/i.test(title) ? 1 : undefined;
}

/**
 * How many share the room, or 0 when it isn't known. A saved 1 is also the default, so a
 * "Self-Contained Room" or "Ordinary Sharing Room" with no count isn't taken as a single room.
 */
function sharingOf(room: { sharing: number; title?: string }): number {
  const title = room.title ?? "";
  const named = sharingFromTitle(title);
  if (named !== undefined) return named;
  return room.sharing === 1 && /\b(?:self[\s-]*contained|sharing|shared)\b/i.test(title)
    ? 0
    : room.sharing;
}

/**
 * Homes with at least one room that fits the room type AND the price together. The card's
 * "From" price becomes the cheapest room that fits, so it matches what the student asked for.
 */
export function applyFilters(cards: HomeCard[], f: Filters): HomeCard[] {
  if (activeCount(f) === 0) return cards;
  return cards.flatMap((card) => {
    if (f.gender && card.gender && card.gender !== f.gender) return [];
    if (f.types?.length && !f.types.includes(card.type)) return [];
    const rooms = card.rooms ?? [{ sharing: 0, price: card.price }];
    const fits = rooms.filter((room) => {
      const sharing = sharingOf(room);
      return (
        (!f.rooms?.length || (sharing > 0 && f.rooms.includes(kindOf(sharing)))) &&
        (f.min === undefined || room.price >= f.min) &&
        (f.max === undefined || room.price <= f.max)
      );
    });
    if (fits.length === 0) return [];
    return [{ ...card, price: Math.min(...fits.map((room) => room.price)) }];
  });
}

export const activeCount = (f: Filters) =>
  [f.gender, f.min ?? f.max, f.rooms?.length, f.types?.length].filter(Boolean).length;
