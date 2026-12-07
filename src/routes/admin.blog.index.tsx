import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  MoreHorizontal,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import { adminHead, StatusPill } from "@/components/admin-ui";
import { primaryButton, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import { MenuItem } from "@/components/admin-users-drawer";
import { ChipMenu, iconPill, OptionPills, ring } from "@/components/admin-users-kit";
import {
  EmptyBox,
  FiltersButton,
  menuContentCls,
  OpsHeader,
  plainClick,
  rowCls,
  SampleNote,
  SearchField,
  stop,
  tableBox,
  thCls,
  ToolbarNote,
} from "@/components/admin-reports-kit";
import {
  categories,
  readingMinutes,
  resetPosts,
  usePosts,
  type AdminPost,
  type PostStatus,
} from "@/components/admin-blog-store";
import { PostTasks, type PostTask } from "@/components/admin-blog-tasks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatGuideDate, type GuideCategory } from "@/lib/guides-content";
import { fmtShortDate } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/blog/")({
  head: () => adminHead("Blog posts", "Write and publish guides for tenants."),
  component: Posts,
});

type Sort = "newest" | "oldest" | "updated" | "title";
const sortOptions: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "updated", label: "Last edited" },
  { value: "title", label: "Title A–Z" },
];

function Posts() {
  const posts = usePosts();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | PostStatus>("all");
  const [category, setCategory] = useState<"all" | GuideCategory>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [task, setTask] = useState<PostTask | null>(null);

  const needle = q.trim().toLowerCase();
  // Drafts have no date yet, so they sort by when they were last edited.
  const dateOf = (p: AdminPost) => p.published ?? p.updatedAt.slice(0, 10);
  const rows = posts
    .filter(
      (p) =>
        (status === "all" || p.status === status) &&
        (category === "all" || p.category === category) &&
        (!needle || [p.title, p.dek, p.category].some((x) => x.toLowerCase().includes(needle))),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title)
        : sort === "updated"
          ? b.updatedAt.localeCompare(a.updatedAt)
          : sort === "oldest"
            ? dateOf(a).localeCompare(dateOf(b))
            : dateOf(b).localeCompare(dateOf(a)),
    );
  const count = (s: "all" | PostStatus) =>
    s === "all" ? posts.length : posts.filter((p) => p.status === s).length;
  const drafts = count("draft");
  const filterCount = [category !== "all", sort !== "newest"].filter(Boolean).length;
  const filtered = Boolean(needle) || filterCount > 0 || status !== "all";
  const clearFilters = () => {
    setQ("");
    setStatus("all");
    setCategory("all");
    setSort("newest");
  };
  const open = (slug: string) => void navigate({ to: "/admin/blog/$slug", params: { slug } });

  return (
    <>
      <OpsHeader
        title="Blog posts"
        sub={
          <>
            <span className="tabular-nums">{count("published")}</span> published ·{" "}
            <span className="tabular-nums">{drafts}</span> {drafts === 1 ? "draft" : "drafts"}
          </>
        }
      >
        <Link
          to="/admin/blog/$slug"
          params={{ slug: "new" }}
          className={cn(primaryButton, "h-11 px-5 text-sm")}
        >
          <Plus className="size-4" aria-hidden /> New post
        </Link>
      </OpsHeader>

      <div className="flex items-center gap-2">
        <SearchField value={q} onChange={setQ} label="Search posts" placeholder="Search posts" />
        <ChipMenu
          label="Status"
          value={status}
          onChange={setStatus}
          allValue="all"
          options={[
            { value: "all", label: `Any status · ${count("all")}` },
            { value: "published", label: `Published · ${count("published")}` },
            { value: "draft", label: `Drafts · ${drafts}` },
          ]}
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      <ToolbarNote
        shown={rows.length}
        total={posts.length}
        filtered={filtered}
        onClear={clearFilters}
      />

      <ResponsiveModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        size="sm"
        title="Filters"
        description="Narrow the list down. Changes apply straight away."
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setSort("newest");
              }}
              className={secondaryButton}
            >
              Clear
            </button>
            <button type="button" onClick={() => setFiltersOpen(false)} className={primaryButton}>
              Show {rows.length} {rows.length === 1 ? "post" : "posts"}
            </button>
          </>
        }
      >
        <div className="grid gap-6 md:grid-cols-2 md:gap-x-10">
          <OptionPills
            label="Category"
            value={category}
            onChange={setCategory}
            options={[
              { value: "all" as const, label: "Any category" },
              ...categories.map((c) => ({ value: c, label: c })),
            ]}
          />
          <OptionPills label="Sort by" value={sort} onChange={setSort} options={sortOptions} />
        </div>
      </ResponsiveModal>

      {rows.length === 0 ? (
        <EmptyBox onClear={filtered ? clearFilters : null}>
          {filtered
            ? "No posts match these filters."
            : "No posts yet. Write a guide for tenants and publish it when it's ready."}
        </EmptyBox>
      ) : (
        <>
          <ul className="mt-4 space-y-3 md:hidden" aria-label="Blog posts">
            {rows.map((p) => (
              <PostCard key={p.slug} post={p} onOpen={open} onTask={setTask} />
            ))}
          </ul>
          <div className={tableBox}>
            <table className="w-full text-sm" aria-label="Blog posts">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th scope="col" className={thCls}>
                    Post
                  </th>
                  <th scope="col" className={thCls}>
                    Category
                  </th>
                  <th scope="col" className={thCls}>
                    Published
                  </th>
                  <th scope="col" className={thCls}>
                    Status
                  </th>
                  <th scope="col" className={thCls}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.slug} onClick={() => open(p.slug)} className={rowCls}>
                    <td className="py-3 pl-5 pr-3">
                      <div className="flex min-w-0 items-center gap-4">
                        <Thumb post={p} className="h-12 w-[72px]" />
                        <div className="min-w-0">
                          <Link
                            to="/admin/blog/$slug"
                            params={{ slug: p.slug }}
                            onClick={(e) => {
                              stop(e);
                              if (plainClick(e)) {
                                e.preventDefault();
                                open(p.slug);
                              }
                            }}
                            className={cn(
                              "block max-w-md truncate rounded-sm font-semibold underline-offset-4 hover:underline",
                              ring,
                            )}
                          >
                            {p.title}
                          </Link>
                          <span
                            className="block max-w-md truncate text-xs text-muted-foreground"
                            title={p.dek}
                          >
                            {p.dek || "No summary yet"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">{p.category}</td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums text-muted-foreground">
                      {p.published && p.status === "published"
                        ? formatGuideDate(p.published)
                        : `Edited ${fmtShortDate(p.updatedAt)}`}
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill
                        status={p.status}
                        label={p.status === "published" ? "Published" : "Draft"}
                      />
                    </td>
                    <td className="py-3 pl-3 pr-4 text-right">
                      <PostMenu post={p} onOpen={open} onTask={setTask} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <SampleNote onReset={resetPosts}>
        Sample data. Changes are kept in this browser only; the public blog still shows the original
        guides.
      </SampleNote>

      <PostTasks task={task} onClose={() => setTask(null)} />
    </>
  );
}

