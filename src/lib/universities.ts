import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { universityDbQuery } from "@/lib/db/universities";

// Universities tenants search by. They come only from the database (admin: Universities) through
// useUniversities(); nothing is hard-coded. Before the database answers, or when it has none, the
// list is empty and pages show an honest "none yet" state.
export type University = {
  id: string;
  short: string;
  name: string;
  city: string;
  logo: string;
  /** Live homes near this university, from the database. Missing: unknown, so no count is shown. */
  listings?: number;
};

const none: University[] = [];
/** The universities last read from the database, for plain (non-hook) lookups. Empty until then. */
let known: readonly University[] = none;

/** The live universities from the database (with real listing counts); empty until it answers. */
export function useUniversities(): University[] {
  const { data } = useQuery(universityDbQuery);
  return useMemo(() => {
    const list = data ? toPublicUniversities(data) : none;
    known = list;
    return list;
  }, [data]);
}

/** Like useUniversities, plus whether the database has answered (so "none yet" is not shown while loading). */
export function useUniversitiesStatus(): { universities: University[]; ready: boolean } {
  const { isPending } = useQuery(universityDbQuery);
  return { universities: useUniversities(), ready: !isPending };
}

/** TEST ONLY: sets the list plain lookups use. App code never calls this. */
export function seedUniversitiesForTests(list: readonly University[]) {
  known = list;
}

/** Pure: shapes database rows for the public site. A university is included only when at least one of its campuses is active. City falls back to the first active campus's city. */
export function toPublicUniversities(db: {
  universities: { id: string; short: string; name: string; city: string; logo: string }[];
  campuses: { universityId: string; city: string; active: boolean }[];
  listingCounts?: Record<string, number>;
}): University[] {
  const active = db.campuses.filter((c) => c.active);
  return db.universities
    .filter((u) => active.some((c) => c.universityId === u.id))
    .map((u) => ({
      id: u.id,
      short: u.short,
      name: u.name,
      logo: u.logo,
      city: u.city || active.find((c) => c.universityId === u.id)?.city || "",
      listings: db.listingCounts?.[u.id] ?? 0,
    }));
}

/** Universities with at least one live listing, for the homepage's listings section. */
export const universitiesWithListings = (universities: readonly University[]) =>
  sortUniversitiesByListings(universities.filter((uni) => (uni.listings ?? 0) > 0));

/** Sorts higher listing counts first; ties retain the original database order. */
export const sortUniversitiesByListings = (universities: readonly University[]) =>
  [...universities].sort((a, b) => (b.listings ?? 0) - (a.listings ?? 0));

export const universityById = (
  id: string | null | undefined,
  list: readonly University[] = known,
) => list.find((uni) => uni.id === id) ?? null;

/** Matches on full name, short name or city, so "unza", "copperbelt" and "kitwe" all work. */
export function matchUniversities(query: string, list: readonly University[] = known) {
  const q = query.trim().toLowerCase();
  if (!q) return [...list];
  return list.filter((uni) =>
    [uni.name, uni.short, uni.city].some((field) => field.toLowerCase().includes(q)),
  );
}

/** "1 listing", "42 listings", "No listings yet". Empty when the count is unknown (database unavailable). */
export const listingCount = (count: number | undefined) =>
  count === undefined
    ? ""
    : count === 0
      ? "No listings yet"
      : `${count.toLocaleString("en")} ${count === 1 ? "listing" : "listings"}`;

/** "Lusaka · 12 listings", or just "Lusaka" when the count is unknown. */
export const cityAndCount = (uni: Pick<University, "city" | "listings">) =>
  [uni.city, listingCount(uni.listings)].filter(Boolean).join(" · ");
