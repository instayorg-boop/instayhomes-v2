import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Check, ChevronLeft, Share, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { GuideRow } from "@/components/guide-row";
import { TickList } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fetchPublishedPosts } from "@/lib/db/blog";
import {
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
  loader: async (): Promise<{ guides: Guide[] }> => ({
    guides: publicGuides(await fetchPublishedPosts()),
  }),
  head: ({ params, loaderData }) => {
    const guide = guideBySlug(params.slug, loaderData?.guides);
    return {
      meta: guide
        ? [
            { title: `${guide.title} | Instayhomes` },
            { name: "description", content: guide.dek },
            { property: "og:title", content: `${guide.title} | Instayhomes` },
            { property: "og:description", content: guide.dek },
            { property: "og:type", content: "article" },
            { name: "twitter:card", content: "summary_large_image" },
            ...(guide.image.startsWith("https://")
              ? [
                  { property: "og:image", content: guide.image },
                  { name: "twitter:image", content: guide.image },
                ]
              : []),
          ]
        : [
            { title: "Guide not found | Instayhomes" },
            {
              name: "description",
              content: "This guide is not available. Browse the other Instayhomes guides.",
            },
            {
              property: "og:title",
              content: "Guide not found | Instayhomes",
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
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      {guide ? (
        <Article guide={guide} pool={guides} />
      ) : (
        <GuideNotFound hasGuides={guides.length > 0} />
      )}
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
    <main>
      <div className="mx-auto max-w-[700px] px-4 pt-4 sm:px-0 lg:pt-10">
        <div className="flex items-center justify-between">
          <Link
            to="/blog"
            className="-ml-2 flex min-h-10 items-center gap-1 rounded-md px-2 py-1.5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring transition-[background-color,scale] duration-150 ease-out hover:bg-muted active:scale-[0.97]"
          >
            <ChevronLeft className="size-4" /> Blog
          </Link>
          <button
            type="button"
            onClick={share}
            className="-mr-2 flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring transition-[background-color,scale] duration-150 ease-out hover:bg-muted active:scale-[0.97]"
          >
            {shared ? <Check className="size-4" /> : <Share className="size-4" />}
            <span aria-live="polite" className={shared ? "" : "sr-only"}>
              {shared ? "Link copied" : "Share"}
            </span>
          </button>
        </div>
        <p className="mt-5 text-xs font-semibold text-primary">{guide.category}</p>
        <h1 className="mt-2 text-balance text-[32px] font-medium leading-[1.02] tracking-[-0.05em] lg:text-[56px]">
          {guide.title}
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-pretty text-muted-foreground">
          {guide.dek}
        </p>
        <div className="mt-5 flex items-center gap-3 text-sm">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            IH
          </span>
          <div>
            <p className="font-semibold">Instayhomes team</p>
            <p className="tabular-nums text-muted-foreground">
              {formatGuideDate(guide.published)} · {guide.minutes} min read
            </p>
          </div>
        </div>
      </div>

      {guide.image && (
        <img
          src={guide.image}
          alt={guide.imageAlt}
          className="mt-6 aspect-[3/2] w-full object-cover sm:mx-auto sm:mt-8 sm:max-w-[1000px] sm:rounded-2xl sm:px-0 lg:aspect-[2/1]"
        />
      )}

      <div className="mx-auto max-w-[700px] px-4 sm:px-0">
        {guide.inShort.length > 0 && (
          <div className="mt-7 rounded-2xl bg-primary/10 p-5 md:p-7">
            <p className="text-lg font-medium tracking-[-0.03em]">In short</p>
            <TickList className="mt-4" items={guide.inShort} />
          </div>
        )}

        <div className="mt-2 text-[17px] leading-[1.7] text-pretty text-foreground/90 md:text-lg">
          {guide.body.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </div>

        <WasThisHelpful slug={guide.slug} />

        <div className="mt-7 flex flex-wrap items-center gap-4 rounded-2xl bg-muted p-5 md:p-6">
          <div className="min-w-0 flex-1">
            <p className="text-lg font-medium leading-snug tracking-[-0.03em] text-balance">
              Look for the blue tick on verified landlords
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse rooms near your university for free.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-[scale,background-color] duration-150 ease-out hover:bg-primary/90 active:scale-[0.97] motion-reduce:active:scale-100"
          >
            Find a room
          </Link>
        </div>

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-[22px] font-medium tracking-[-0.04em] lg:text-[28px]">
              Keep reading
            </h2>
            {related.map((g) => (
              <GuideRow key={g.slug} guide={g} />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

function Block({ block }: { block: GuideBlock }) {
  switch (block.type) {
    case "p":
      return <p className="mt-4">{block.text}</p>;
    case "h2":
      return (
        <h2 className="mt-10 text-[24px] font-medium leading-tight tracking-[-0.035em] text-balance text-foreground lg:mt-12 lg:text-[28px]">
          {block.text}
        </h2>
      );
    case "steps":
      return (
        <ol className="mt-4 list-decimal space-y-3 pl-6 marker:font-semibold marker:text-primary">
          {block.items.map((item) => (
            <li key={item.lead}>
              <strong className="font-semibold text-foreground">{item.lead}</strong> {item.text}
            </li>
          ))}
        </ol>
      );
    case "checklist":
      return (
        <ul className="mt-4 space-y-3">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3">
              <span className="mt-1.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              {item}
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <p className="mt-8 text-[24px] font-medium leading-[1.15] tracking-[-0.04em] text-balance text-primary lg:text-[28px]">
          {block.text}
        </p>
      );
  }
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
    <div className="mt-10 flex min-h-16 flex-wrap items-center justify-between gap-3 border-y py-4">
      {answer ? (
        <p className="font-semibold animate-in fade-in duration-200">Thanks for telling us.</p>
      ) : (
        <>
          <p className="font-semibold">Was this helpful?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => choose("yes")}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-[border-color,background-color,scale] duration-150 ease-out hover:border-foreground active:scale-[0.97] motion-reduce:active:scale-100"
            >
              <ThumbsUp className="size-4" /> Yes
            </button>
            <button
              type="button"
              onClick={() => choose("no")}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-[border-color,background-color,scale] duration-150 ease-out hover:border-foreground active:scale-[0.97] motion-reduce:active:scale-100"
            >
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
    <main className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-12 sm:py-24">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-muted">
        <BookOpen className="size-6 text-muted-foreground" />
      </span>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Student guide
      </p>
      <h1 className="mt-2 text-[32px] font-medium leading-[1.02] tracking-[-0.05em] text-balance sm:text-5xl">
        {title}
      </h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-pretty text-muted-foreground">
        It may have been unpublished or the link may be wrong. In the meantime, you can keep looking
        for a place.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => router.history.back()}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-[scale,background-color] duration-150 ease-out hover:bg-primary/90 active:scale-[0.97] motion-reduce:active:scale-100"
        >
          <ArrowLeft className="size-4" /> Back to your search
        </button>
        {hasGuides && (
          <Link
            to="/blog"
            className="inline-flex min-h-11 items-center rounded-md px-5 py-3 text-sm font-semibold underline decoration-foreground/30 underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring transition-[text-decoration-color] duration-150 hover:decoration-foreground"
          >
            Read our other guides
          </Link>
        )}
      </div>
    </main>
  );
}
