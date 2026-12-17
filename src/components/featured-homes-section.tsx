// "Must-see homes" on the home page: the homes Instay features, on a compact version of the card
// search uses, in one row that scrolls sideways on every screen. Desktop steps through it with
// round arrows by the heading. Phones swipe (the next card peeks in) with dots under the row that
// show the position and jump to a card. No featured homes, no section.
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "@/components/icons";
import { FeaturedHomeCard } from "@/components/featured-home-card";
import { featuredFirst, homeCard, searchHomes, useCatalog } from "@/lib/homes";
import { cn } from "@/lib/utils";

const MAX = 8;

export function FeaturedHomesSection({ titleClassName }: { titleClassName: string }) {
  const { loading } = useCatalog();
  const rowRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const [active, setActive] = useState(0);

  const cards = loading
    ? []
    : featuredFirst(
        searchHomes("")
          .map(homeCard)
          .filter((card) => card.featured),
      ).slice(0, MAX);

  // Which arrows can move the row: hide "back" at the start and "next" at the end.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () => {
      setEdges({
        start: row.scrollLeft <= 4,
        end: row.scrollLeft + row.clientWidth >= row.scrollWidth - 4,
      });
      // The card nearest the left edge is the one the dots mark (the last one once at the end).
      const items = [...row.children] as HTMLElement[];
      const first = items[0];
      if (!first) return;
      const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
      let nearest = 0;
      items.forEach((item, index) => {
        const gap = Math.abs(item.offsetLeft - first.offsetLeft - row.scrollLeft);
        const best = Math.abs(items[nearest]!.offsetLeft - first.offsetLeft - row.scrollLeft);
        if (gap < best) nearest = index;
      });
      setActive(atEnd ? items.length - 1 : nearest);
    };
    update();
    row.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      row.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [cards.length]);

  if (cards.length === 0) return null;

  // Each press lands the next (or previous) card exactly on the row's left edge.
  const step = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    const items = [...row.children] as HTMLElement[];
    const first = items[0];
    if (!first) return;
    const lefts = items.map((item) => item.offsetLeft - first.offsetLeft);
    const at = row.scrollLeft;
    const target =
      direction === 1
        ? lefts.find((left) => left > at + 4)
        : [...lefts].reverse().find((left) => left < at - 4);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({
      left: target ?? (direction === 1 ? row.scrollWidth : 0),
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const goTo = (index: number) => {
    const row = rowRef.current;
    const items = row ? ([...row.children] as HTMLElement[]) : [];
    if (!row || !items[index] || !items[0]) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({
      left: items[index].offsetLeft - items[0].offsetLeft,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const arrow =
    "flex size-10 items-center justify-center rounded-full border bg-background text-foreground shadow-sm outline-none transition-[opacity,scale,background-color] duration-200 ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96] disabled:pointer-events-none disabled:opacity-0";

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
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <Link
            to="/search"
            className="mr-2 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            See all homes <ArrowRight className="size-4" aria-hidden />
          </Link>
          <button
            type="button"
            aria-label="Previous homes"
            disabled={edges.start}
            onClick={() => step(-1)}
            className={cn(arrow, "disabled:opacity-40")}
          >
            <ChevronLeft className="size-4" weight="bold" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="More homes"
            disabled={edges.end}
            onClick={() => step(1)}
            className={cn(arrow, "disabled:opacity-40")}
          >
            <ChevronRight className="size-4" weight="bold" aria-hidden />
          </button>
        </div>
      </div>

      <div className="relative mt-4">
        <div
          ref={rowRef}
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {cards.map((card) => (
            <div
              key={card.id}
              className="w-[78%] max-w-[300px] shrink-0 snap-start sm:w-[calc((100%-24px)/2.3)] sm:max-w-none lg:w-[calc((100%-36px)/3.4)]"
            >
              <FeaturedHomeCard card={card} compact />
            </div>
          ))}
        </div>
      </div>

      {/* Phones: swipe the row; the dots show where you are and how many there are. */}
      <div className="mt-2 flex items-center justify-between gap-3 sm:hidden">
        <Link
          to="/search"
          className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-primary"
        >
          See all homes <ArrowRight className="size-4" aria-hidden />
        </Link>
        {cards.length > 1 && (
          <div className="flex items-center" role="group" aria-label="Choose a home">
            {cards.map((card, index) => (
              <button
                key={card.id}
                type="button"
                aria-label={`Show home ${index + 1} of ${cards.length}`}
                aria-current={index === active ? "true" : undefined}
                onClick={() => goTo(index)}
                className="flex h-10 w-6 items-center justify-center outline-none focus-visible:[&>span]:ring-2 focus-visible:[&>span]:ring-ring"
              >
                <span
                  className={cn(
                    "h-2 rounded-full transition-[width,background-color] duration-200 ease-out",
                    index === active ? "w-5 bg-primary" : "w-2 bg-foreground/20",
                  )}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
