// The text and links at the bottom of search results, written for the university being searched.
// The links are real searches for other universities (from the database); no article links are
// hard-coded, since articles are published posts that may not exist.
import type { University } from "@/lib/universities";

export type GuideLink = { kind: "university"; label: string; universityId: string };
export type LinkColumn = { heading: string; links: GuideLink[] };
export type SearchStory = { heading: string; intro: string[]; columns: LinkColumn[] };

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function otherUniversities(
  current: University | null,
  universities: readonly University[],
): LinkColumn | null {
  const sameCity = current
    ? universities.filter((uni) => uni.city === current.city && uni.id !== current.id)
    : [];
  const pool =
    sameCity.length > 0 ? sameCity : universities.filter((uni) => uni.id !== current?.id);
  if (pool.length === 0) return null;
  return {
    heading:
      current && sameCity.length > 0
        ? `Other universities in ${current.city}`
        : current
          ? "More universities"
          : "Search by university",
    links: pool
      .slice(0, 4)
      .map((uni) => ({ kind: "university", label: uni.name, universityId: uni.id })),
  };
}

/** `universities` are the live ones from the database (useUniversities()); none yet means no links. */
export function searchStory(
  university: University | null,
  universities: readonly University[] = [],
): SearchStory {
  const others = otherUniversities(university, universities);
  const columns = others ? [others] : [];
  if (!university) {
    return {
      heading: "Student accommodation in Zambia",
      intro: [
        "Instay Homes lists furnished rooms, studios and shared houses near universities across Zambia, with photos, prices and move-in dates shown up front.",
        "Browsing is free. One Instay Plus payment lets you message any landlord on WhatsApp to arrange a viewing and agree your move-in date.",
      ],
      columns,
    };
  }

  const { name, short, city } = university;
  return {
    heading: `Student accommodation near ${name}`,
    intro: [
      `Looking for a room near ${name}? Instay Homes lists furnished rooms, studios and shared houses around ${short} in ${city}, with photos, prices and move-in dates shown up front.`,
      "Browsing is free. One Instay Plus payment lets you message any landlord on WhatsApp to arrange a viewing and agree your move-in date.",
    ],
    columns,
  };
}
