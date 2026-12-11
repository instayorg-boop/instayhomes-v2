import { useRef, useState } from "react";
import { createFileRoute, Link, useBlocker, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ExternalLink,
  EyeOff,
  ImagePlus,
  MoreHorizontal,
  Trash2,
} from "@/components/admin-icons";
import { toast } from "sonner";
import { adminHead, StatusPill } from "@/components/admin-ui";
import { primaryButton, secondaryButton, softField } from "@/components/admin-overlay";
import { MenuItem } from "@/components/admin-users-drawer";
import { iconPill, Label, OptionPills, ring } from "@/components/admin-users-kit";
import { EmptyBox, menuContentCls } from "@/components/admin-reports-kit";
import {
  categories,
  postBySlug,
  postError,
  readingMinutes,
  savePost,
  usePosts,
  wordCount,
  type AdminPost,
  type PostInput,
} from "@/components/admin-blog-store";
import { PostCardPreview, PostTasks, type PostTask } from "@/components/admin-blog-tasks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fmtShortDateTime } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

// The editor stays a page of its own rather than a window: a post is long writing, it needs the
// whole width and height, and its address can be shared with whoever is checking the draft.
export const Route = createFileRoute("/admin/blog/$slug")({
  head: () => adminHead("Edit post", "Write or edit a blog post."),
  component: EditPostPage,
});

function EditPostPage() {
  const { slug } = Route.useParams();
  const posts = usePosts();
  const post = slug === "new" ? null : postBySlug(posts, slug);
  // A new post moves to its own address when first saved; keep the same editor (and any open window).
  const [created, setCreated] = useState<string | null>(null);
  if (slug !== "new" && !post) {
    return (
      <>
        <BackLink />
        <EmptyBox>
          We couldn't find this post. It may have been deleted, or the link is wrong.
        </EmptyBox>
      </>
    );
  }
  // Keyed so opening another post starts a fresh form.
  return <Editor key={slug === created ? "new" : slug} post={post} onCreated={setCreated} />;
}

function BackLink() {
  return (
    <Link
      to="/admin/blog"
      className={cn(
        "-ml-2 mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
        ring,
      )}
    >
      <ArrowLeft className="size-4" aria-hidden /> All posts
    </Link>
  );
}

const fromPost = (p: AdminPost | null): PostInput => ({
  title: p?.title ?? "",
  dek: p?.dek ?? "",
  category: p?.category ?? categories[0]!,
  body: p?.body ?? "",
});

