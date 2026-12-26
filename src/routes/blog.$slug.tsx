import { abs, articleLd, breadcrumbLd, canonical, shareImage } from "@/lib/seo";
import { markNotFound } from "@/lib/not-found-status";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  Share,
  ThumbsDown,
  ThumbsUp,
} from "@/components/icons";
import { useState } from "react";
import { button, link as inlineLink } from "@/components/calm-ui";
import { GuideRow } from "@/components/guide-row";
import { PagePanel, TickList } from "@/components/page-bits";
import { RichText } from "@/components/rich-text";
import marcusPhoto from "@/assets/about/marcus.jpg";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fetchPublishedPosts } from "@/lib/db/blog";
import {
  BLOG_AUTHOR,
  formatGuideDate,
  guideBySlug,
  publicGuides,
  relatedGuides,
  type Guide,
  type GuideBlock,
} from "@/lib/guides-content";

export const Route = createFileRoute("/blog/$slug")({
  // Read on the server (anon read of published posts) so the first HTML has the article and its
  // meta. Without a database, or if it can't be read, there are no articles.
  loader: async ({ params }): Promise<{ guides: Guide[] }> => {
    const posts = await fetchPublishedPosts();
    const guides = publicGuides(posts);
    // Only when the posts were read: a failed read is not a missing article.
    if (posts && !guideBySlug(params.slug, guides)) markNotFound();
    return { guides };
  },
  head: ({ params, loaderData }) => {
    const guide = guideBySlug(params.slug, loaderData?.guides);
    return {
      links: guide ? [canonical(`/blog/${guide.slug}`)] : [],
      scripts: guide
        ? [
            articleLd({ ...guide, author: BLOG_AUTHOR }),
            breadcrumbLd([
              ["Home", "/"],
              ["Blog", "/blog"],
              [guide.title, `/blog/${guide.slug}`],
            ]),
          ]
        : [],
      meta: guide
        ? [
            { title: `${guide.title} | Instay Homes` },
            { name: "description", content: guide.dek },
            { property: "og:title", content: `${guide.title} | Instay Homes` },
            { property: "og:description", content: guide.dek },
            { property: "og:type", content: "article" },
            { property: "og:url", content: abs(`/blog/${guide.slug}`) },
            { name: "twitter:card", content: "summary_large_image" },
            ...(guide.image.startsWith("https://")
              ? [
                  { property: "og:image", content: shareImage(guide.image) },
                  { property: "og:image:alt", content: guide.imageAlt },
                  { name: "twitter:image:alt", content: guide.imageAlt },
                  { property: "article:published_time", content: guide.published },
                  { name: "twitter:image", content: shareImage(guide.image) },
                ]
              : []),
          ]
        : [
            { title: "Guide not found | Instay Homes" },
            {
              name: "description",
              content: "This guide is not available. Browse the other Instay Homes guides.",
            },
            {
              property: "og:title",
              content: "Guide not found | Instay Homes",
            },
            {
              property: "og:description",
              content: "Find practical advice for renting student accommodation in Zambia.",
            },
            { property: "og:type", content: "article" },
            { name: "twitter:card", content: "summary" },
            { name: "robots", content: "noindex" },
          ],
    };
  },
  component: GuidePage,
});

function GuidePage() {
  const { slug } = Route.useParams();
  const { guides } = Route.useLoaderData();
  const guide = guideBySlug(slug, guides);
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        {guide ? (
          <Article guide={guide} pool={guides} />
        ) : (
          <GuideNotFound hasGuides={guides.length > 0} />
        )}
      </PagePanel>
      <SiteFooter />
    </div>
  );
}

