import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { universityDbQuery } from "@/lib/db/universities";

// Universities tenants search by. Shown on the home page and in the hero search suggestions.
// `logo` points at each university's own website (UNILUS: a Google image thumbnail, which can
// change; swap in an official file when you have one). A logo that fails to load shows the
// short name instead.
// This list is only the fallback while the database is unavailable: it carries no listing counts
// (the real, live counts come from the database through useUniversities()).
export const universities: readonly University[] = [
  {
    id: "unza",
    short: "UNZA",
    name: "University of Zambia",
    city: "Lusaka",
    logo: "https://www.unza.zm/sites/default/files/Unza%20Logo%20sm_0.png",
  },
  {
    id: "cbu",
    short: "CBU",
    name: "Copperbelt University",
    city: "Kitwe",
    logo: "https://www.cbu.ac.zm/images/cbu.webp",
  },
  {
    id: "unilus",
    short: "UNILUS",
    name: "University of Lusaka",
    city: "Lusaka",
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR6hoak0oL9VYRey17B3FMitsrcG1LZBPySEucJzfSAqA&s=10",
  },
  {
    id: "mulungushi",
    short: "MU",
    name: "Mulungushi University",
    city: "Kabwe",
    logo: "https://www.mu.ac.zm/static/assets/images/logo.png",
  },
  {
    id: "cavendish",
    short: "CUZ",
    name: "Cavendish University Zambia",
    city: "Lusaka",
    logo: "https://www.cavendishza.org/wp-content/themes/CUU_wp_2024-child/img/logo.png",
  },
  {
    id: "zcas",
    short: "ZCAS",
    name: "ZCAS University",
    city: "Lusaka",
    logo: "https://zcasu.edu.zm/images/zcasu/logo-shield-transparent.png",
  },
  {
    id: "chreso",
    short: "CU",
    name: "Chreso University",
    city: "Lusaka",
    logo: "https://chresouniversity.edu.zm/wp-content/uploads/2020/08/CU-Logo.png",
  },
  {
    id: "northrise",
    short: "NU",
    name: "Northrise University",
    city: "Ndola",
    logo: "https://northrise.edu.zm/wp-content/uploads/2021/01/NR_Logo_Retina.png",
  },
  {
    id: "mukuba",
    short: "MKU",
    name: "Mukuba University",
    city: "Kitwe",
    logo: "https://mukuba.edu.zm/wp-content/uploads/2020/11/cropped-MukubaLogo.png",
  },
  {
    id: "kwame-nkrumah",
    short: "KNU",
    name: "Kwame Nkrumah University",
    city: "Kabwe",
    logo: "https://www.nkrumah.edu.zm/home/assets/img/logo.png",
  },
];

export type University = {
  id: string;
  short: string;
  name: string;
  city: string;
  logo: string;
  /** Live homes near this university, from the database. Missing: unknown, so no count is shown. */
  listings?: number;
};

/** The live universities from the database (with real listing counts); the rows above until it answers. */
export function useUniversities(): University[] {
  const { data } = useQuery(universityDbQuery);
  return useMemo(() => (data ? toPublicUniversities(data) : [...universities]), [data]);
}

/** Pure: shapes database rows for the public site. City falls back to the first campus's city. */
export function toPublicUniversities(db: {
  universities: { id: string; short: string; name: string; city: string; logo: string }[];
  campuses: { universityId: string; city: string }[];
  listingCounts?: Record<string, number>;
}): University[] {
  return db.universities.map((u) => ({
    id: u.id,
    short: u.short,
    name: u.name,
    logo: u.logo,
    city: u.city || db.campuses.find((c) => c.universityId === u.id)?.city || "",
    listings: db.listingCounts?.[u.id] ?? 0,
  }));
}

export const universityById = (
  id: string | null | undefined,
  list: readonly University[] = universities,
) => list.find((uni) => uni.id === id) ?? null;

/** Matches on full name, short name or city, so "unza", "copperbelt" and "kitwe" all work. */
export function matchUniversities(query: string, list: readonly University[] = universities) {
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
