// "Must-see homes" on the home page: the homes Instay features, on the same larger card search
// uses. Phones swipe through them (the next card peeks in); wider screens show them in a row.
// No featured homes, no section: the heading and copy hide with it.
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "@/components/icons";
import { FeaturedHomeCard } from "@/components/featured-home-card";
import { featuredFirst, homeCard, searchHomes, useCatalog } from "@/lib/homes";

const MAX = 6;

export function FeaturedHomesSection({ titleClassName }: { titleClassName: string }) {
  const { loading } = useCatalog();
  if (loading) return null;
  const cards = featuredFirst(
    searchHomes("")
      .map(homeCard)
      .filter((card) => card.featured),
  ).slice(0, MAX);
  if (cards.length === 0) return null;

  return (
    <section aria-labelledby="featured-h">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id="featured-h" className={titleClassName}>
            Must-see homes
          </h2>
          <p className="mt-1 text-pretty text-muted-foreground">
            Picked out by the Instay team. Tap one to see every room and price.
          </p>
        </div>
        <Link
          to="/search"
          className="hidden shrink-0 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline sm:inline-flex"
        >
          See all homes <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <div className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.id}
            className="w-[82%] max-w-[340px] shrink-0 snap-start sm:w-auto sm:max-w-none"
          >
            <FeaturedHomeCard card={card} />
          </div>
        ))}
      </div>
      <Link
        to="/search"
        className="mt-3 inline-flex min-h-10 items-center gap-1 text-sm font-medium text-primary sm:hidden"
      >
        See all homes <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
