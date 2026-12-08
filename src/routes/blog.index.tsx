import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fetchPublishedPosts } from "@/lib/db/blog";
import {
  formatGuideDate,
  guideCategories,
  publicGuides,
  type Guide,
  type GuideCategory,
} from "@/lib/guides-content";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Blog: student renting guides | Instayhomes" },
      { property: "og:title", content: "Blog: student renting guides | Instayhomes" },
      {
        property: "og:description",
        content: "Practical guides to finding, renting and living near campus in Zambia.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "Practical guides to finding, renting and living near campus in Zambia.",
      },
    ],
  }),
  // Published posts come from the database (read on the server too, so the first HTML has them);
  // without a database, or if it can't be read, the blog is empty.
  loader: async (): Promise<{ guides: Guide[] }> => ({
    guides: publicGuides(await fetchPublishedPosts()),
  }),
  component: GuidesPage,
});

// Layout: topics down the left on desktop (chips on phones), the newest post as a large photo
// card, a "Latest" row, then any older posts as a list. Each post shows once.
function GuidesPage() {
  const { guides } = Route.useLoaderData();
  const [category, setCategory] = useState<GuideCategory | null>(null);

  const shown = category ? guides.filter((g) => g.category === category) : guides;
  const [featured, ...rest] = shown;
  const latest = category ? [] : rest.slice(0, 3);
  const older = category ? rest : rest.slice(3);
  const countFor = (c: GuideCategory | null) =>
    c ? guides.filter((g) => g.category === c).length : guides.length;
  // Only topics with posts, so no filter ever leads to an empty list.
  const topics = guideCategories.filter((c) => countFor(c) > 0);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 pb-10 pt-8 sm:px-12 lg:pb-12 lg:pt-14">
        <div className="lg:flex lg:items-start lg:gap-16">
          <aside className="lg:sticky lg:top-[calc(var(--site-header-h,0px)+2rem)] lg:w-[220px] lg:shrink-0 lg:transition-[top] lg:duration-300 lg:ease-out">
            <h1 className="text-[32px] font-normal leading-none tracking-[-0.05em] md:text-4xl lg:text-[48px]">
              Blog
            </h1>
            <p className="mt-2.5 max-w-sm text-pretty text-[15px] leading-relaxed text-muted-foreground lg:text-sm">
              Finding, renting and living near campus in Zambia.
            </p>
            <p
              className={`mt-8 hidden px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground ${topics.length ? "lg:block" : ""}`}
            >
              Topics
            </p>
            <nav
              aria-label="Blog topics"
              hidden={topics.length === 0}
              className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:-mx-12 sm:px-12 lg:mx-0 lg:mt-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {(topics.length ? [null, ...topics] : []).map((c) => {
                const on = category === c;
                const count = countFor(c);
                return (
                  <button
                    key={c ?? "all"}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setCategory(c)}
                    className={`flex min-h-10 shrink-0 items-center justify-between gap-3 rounded-r-md border px-4 py-2 text-sm font-medium outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97] lg:rounded-r-md lg:border-0 lg:px-3 lg:py-2.5 lg:text-left lg:text-[15px] lg:active:scale-[0.98] ${
                      on
                        ? "border-foreground bg-foreground text-background lg:bg-primary/10 lg:font-semibold lg:text-primary"
                        : "text-muted-foreground hover:border-foreground hover:text-foreground lg:hover:bg-muted"
                    }`}
                  >
                    {c ?? "All posts"}
                    <span
                      className={`hidden text-xs tabular-nums lg:inline ${on ? "text-primary/70" : "text-muted-foreground/70"}`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0 flex-1 pt-8 lg:pt-0">
            {featured ? (
              <FeaturedGuide guide={featured} />
            ) : category ? (
              <div className="rounded-3xl bg-muted px-6 py-16 text-center">
                <p className="text-lg font-semibold tracking-[-0.02em]">
                  No posts on {category.toLowerCase()} yet
                </p>
                <p className="mx-auto mt-1.5 max-w-sm text-pretty text-[15px] text-muted-foreground">
                  Have a look at everything else in the meantime.
                </p>
                <button
                  type="button"
                  onClick={() => setCategory(null)}
                  className="mt-5 inline-flex min-h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background outline-none transition-[scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
                >
                  See all posts
                </button>
              </div>
            ) : (
              <div className="rounded-3xl bg-muted px-6 py-16 text-center">
                <p className="text-lg font-semibold tracking-[-0.02em]">No posts yet</p>
                <p className="mx-auto mt-1.5 max-w-sm text-pretty text-[15px] text-muted-foreground">
                  There is nothing published here yet. Check back soon.
                </p>
                <Link
                  to="/search"
                  className="mt-5 inline-flex min-h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background outline-none transition-[scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
                >
                  Find a home
                </Link>
              </div>
            )}

            {latest.length > 0 && (
              <section
                aria-labelledby="latest-h"
                className="mt-14 border-t pt-10 lg:mt-16 lg:pt-12"
              >
                <h2
                  id="latest-h"
                  className="text-[22px] font-medium tracking-[-0.04em] lg:text-[28px]"
                >
                  Latest
                </h2>
                <div className="mt-6 grid gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                  {latest.map((g) => (
                    <PostCard key={g.slug} guide={g} />
                  ))}
                </div>
              </section>
            )}

            {older.length > 0 && (
              <section aria-labelledby="all-h" className="mt-14 border-t pt-10 lg:mt-16 lg:pt-12">
                <h2
                  id="all-h"
                  className="text-[22px] font-medium tracking-[-0.04em] lg:text-[28px]"
                >
                  {category ? `More on ${category.toLowerCase()}` : "More posts"}
                </h2>
                <div className="mt-4 divide-y">
                  {older.map((g) => (
                    <Link
                      key={g.slug}
                      to="/blog/$slug"
                      params={{ slug: g.slug }}
                      className="group flex items-center gap-4 rounded-2xl py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 lg:gap-7"
                    >
                      <span className="block w-28 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-40 lg:w-[180px]">
                        {g.image ? (
                          <img
                            src={g.image}
                            alt=""
                            loading="lazy"
                            className="aspect-[3/2] w-full object-cover transition-[scale] duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                          />
                        ) : (
                          <span className="block aspect-[3/2] w-full" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-xs font-semibold text-primary">{g.category}</span>
                        <span className="mt-1 line-clamp-3 text-balance text-base font-semibold leading-snug tracking-[-0.02em] wrap-anywhere transition-colors duration-150 group-hover:text-primary lg:text-xl">
                          {g.title}
                        </span>
                        <span className="mt-1 line-clamp-2 hidden text-pretty text-[15px] leading-relaxed text-muted-foreground sm:block">
                          {g.dek}
                        </span>
                        <Byline guide={g} className="mt-2" />
                      </span>
                      <ArrowRight className="hidden size-5 shrink-0 -translate-x-1 text-muted-foreground opacity-0 transition-[opacity,translate] duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100 sm:block" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

/** A post in the "Latest" row: photo with its topic on it, title, summary, byline. */
function PostCard({ guide }: { guide: Guide }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: guide.slug }}
      className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
    >
      <span className="relative block overflow-hidden rounded-2xl bg-muted">
        {guide.image ? (
          <img
            src={guide.image}
            alt={guide.imageAlt}
            loading="lazy"
            className="aspect-[3/2] w-full object-cover transition-[scale] duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <span className="block aspect-[3/2] w-full" />
        )}
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-background/95 px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur-sm">
          {guide.category}
        </span>
      </span>
      <span className="mt-4 line-clamp-3 text-balance text-lg font-semibold leading-snug tracking-[-0.02em] wrap-anywhere transition-colors duration-150 group-hover:text-primary lg:text-xl">
        {guide.title}
      </span>
      <span className="mt-1.5 line-clamp-3 block text-pretty text-[15px] leading-relaxed text-muted-foreground">
        {guide.dek}
      </span>
      <Byline guide={guide} className="mt-3" />
    </Link>
  );
}

/** The newest post: a large photo beside the title, with its "In short" points as a checklist. */
function FeaturedGuide({ guide }: { guide: Guide }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: guide.slug }}
      className="group grid overflow-hidden rounded-3xl bg-primary/[0.07] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
    >
      <span className="relative block overflow-hidden bg-muted">
        {guide.image ? (
          <img
            src={guide.image}
            alt={guide.imageAlt}
            className="aspect-[16/10] h-full w-full object-cover transition-[scale] duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none lg:aspect-auto lg:min-h-[420px]"
          />
        ) : (
          <span className="block aspect-[16/10] h-full w-full lg:aspect-auto lg:min-h-[420px]" />
        )}
        <span className="absolute left-4 top-4 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur-sm">
          Featured
        </span>
      </span>
      <span className="flex flex-col p-6 sm:p-8 lg:p-10">
        <span className="text-[13px] font-semibold text-primary">{guide.category}</span>
        <span className="mt-2 line-clamp-4 text-balance text-[26px] font-medium leading-[1.08] tracking-[-0.045em] wrap-anywhere sm:text-[34px] lg:text-[38px]">
          {guide.title}
        </span>
        <span className="mt-3 line-clamp-3 block text-pretty text-[15px] leading-relaxed text-muted-foreground lg:text-base">
          {guide.dek}
        </span>
        <ul className={guide.inShort.length ? "mt-5 space-y-2" : "hidden"}>
          {guide.inShort.slice(0, 3).map((point) => (
            <li
              key={point}
              className="flex items-start gap-2.5 text-pretty text-[14px] leading-snug"
            >
              <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Check className="size-3" strokeWidth={3} />
              </span>
              <span className="min-w-0 wrap-anywhere">{point}</span>
            </li>
          ))}
        </ul>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-7">
          <Byline guide={guide} />
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
            Read post
            <ArrowRight className="size-4 transition-[translate] duration-200 ease-out group-hover:translate-x-0.5" />
          </span>
        </span>
      </span>
    </Link>
  );
}

function Byline({ guide, className = "" }: { guide: Guide; className?: string }) {
  return (
    <span
      className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] tabular-nums text-muted-foreground ${className}`}
    >
      <span
        aria-hidden
        className="flex size-[22px] items-center justify-center rounded-full bg-primary/10 text-[9px] font-semibold text-primary"
      >
        IH
      </span>
      Instayhomes
      <span aria-hidden>·</span>
      {formatGuideDate(guide.published)}
      <span aria-hidden>·</span>
      {guide.minutes} min read
    </span>
  );
}
