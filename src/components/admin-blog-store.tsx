// DEMO blog posts for the admin (the posts table): starts from the published guides and keeps
// edits, new drafts, publishing and deleting in this browser. Every change is written to the
// activity log. The public /blog pages still read the guides in guides-content.ts.
import { logChange } from "@/lib/admin-audit";
import { adminPosts } from "@/lib/admin-sample";
import { slugify } from "@/lib/guides";
import { guideCategories, type GuideBlock, type GuideCategory } from "@/lib/guides-content";
import { readJson, useJson, writeJson } from "@/lib/store";

export type PostStatus = "draft" | "published";
export type AdminPost = {
  slug: string;
  title: string;
  dek: string;
  category: GuideCategory;
  image: string | null;
  imageAlt: string;
  /** The text as written in the editor: "## " starts a heading, "- " a list item. */
  body: string;
  status: PostStatus;
  published: string | null; // YYYY-MM-DD, set the first time it goes live
  updatedAt: string; // ISO
};

/** Turns an article's blocks into the editor's plain text. */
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

const seed: AdminPost[] = adminPosts.map((p) => ({
  slug: p.slug,
  title: p.title,
  dek: p.dek,
  category: p.category,
  image: p.image,
  imageAlt: p.imageAlt,
  body: blocksToText(p.body),
  status: p.status,
  published: p.status === "published" ? p.published : null,
  updatedAt: `${p.published}T09:00:00Z`,
}));

const KEY = "instayhomes-admin-blog-demo";
export const usePosts = () => useJson<AdminPost[]>(KEY, seed);
export const readPosts = () => readJson<AdminPost[]>(KEY, seed);
const save = (posts: AdminPost[]) => writeJson(KEY, posts);
export const resetPosts = () => writeJson(KEY, null);
export const postBySlug = (posts: AdminPost[], slug: string) =>
  posts.find((p) => p.slug === slug) ?? null;

export const categories = guideCategories;
export const wordCount = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);
/** About 200 words a minute, at least one. */
export const readingMinutes = (text: string) => Math.max(1, Math.round(wordCount(text) / 200));

export type PostInput = Pick<AdminPost, "title" | "dek" | "category" | "body">;

/** Why it can't be saved (as a draft) or published, or null. */
export function postError(input: PostInput, publishing: boolean): string | null {
  if (!input.title.trim()) return "Give the post a title first.";
  if (publishing && !input.dek.trim())
    return "Add a one-line summary before publishing. It shows on the blog's cards.";
  if (publishing && wordCount(input.body) < 20) return "Write a bit more before publishing.";
  return null;
}

/** A web address for a new post that no other post uses. */
export function freeSlug(posts: AdminPost[], title: string) {
  const base = slugify(title) || "post";
  let slug = base;
  for (let n = 2; posts.some((p) => p.slug === slug) || slug === "new"; n++) slug = `${base}-${n}`;
  return slug;
}

const log = (p: AdminPost, action: string, summary: string, reason: string | null = null) =>
  logChange({ area: "blog", entityId: p.slug, entityLabel: p.title, action, summary, reason });

/** Creates (slug null) or updates a post. Returns its slug. */
export function savePost(slug: string | null, input: PostInput): string {
  const posts = readPosts();
  const now = new Date().toISOString();
  const clean = {
    title: input.title.trim(),
    dek: input.dek.trim(),
    category: input.category,
    body: input.body.trim(),
  };
  const existing = slug ? postBySlug(posts, slug) : null;
  if (!existing) {
    const post: AdminPost = {
      ...clean,
      slug: freeSlug(posts, clean.title),
      image: null,
      imageAlt: "",
      status: "draft",
      published: null,
      updatedAt: now,
    };
    save([post, ...posts]);
    log(post, "create", "Started a new draft");
    return post.slug;
  }
  const changed = (["title", "dek", "category", "body"] as const).filter(
    (k) => existing[k] !== clean[k],
  );
  if (changed.length === 0) return existing.slug;
  const next = { ...existing, ...clean, updatedAt: now };
  save(posts.map((p) => (p.slug === existing.slug ? next : p)));
  const names = { title: "title", dek: "summary", category: "category", body: "text" } as const;
  log(next, "update", `Changed the ${changed.map((k) => names[k]).join(", ")}`);
  return existing.slug;
}

export function setPostStatus(slug: string, status: PostStatus, reason: string | null = null) {
  const posts = readPosts();
  const p = postBySlug(posts, slug);
  if (!p || p.status === status) return;
  const now = new Date().toISOString();
  const next = {
    ...p,
    status,
    updatedAt: now,
    published: status === "published" ? (p.published ?? now.slice(0, 10)) : p.published,
  };
  save(posts.map((x) => (x.slug === slug ? next : x)));
  log(
    next,
    status === "published" ? "publish" : "unpublish",
    status === "published" ? "Published the post" : "Unpublished, back to draft",
    reason,
  );
}

export function deletePost(slug: string, reason: string | null = null) {
  const posts = readPosts();
  const p = postBySlug(posts, slug);
  if (!p) return;
  save(posts.filter((x) => x.slug !== slug));
  log(p, "delete", `Deleted ${p.status === "published" ? "a published post" : "a draft"}`, reason);
}
