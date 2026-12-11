// Blog posts in the database. Admin reads and writes are createServerFn handlers on the
// service-role client (drafts are not readable with the anon key). The public blog reads
// published posts with the anon client: RLS only lets those through. The UI-facing wrapper for
// the admin is src/components/admin-blog-store.tsx; the public pages use `publicGuides`.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient } from "@/lib/db/service.server";
import { dbConfigured, supabase } from "@/lib/db/client";
import { postError, type AdminPost, type PostStatus } from "@/components/admin-blog-store";
import { guideCategories, type GuideCategory, type PublishedPost } from "@/lib/guides-content";

// TODO: drop these local row types and casts once src/lib/db/types.ts is regenerated with blog_posts.
export type PostRow = {
  slug: string;
  title: string;
  dek: string;
  category: string;
  image: string | null;
  image_alt: string;
  body: string;
  status: string;
  published_on: string | null;
  created_at: string;
  updated_at: string;
};

const COLUMNS =
  "slug, title, dek, category, image, image_alt, body, status, published_on, created_at, updated_at";

/* ── Row <-> post (pure) ── */
export const postFromRow = (r: PostRow): AdminPost => ({
  slug: r.slug,
  title: r.title,
  dek: r.dek,
  category: r.category as GuideCategory,
  image: r.image,
  imageAlt: r.image_alt,
  body: r.body,
  status: r.status === "published" ? "published" : "draft",
  published: r.published_on,
  updatedAt: r.updated_at,
});

export const publishedFromRow = (r: PostRow): PublishedPost => ({
  slug: r.slug,
  title: r.title,
  dek: r.dek,
  category: r.category as GuideCategory,
  image: r.image,
  imageAlt: r.image_alt,
  body: r.body,
  published: r.published_on,
  updated: r.updated_at ? r.updated_at.slice(0, 10) : null,
});

export const POST_LIMITS = { title: 200, dek: 500, body: 100_000, imageAlt: 300, image: 2000 };
const slugField = z.string().min(1).max(80);
export const savePostSchema = z.object({
  post: z.object({
    slug: slugField,
    title: z.string().max(POST_LIMITS.title),
    dek: z.string().max(POST_LIMITS.dek),
    category: z.enum(guideCategories as [GuideCategory, ...GuideCategory[]]),
    image: z.string().max(POST_LIMITS.image).nullable(),
    imageAlt: z.string().max(POST_LIMITS.imageAlt),
    body: z.string().max(POST_LIMITS.body),
    status: z.enum(["draft", "published"]),
    published: z.string().max(10).nullable(),
    updatedAt: z.string().max(40),
  }),
  create: z.boolean(),
});
export const postStatusSchema = z.object({
  slug: slugField,
  status: z.enum(["draft", "published"]),
});
export const postSlugSchema = z.object({ slug: slugField });

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Why a post can't be written to the database, or null. Checked again on the server. */
export function postProblem(p: Pick<AdminPost, "slug" | "title" | "dek" | "category" | "body">) {
  if (!SLUG.test(p.slug) || p.slug.length > 80 || p.slug === "new") return "Invalid web address.";
  if (!guideCategories.includes(p.category)) return "Pick a category.";
  return postError(p, false);
}

const db = async () => (await adminClient("blog")) as unknown as SupabaseClient;
const fail = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
};

/* ── Admin (service role) ── */
export const fetchAdminPosts = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminPost[]> => {
    const r = await (
      await db()
    )
      .from("blog_posts")
      .select(COLUMNS)
      .order("updated_at", { ascending: false });
    fail(r);
    return (r.data as PostRow[]).map(postFromRow);
  },
);

/** Creates a draft (`create`) or saves the title, summary, category and text of an existing post. */
export const savePostFn = createServerFn({ method: "POST" })
  .inputValidator(savePostSchema)
  .handler(async ({ data }): Promise<AdminPost> => {
    const p = data.post;
    const problem = postProblem(p);
    if (problem) throw new Error(problem);
    const client = await db();
    const fields = {
      title: p.title.trim(),
      dek: p.dek.trim(),
      category: p.category,
      body: p.body.trim(),
    };
    const r = data.create
      ? await client
          .from("blog_posts")
          .insert({
            slug: p.slug,
            ...fields,
            image: p.image,
            image_alt: p.imageAlt,
            status: "draft",
          })
          .select(COLUMNS)
          .single()
      : await client.from("blog_posts").update(fields).eq("slug", p.slug).select(COLUMNS).single();
    if (r.error)
      throw new Error(
        r.error.code === "23505" ? "Another post already uses that web address." : r.error.message,
      );
    return postFromRow(r.data as PostRow);
  });

/** Publishes (checked first; `published_on` is set the first time) or moves back to draft. */
export const setPostStatusFn = createServerFn({ method: "POST" })
  .inputValidator(postStatusSchema)
  .handler(async ({ data }): Promise<AdminPost> => {
    if (data.status !== "published" && data.status !== "draft") throw new Error("Invalid status.");
    const client = await db();
    const cur = await client.from("blog_posts").select(COLUMNS).eq("slug", data.slug).single();
    fail(cur);
    const row = cur.data as PostRow;
    if (data.status === "published") {
      const problem = postError(postFromRow(row), true);
      if (problem) throw new Error(problem);
    }
    const patch: { status: PostStatus; published_on?: string } = { status: data.status };
    if (data.status === "published" && !row.published_on)
      patch.published_on = new Date().toISOString().slice(0, 10);
    const r = await client
      .from("blog_posts")
      .update(patch)
      .eq("slug", data.slug)
      .select(COLUMNS)
      .single();
    fail(r);
    return postFromRow(r.data as PostRow);
  });

export const deletePostFn = createServerFn({ method: "POST" })
  .inputValidator(postSlugSchema)
  .handler(async ({ data }) => {
    fail(await (await db()).from("blog_posts").delete().eq("slug", data.slug));
  });

/* ── Public (anon key, RLS: published only) ── */
/** Published posts, newest first; null when there is no database or it could not be read. */
export async function fetchPublishedPosts(): Promise<PublishedPost[] | null> {
  if (!dbConfigured) return null;
  try {
    const r = await (supabase as unknown as SupabaseClient)
      .from("blog_posts")
      .select(COLUMNS)
      .eq("status", "published")
      .order("published_on", { ascending: false });
    if (r.error) throw r.error;
    return (r.data as PostRow[]).map(publishedFromRow);
  } catch (e) {
    console.warn("Could not load blog posts; showing the written articles.", e);
    return null;
  }
}