function Editor({
  post,
  onCreated,
}: {
  post: AdminPost | null;
  onCreated: (slug: string) => void;
}) {
  const navigate = useNavigate();
  const leaving = useRef(false);
  const [form, setForm] = useState<PostInput>(() => fromPost(post));
  const [error, setError] = useState("");
  const [task, setTask] = useState<PostTask | null>(null);
  const saved = fromPost(post);
  const dirty = (Object.keys(form) as (keyof PostInput)[]).some((k) => form[k] !== saved[k]);
  const set = <K extends keyof PostInput>(k: K, v: PostInput[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setError("");
  };
  const published = post?.status === "published";

  // Don't lose writing by leaving with unsaved changes.
  useBlocker({
    shouldBlockFn: () => {
      if (leaving.current) {
        leaving.current = false;
        return false;
      }
      return dirty && !window.confirm("Leave without saving? Your changes will be lost.");
    },
    enableBeforeUnload: () => dirty,
  });
  const go = (slug: string) => {
    leaving.current = true;
    onCreated(slug);
    void navigate({ to: "/admin/blog/$slug", params: { slug }, replace: true });
  };

  /** Saves; returns the slug, or null if it can't be saved yet. */
  const save = (publishing: boolean) => {
    const err = postError(form, publishing);
    if (err) {
      setError(err);
      return null;
    }
    const slug = savePost(post?.slug ?? null, form);
    setForm((f) => ({ ...f, title: f.title.trim(), dek: f.dek.trim(), body: f.body.trim() }));
    return slug;
  };
  const saveDraft = () => {
    const slug = save(false);
    if (!slug) return;
    toast.success(published ? "Changes saved and live" : "Draft saved");
    if (!post) go(slug);
  };
  const publish = () => {
    const slug = save(true);
    if (!slug) return;
    if (!post) go(slug);
    setTask({ kind: "publish", slug });
  };

  const words = wordCount(form.body);
  const actions = (
    <>
      <button
        type="button"
        onClick={saveDraft}
        disabled={Boolean(post) && !dirty}
        className={cn(published ? primaryButton : secondaryButton, "h-11 px-5 text-sm")}
      >
        {published ? "Save changes" : "Save draft"}
      </button>
      {!published && (
        <button type="button" onClick={publish} className={cn(primaryButton, "h-11 px-5 text-sm")}>
          Publish…
        </button>
      )}
    </>
  );

  return (
    <div className="pb-24 md:pb-0">
      <BackLink />
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 md:mb-8">
        <div className="min-w-0">
          <h1 className="text-[30px] font-medium leading-tight tracking-[-0.045em] md:text-[36px]">
            {post ? "Edit post" : "New post"}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
            <StatusPill
              status={post?.status ?? "draft"}
              label={published ? "Published" : "Draft"}
            />
            {post && <span>Last saved {fmtShortDateTime(post.updatedAt)}</span>}
            {dirty && (
              <span className="font-semibold text-foreground" aria-live="polite">
                Unsaved changes
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden gap-2 md:flex">{actions}</div>
          {post && (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="More for this post"
                className={cn(iconPill, "bg-muted hover:bg-foreground/10 md:size-11")}
              >
                <MoreHorizontal className="size-5" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className={menuContentCls}>
                {published && (
                  <MenuItem
                    icon={ExternalLink}
                    onSelect={() => window.open(`/blog/${post.slug}`, "_blank", "noopener")}
                  >
                    View on the blog
                  </MenuItem>
                )}
                {published && (
                  <MenuItem
                    icon={EyeOff}
                    onSelect={() => setTask({ kind: "unpublish", slug: post.slug })}
                  >
                    Unpublish…
                  </MenuItem>
                )}
                {published && <DropdownMenuSeparator />}
                <MenuItem
                  icon={Trash2}
                  danger
                  onSelect={() => setTask({ kind: "delete", slug: post.slug })}
                >
                  Delete…
                </MenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mb-6 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
        >
          {error}
        </p>
      )}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* The writing */}
        <div className="space-y-6">
          <div>
            <label htmlFor="post-title" className="sr-only">
              Title
            </label>
            <textarea
              id="post-title"
              rows={1}
              value={form.title}
              onChange={(e) => set("title", e.target.value.replace(/\n/g, " "))}
              placeholder="Title"
              className="field-sizing-content block w-full resize-none rounded-2xl border border-transparent bg-transparent px-0 py-1 text-[28px] font-medium leading-tight tracking-[-0.04em] outline-none placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:text-[34px]"
            />
          </div>
          <div>
            <Label htmlFor="post-dek" hint={`${form.dek.length} / 160`}>
              Summary
            </Label>
            <textarea
              id="post-dek"
              rows={2}
              maxLength={160}
              value={form.dek}
              onChange={(e) => set("dek", e.target.value.replace(/\n/g, " "))}
              placeholder="One line on what the reader gets from this. It shows on the blog's cards."
              className={cn(softField, "resize-none")}
            />
          </div>
          <div>
            <Label
              htmlFor="post-body"
              hint={`${words} words · ${readingMinutes(form.body)} min read`}
            >
              Text
            </Label>
            <textarea
              id="post-body"
              rows={22}
              value={form.body}
              onChange={(e) => set("body", e.target.value)}
              placeholder={
                "Write here.\n\nStart a line with ## for a heading, - for a list item and > for a quote. Leave an empty line between paragraphs. Write **words** for bold and [words](/search) for a link."
              }
              aria-describedby="post-body-hint"
              className={cn(softField, "min-h-[28rem] text-[15px] leading-relaxed")}
            />
            <p id="post-body-hint" className="mt-2 text-[13px] text-muted-foreground">
              <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs">##</code> heading ·{" "}
              <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs">-</code> list item ·{" "}
              <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs">&gt;</code> quote ·{" "}
              <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs">**bold**</code> ·{" "}
              <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs">[words](/search)</code>{" "}
              link
            </p>
          </div>
        </div>

        {/* Settings */}
        <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          <section>
            <h2 className="mb-3 text-sm font-semibold">How it looks on the blog</h2>
            <PostCardPreview post={{ ...form, image: post?.image ?? null }} />
            <button
              type="button"
              onClick={() => toast("Image upload comes with Lovable Cloud")}
              className={cn(secondaryButton, "mt-3 h-11 w-full text-sm")}
            >
              <ImagePlus className="size-4" aria-hidden />{" "}
              {post?.image ? "Change cover image" : "Add cover image"}
            </button>
          </section>
          <OptionPills
            label="Category"
            value={form.category}
            onChange={(c) => set("category", c)}
            options={categories.map((c) => ({ value: c, label: c }))}
          />
          <section>
            <h2 className="mb-1 text-sm font-semibold">Web address</h2>
            <p className="break-all text-[13px] text-muted-foreground">
              instayhomes.com/blog/
              {post?.slug ?? <span className="italic">made from the title when saved</span>}
            </p>
          </section>
        </aside>
      </div>

      {/* Phones: the buttons stay in reach at the bottom. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md md:hidden [&>*]:flex-1">
        {actions}
      </div>

      <PostTasks
        task={task}
        onClose={() => setTask(null)}
        onDone={(t) => {
          if (t.kind === "delete") {
            leaving.current = true;
            void navigate({ to: "/admin/blog" });
          }
        }}
      />
    </div>
  );
}
