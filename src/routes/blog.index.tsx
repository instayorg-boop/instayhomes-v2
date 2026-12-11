import { canonical } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Check } from "@/components/icons";
import { useState } from "react";
import { button } from "@/components/calm-ui";
import { PagePanel } from "@/components/page-bits";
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
    links: [canonical("/blog")],
    meta: [
      { title: "Blog: student renting guides | Instay Homes" },
      { property: "og:title", content: "Blog: student renting guides | Instay Homes" },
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

// Layout: topics down the left on desktop (chips on phones), the newest post as a photo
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
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main>
          <div className="border-b px-4 py-4 sm:px-6">
            <div className="mx-auto max-w-[1104px]">
              <h1 className="type-page">Blog</h1>
              <p className="mt-1 text-muted-foreground">
                Finding, renting and living near campus in Zambia.
              </p>
            </div>
          </div>
          <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:flex lg:items-start lg:gap-8">
            {topics.length > 0 && (
              <aside className="mb-5 lg:sticky lg:top-[calc(var(--site-header-h,0px)+1rem)] lg:mb-0 lg:w-[200px] lg:shrink-0">
                <p className="hidden px-3.5 pb-1 text-xs font-medium text-muted-foreground lg:block">
                  Topics
                </p>
                <nav
                  aria-label="Blog topics"
                  className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0"
                >
                  {[null, ...topics].map((c) => {
                    const on = category === c;
                    return (
                      <button
                        key={c ?? "all"}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setCategory(c)}
                        className={`flex min-h-8 shrink-0 items-center justify-between gap-3 rounded-full border px-3 text-[13px] font-medium transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.97] lg:min-h-9 lg:rounded-lg lg:border-0 lg:px-3.5 lg:py-2 lg:text-left lg:text-sm lg:active:scale-[0.98] ${
                          on
                            ? "border-foreground bg-foreground text-background lg:bg-selected lg:font-semibold lg:text-primary"
                            : "bg-card hover:border-foreground/25 lg:bg-transparent lg:text-soft lg:hover:bg-muted lg:hover:text-foreground"
                        }`}
                      >
                        {c ?? "All posts"}
                        <span className="hidden text-xs tabular-nums text-muted-foreground lg:inline">
                          {countFor(c)}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </aside>
            )}

            <div className="min-w-0 flex-1">
              {featured ? (
                <FeaturedGuide guide={featured} />
              ) : (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
                    <BookOpen className="size-6" aria-hidden />
                  </span>
                  <p className="type-title mt-3">
                    {category ? `No posts on ${category.toLowerCase()} yet` : "No posts yet"}
                  </p>
                  <p className="mt-1 max-w-sm text-muted-foreground">
                    {category
                      ? "Have a look at everything else in the meantime."
                      : "There is nothing published here yet. Check back soon."}
                  </p>
                  {category ? (
                    <button
                      type="button"
                      onClick={() => setCategory(null)}
                      className={`${button.outline} mt-4`}
                    >
                      See all posts
                    </button>
                  ) : (
                    <Link to="/search" className={`${button.primary} mt-4`}>
                      Find a home
                    </Link>
                  )}
                </div>
              )}

              {latest.length > 0 && (
                <section aria-labelledby="latest-h" className="mt-5">
                  <h2 id="latest-h" className="type-heading">
                    Latest
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {latest.map((g) => (
                      <PostCard key={g.slug} guide={g} />
                    ))}
                  </div>
                </section>
              )}

              {older.length > 0 && (
                <section aria-labelledby="all-h" className="mt-5">
                  <h2 id="all-h" className="type-heading">
                    {category ? `More on ${category.toLowerCase()}` : "More posts"}
                  </h2>
                  <div className="mt-3 divide-y overflow-hidden rounded-2xl border bg-card">
                    {older.map((g) => (
                      <Link
                        key={g.slug}
                        to="/blog/$slug"
                        params={{ slug: g.slug }}
                        className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted focus-visible:-outline-offset-2!"
                      >
                        <span className="block w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-32">
                          {g.image ? (
                            <img
                              src={g.image}
                              alt=""
                              loading="lazy"
                              className="aspect-[3/2] w-full object-cover"
                            />
                          ) : (
                            <span className="block aspect-[3/2] w-full" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="text-xs font-medium text-primary">{g.category}</span>
                          <span className="mt-0.5 line-clamp-3 font-medium text-balance wrap-anywhere">
                            {g.title}
                          </span>
                          <span className="mt-0.5 line-clamp-2 hidden text-[13px] text-muted-foreground sm:block">
                            {g.dek}
                          </span>
                          <Byline guide={g} className="mt-1.5" />
                        </span>
                        <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground transition-[translate] duration-150 ease-out group-hover:translate-x-0.5 sm:block" />
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </main>
      </PagePanel>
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
      className="group block overflow-hidden rounded-2xl border bg-card transition-[border-color,scale] duration-150 ease-out hover:border-primary active:scale-[0.98]"
    >
      <span className="relative block bg-muted">
        {guide.image ? (
          <img
            src={guide.image}
            alt={guide.imageAlt}
            loading="lazy"
            className="aspect-[3/2] w-full object-cover"
          />
        ) : (
          <span className="block aspect-[3/2] w-full" />
        )}
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-md border bg-card px-1.5 py-0.5 text-xs font-medium">
          {guide.category}
        </span>
      </span>
      <span className="block px-4 py-3">
        <span className="line-clamp-3 font-medium text-balance wrap-anywhere">{guide.title}</span>
        <span className="mt-1 line-clamp-3 text-[13px] text-pretty text-muted-foreground">
          {guide.dek}
        </span>
        <Byline guide={guide} className="mt-2" />
      </span>
    </Link>
  );
}

/** The newest post: a photo beside the title, with its "In short" points as a checklist. */
function FeaturedGuide({ guide }: { guide: Guide }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: guide.slug }}
      className="group grid overflow-hidden rounded-2xl border bg-card transition-[border-color] duration-150 ease-out hover:border-primary lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
    >
      <span className="relative block overflow-hidden bg-muted">
        {guide.image ? (
          <img
            src={guide.image}
            alt={guide.imageAlt}
            className="aspect-[16/10] h-full w-full object-cover lg:aspect-auto lg:min-h-80"
          />
        ) : (
          <span className="block aspect-[16/10] h-full w-full lg:aspect-auto lg:min-h-80" />
        )}
        <span className="absolute left-3 top-3 rounded-md border bg-card px-1.5 py-0.5 text-xs font-medium">
          Featured
        </span>
      </span>
      <span className="flex flex-col p-5">
        <span className="text-xs font-medium text-primary">{guide.category}</span>
        <span className="type-page mt-1.5 line-clamp-4 text-balance wrap-anywhere">
          {guide.title}
        </span>
        <span className="mt-2 line-clamp-3 text-pretty text-muted-foreground">{guide.dek}</span>
        <ul className={guide.inShort.length ? "mt-4 space-y-2" : "hidden"}>
          {guide.inShort.slice(0, 3).map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-pretty">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-tint text-primary">
                <Check className="size-3" />
              </span>
              <span className="min-w-0 wrap-anywhere">{point}</span>
            </li>
          ))}
        </ul>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <Byline guide={guide} />
          <span className="inline-flex items-center gap-1.5 font-medium text-primary">
            Read post
            <ArrowRight className="size-4 transition-[translate] duration-150 ease-out group-hover:translate-x-0.5" />
          </span>
        </span>
      </span>
    </Link>
  );
}

function Byline({ guide, className = "" }: { guide: Guide; className?: string }) {
  return (
    <span
      className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs tabular-nums text-muted-foreground ${className}`}
    >
      <span
        aria-hidden
        className="grid size-5 place-items-center rounded-full bg-tint text-[9px] font-semibold text-primary"
      >
        IH
      </span>
      Instay Homes
      <span aria-hidden>·</span>
      {formatGuideDate(guide.published)}
      <span aria-hidden>·</span>
      {guide.minutes} min read
    </span>
  );
}
