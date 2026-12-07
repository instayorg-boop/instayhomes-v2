// Blog posts for the admin, in the database (src/lib/db/blog.ts: server functions on the
// service-role client). This file keeps the exported types and pure helpers plus a client cache,
// so the pages keep their synchronous API: `usePosts()` reads the cache and every action updates
// it at once, then saves through a server function. Without Supabase env vars (tests, plain
// previews) it runs on the written guides, in memory only. Every change is written to the
// activity log. The public /blog pages read published posts with `publicGuides`.
import { logChange } from "@/lib/admin-audit";
import { createCache } from "@/lib/admin-cache";
import { adminPosts } from "@/lib/admin-sample";
import { slugify } from "@/lib/guides";
import {
  blocksToText,
  guideCategories,
  readingMinutes,
  textToBlocks,
  wordCount,
  type GuideCategory,
} from "@/lib/guides-content";
import { deletePostFn, fetchAdminPosts, savePostFn, setPostStatusFn } from "@/lib/db/blog";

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

export { blocksToText, textToBlocks, wordCount, readingMinutes };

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

/* ── Client cache ── */
const cache = createCache<AdminPost[]>({
  seed,
  empty: [],
  load: () => fetchAdminPosts(),
  what: "blog posts",
});
export const usePosts = () => cache.use((s) => s);
export const readPosts = () => cache.read();
export const resetPosts = () => cache.reset();
const put = (p: AdminPost) => {
  const rows = cache.read();
  cache.publish(
    rows.some((x) => x.slug === p.slug)
      ? rows.map((x) => (x.slug === p.slug ? p : x))
      : [p, ...rows],
  );
};
export const postBySlug = (posts: AdminPost[], slug: string) =>
  posts.find((p) => p.slug === slug) ?? null;

export const categories = guideCategories;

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
    put(post);
    cache.persist(() => savePostFn({ data: { post, create: true } }), put);
    log(post, "create", "Started a new draft");
    return post.slug;
  }
  const changed = (["title", "dek", "category", "body"] as const).filter(
    (k) => existing[k] !== clean[k],
  );
  if (changed.length === 0) return existing.slug;
  const next = { ...existing, ...clean, updatedAt: now };
  put(next);
  cache.persist(() => savePostFn({ data: { post: next, create: false } }), put);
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
  put(next);
  cache.persist(() => setPostStatusFn({ data: { slug, status } }), put);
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
  cache.publish(posts.filter((x) => x.slug !== slug));
  cache.persist(() => deletePostFn({ data: { slug } }));
  log(p, "delete", `Deleted ${p.status === "published" ? "a published post" : "a draft"}`, reason);
}
