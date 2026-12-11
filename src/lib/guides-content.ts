// Blog articles (/blog and /blog/<slug>): types and helpers only. The articles themselves are
// published posts in the database; nothing is written into the code.
import { slugify } from "@/lib/guides";
import { plainText } from "@/lib/inline-text";

export type GuideCategory =
  "Renting safely" | "Moving to uni" | "Money" | "Housemates" | "Using Instayhomes";

/** One block of an article body. */
export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  /** A numbered list where each item starts with a bold lead-in. */
  | { type: "steps"; items: { lead: string; text: string }[] }
  /** A list with green ticks. */
  | { type: "checklist"; items: string[] }
  | { type: "quote"; text: string };

export type Guide = {
  slug: string;
  title: string;
  /** One-line summary under the title, also used on cards. */
  dek: string;
  category: GuideCategory;
  minutes: number;
  /** ISO date. */
  published: string;
  /** ISO date of the last edit; the same as `published` when it was never changed. */
  updated: string;
  image: string;
  imageAlt: string;
  /** Three-bullet "In short" summary at the top of the article. */
  inShort: string[];
  body: GuideBlock[];
};

/** Who writes the blog. Every post is by the founder, so this is one constant, not a field. */
export const BLOG_AUTHOR = {
  name: "Marcus Chongwani",
  role: "Founder and CEO, Instay Homes",
  bio: "Marcus Chongwani is the founder and CEO of Instay Homes. He builds the platform and leads the team that checks every landlord before their home goes live.",
  /** Page about the author on this site. */
  path: "/about",
} as const;

export const guideCategories: GuideCategory[] = [
  "Renting safely",
  "Moving to uni",
  "Money",
  "Housemates",
  "Using Instayhomes",
];

/**
 * Articles shipped with the app: none. The public blog shows only published posts from the
 * database (see publicGuides). Kept as an empty list so the default `pool` arguments still work.
 */
export const guides: Guide[] = [];

export const guideBySlug = (slug: string, pool: Guide[] = guides) =>
  pool.find((g) => g.slug === slug) ?? null;

/** "12 Nov 2026". */
export const formatGuideDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** Other guides to read next: same category first, then the newest. */
export function relatedGuides(current: Guide, count = 2, pool: Guide[] = guides) {
  const others = pool.filter((g) => g.slug !== current.slug);
  return [
    ...others.filter((g) => g.category === current.category),
    ...others.filter((g) => g.category !== current.category),
  ].slice(0, count);
}

/* ── Editor text <-> article blocks, and posts from the database ── */

/** Turns an article's blocks into the editor's plain text: "## " heading, "> " quote, "- " list item. */
export const blocksToText = (blocks: GuideBlock[]) =>
  blocks
    .map((b) => {
      if (b.type === "h2") return `## ${b.text}`;
      if (b.type === "quote") return `> ${b.text}`;
      if (b.type === "p") return b.text;
      return b.items
        .map((i) => `- ${typeof i === "string" ? i : `${i.lead} ${i.text}`}`)
        .join("\n");
    })
    .join("\n\n");

/** The other way: the editor's text becomes blocks. A "- " list is shown as a checklist. */
export function textToBlocks(text: string): GuideBlock[] {
  const blocks: GuideBlock[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    if (list.length) blocks.push({ type: "checklist", items: list });
    para = [];
    list = [];
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith("## ")) {
      flush();
      blocks.push({ type: "h2", text: line.slice(3).trim() });
    } else if (line.startsWith("> ")) {
      flush();
      blocks.push({ type: "quote", text: line.slice(2).trim() });
    } else if (line.startsWith("- ")) {
      if (para.length) flush();
      list.push(line.slice(2).trim());
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return blocks;
}

/** Words a reader sees: link addresses and ** marks are not counted. */
export const wordCount = (text: string) => {
  const words = plainText(text).trim();
  return words ? words.split(/\s+/).length : 0;
};
/** About 200 words a minute, at least one. */
export const readingMinutes = (text: string) => Math.max(1, Math.round(wordCount(text) / 200));

/** What the public blog needs from a published post (a row of `blog_posts`, already mapped). */
export type PublishedPost = {
  slug: string;
  title: string;
  dek: string;
  category: GuideCategory;
  image: string | null;
  imageAlt: string;
  body: string;
  published: string | null; // YYYY-MM-DD
  /** When the post was last edited (YYYY-MM-DD), if known. */
  updated?: string | null;
};

/** The later of a publish date and an edit date (edits before publishing don't count). */
const laterDate = (published: string, updated: string | null) =>
  updated && updated > published ? updated : published;

/** A published post as an article. Posts have no "In short" points: that box is left out. */
export const guideFromPost = (p: PublishedPost): Guide => ({
  slug: p.slug,
  title: p.title,
  dek: p.dek,
  category: p.category,
  minutes: readingMinutes(p.body),
  published: p.published ?? new Date().toISOString().slice(0, 10),
  updated: laterDate(p.published ?? new Date().toISOString().slice(0, 10), p.updated ?? null),
  image: p.image ?? "",
  imageAlt: p.image ? p.imageAlt : "",
  inShort: [],
  body: textToBlocks(p.body),
});

/**
 * The public articles: the published rows from the database, newest first. Nothing else is
 * ever shown, so without a database (null) or with no posts the blog is empty.
 */
export function publicGuides(posts: PublishedPost[] | null): Guide[] {
  return (posts ?? []).map(guideFromPost).sort((a, b) => b.published.localeCompare(a.published));
}