function Article({ guide, pool }: { guide: Guide; pool: Guide[] }) {
  const [shared, setShared] = useState(false);
  const related = relatedGuides(guide, 2, pool);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: guide.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch {
      // Cancelled share sheet or blocked clipboard: nothing to do.
    }
  };

  return (
    <main className="pb-6">
      <div className="mx-auto max-w-[712px] px-4 pt-3 sm:px-6">
        <div className="flex items-center justify-between">
          <Link to="/blog" className={`${button.ghost} -ml-3.5`}>
            <ChevronLeft className="size-4" /> Blog
          </Link>
          <button type="button" onClick={share} className={`${button.ghost} -mr-3.5`}>
            {shared ? <Check className="size-4" /> : <Share className="size-4" />}
            <span aria-live="polite" className={shared ? "" : "sr-only"}>
              {shared ? "Link copied" : "Share"}
            </span>
          </button>
        </div>
        <p className="mt-3 text-xs font-medium text-primary">{guide.category}</p>
        <h1 className="type-stat mt-1 text-balance">{guide.title}</h1>
        <p className="mt-2 text-[15px] leading-6 text-pretty text-muted-foreground">{guide.dek}</p>
        <div className="mt-4 flex items-center gap-2.5">
          <img
            src={marcusPhoto}
            alt=""
            className="size-7 shrink-0 rounded-full object-cover"
            width={28}
            height={28}
          />
          <div>
            <p className="font-medium">
              <Link to="/about" className="hover:underline">
                {BLOG_AUTHOR.name}
              </Link>
              <span className="font-normal text-muted-foreground"> · Founder</span>
            </p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {guide.updated > guide.published
                ? `Updated ${formatGuideDate(guide.updated)}`
                : formatGuideDate(guide.published)}{" "}
              · {guide.minutes} min read
            </p>
          </div>
        </div>
      </div>

      {guide.image && (
        <div className="mx-auto mt-5 max-w-4xl px-4 sm:px-6">
          <img
            src={guide.image}
            alt={guide.imageAlt}
            className="aspect-[3/2] w-full rounded-2xl object-cover lg:aspect-[2/1]"
          />
        </div>
      )}

      <div className="mx-auto max-w-[712px] px-4 sm:px-6">
        {guide.inShort.length > 0 && (
          <div className="mt-5 rounded-2xl border bg-tint p-4">
            <p className="type-title">In short</p>
            <TickList className="mt-3" items={guide.inShort} />
          </div>
        )}

        <div className="mt-2 text-[15px] leading-7 text-pretty">
          {guide.body.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </div>

        <AuthorNote />

        <WasThisHelpful slug={guide.slug} />

        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
          <div className="min-w-0 flex-1">
            <p className="type-title">Look for the blue tick on verified landlords</p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              Browse rooms near your university for free.
            </p>
          </div>
          <Link to="/search" className={button.primary}>
            Find a room
          </Link>
        </div>

        {related.length > 0 && (
          <section className="mt-6">
            <h2 className="type-heading">Keep reading</h2>
            <div className="mt-3 divide-y overflow-hidden rounded-2xl border bg-card">
              {related.map((g) => (
                <GuideRow key={g.slug} guide={g} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function Block({ block }: { block: GuideBlock }) {
  switch (block.type) {
    case "p":
      return (
        <p className="mt-4">
          <RichText text={block.text} />
        </p>
      );
    case "h2":
      return (
        <h2 className="type-heading mt-8">
          <RichText text={block.text} />
        </h2>
      );
    case "steps":
      return (
        <ol className="mt-4 list-decimal space-y-3 pl-6 marker:font-medium marker:text-primary">
          {block.items.map((item) => (
            <li key={item.lead}>
              <strong className="font-semibold">{item.lead}</strong> <RichText text={item.text} />
            </li>
          ))}
        </ol>
      );
    case "checklist":
      return (
        <ul className="mt-4 space-y-3">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3">
              <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-tint text-primary">
                <Check className="size-3" />
              </span>
              <span>
                <RichText text={item} />
              </span>
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <p className="type-page mt-6 text-balance text-primary">
          <RichText text={block.text} />
        </p>
      );
  }
}

/** Who wrote the article, under the text: readers and search engines both look for this. */
function AuthorNote() {
  return (
    <div className="mt-8 flex gap-3 rounded-2xl border bg-card p-4">
      <img
        src={marcusPhoto}
        alt={BLOG_AUTHOR.name}
        className="size-12 shrink-0 rounded-full object-cover"
        width={48}
        height={48}
      />
      <div className="min-w-0">
        <p className="type-title">{BLOG_AUTHOR.name}</p>
        <p className="text-[13px] text-muted-foreground">{BLOG_AUTHOR.role}</p>
        <p className="mt-1.5 text-[14px] leading-6 text-pretty">{BLOG_AUTHOR.bio}</p>
        <Link to="/about" className={`${inlineLink} mt-1.5 inline-block text-[14px]`}>
          About Instay Homes
        </Link>
      </div>
    </div>
  );
}

const FEEDBACK_KEY = "instayhomes-guide-feedback";

function WasThisHelpful({ slug }: { slug: string }) {
  const [answer, setAnswer] = useState<"yes" | "no" | null>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FEEDBACK_KEY) ?? "{}") as Record<
        string,
        "yes" | "no"
      >;
      return saved[slug] ?? null;
    } catch {
      return null;
    }
  });

  const choose = (value: "yes" | "no") => {
    setAnswer(value);
    try {
      const saved = JSON.parse(localStorage.getItem(FEEDBACK_KEY) ?? "{}") as Record<
        string,
        string
      >;
      localStorage.setItem(FEEDBACK_KEY, JSON.stringify({ ...saved, [slug]: value }));
    } catch {
      // Storage blocked: the thank-you still shows for this visit.
    }
  };

  return (
    <div className="mt-8 flex min-h-16 flex-wrap items-center justify-between gap-3 border-y py-3">
      {answer ? (
        <p className="font-medium animate-in fade-in duration-200">Thanks for telling us.</p>
      ) : (
        <>
          <p className="font-medium">Was this helpful?</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => choose("yes")} className={button.outline}>
              <ThumbsUp className="size-4" /> Yes
            </button>
            <button type="button" onClick={() => choose("no")} className={button.outline}>
              <ThumbsDown className="size-4" /> No
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** A slug that is not a published post. */
function GuideNotFound({ hasGuides }: { hasGuides: boolean }) {
  const router = useRouter();
  const title = "We couldn't find that guide";

  return (
    <main className="flex flex-col items-center px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
        <BookOpen className="size-6" aria-hidden />
      </span>
      <p className="mt-3 text-xs text-muted-foreground">Student guide</p>
      <h1 className="type-title mt-1">{title}</h1>
      <p className="mt-1 max-w-sm text-muted-foreground">
        It may have been unpublished or the link may be wrong. In the meantime, you can keep looking
        for a place.
      </p>
      <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
        <button type="button" onClick={() => router.history.back()} className={button.primary}>
          <ArrowLeft className="size-4" /> Back to your search
        </button>
        {hasGuides && (
          <Link to="/blog" className={inlineLink}>
            Read our other guides
          </Link>
        )}
      </div>
    </main>
  );
}