function Thumb({ post, className }: { post: AdminPost; className?: string }) {
  return post.image ? (
    <img
      src={post.image}
      alt=""
      className={cn(
        "shrink-0 rounded-xl object-cover ring-1 ring-inset ring-foreground/10",
        className,
      )}
    />
  ) : (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground",
        className,
      )}
    >
      <FileText className="size-4" aria-hidden />
    </span>
  );
}

function PostMenu({
  post: p,
  onOpen,
  onTask,
  className,
}: {
  post: AdminPost;
  onOpen: (slug: string) => void;
  onTask: (t: PostTask) => void;
  className?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onClick={stop}
        onKeyDown={stop}
        aria-label={`More for ${p.title}`}
        className={cn(iconPill, className)}
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={menuContentCls} onClick={stop}>
        <MenuItem icon={PenLine} onSelect={() => onOpen(p.slug)}>
          Edit
        </MenuItem>
        {p.status === "published" && (
          <MenuItem
            icon={ExternalLink}
            onSelect={() => window.open(`/blog/${p.slug}`, "_blank", "noopener")}
          >
            View on the blog
          </MenuItem>
        )}
        {p.status === "draft" ? (
          <MenuItem icon={Eye} onSelect={() => onTask({ kind: "publish", slug: p.slug })}>
            Publish…
          </MenuItem>
        ) : (
          <MenuItem icon={EyeOff} onSelect={() => onTask({ kind: "unpublish", slug: p.slug })}>
            Unpublish…
          </MenuItem>
        )}
        <DropdownMenuSeparator />
        <MenuItem icon={Trash2} danger onSelect={() => onTask({ kind: "delete", slug: p.slug })}>
          Delete…
        </MenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PostCard({
  post: p,
  onOpen,
  onTask,
}: {
  post: AdminPost;
  onOpen: (slug: string) => void;
  onTask: (t: PostTask) => void;
}) {
  return (
    <li className="relative flex gap-4 rounded-3xl border bg-card p-4">
      <Thumb post={p} className="h-[72px] w-[88px]" />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onOpen(p.slug)}
          className={cn(
            "line-clamp-2 rounded-sm text-left font-semibold leading-snug after:absolute after:inset-0 after:rounded-3xl",
            ring,
          )}
        >
          {p.title}
        </button>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {p.category} · {readingMinutes(p.body)} min
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <StatusPill status={p.status} label={p.status === "published" ? "Published" : "Draft"} />
          <div className="relative z-10 -my-1.5 -mr-1.5">
            <PostMenu post={p} onOpen={onOpen} onTask={onTask} />
          </div>
        </div>
      </div>
    </li>
  );
}
