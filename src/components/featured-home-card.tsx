// The larger card for homes Instay features: the photo fills the card down to the buttons and
// eases into deep red at its bottom, under the details. Featured homes show first in search.
// "Video" opens the player over the results; closing it leaves the student where they were.
import { Link } from "@tanstack/react-router";
import { usePostHog } from "@posthog/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Availability } from "@/components/availability";
import { ChevronRight, GraduationCap, HomeIcon, MapPin, Play, Star } from "@/components/icons";
import { RentPrice } from "@/components/rent-currency";
import { VerifiedIcon } from "@/components/verified-badge";
import { VideoPlayer } from "@/components/video-tour";
import { WatermarkedPhoto } from "@/components/watermarked-photo";
import { type HomeCard as Card } from "@/lib/homes";
import { cn } from "@/lib/utils";
import { cardPriceBasis, travelTimeLabel } from "@/lib/rental-clarity";

/** Deep red, eased: solid for the bottom 15% of the photo, clear from 65% up. */
const FADE = `linear-gradient(to top, ${[
  [0, 1],
  [15, 1],
  [22, 0.93],
  [29, 0.8],
  [36, 0.62],
  [43, 0.43],
  [49, 0.26],
  [55, 0.12],
  [60, 0.04],
  [65, 0],
]
  .map(([at, alpha]) => `rgb(74 16 34 / ${alpha}) ${at}%`)
  .join(", ")})`;

export function FeaturedHomeCard({
  card,
  priority = false,
  compact = false,
}: {
  card: Card;
  priority?: boolean;
  /** Shorter card with smaller type, for rows of several (the home page). */
  compact?: boolean;
}) {
  const posthog = usePostHog();
  const [playing, setPlaying] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const extra = card.featured;
  const video = extra?.video;
  // The searched university when there is one, otherwise the closest.
  const near = card.near ?? extra?.nearest;
  const travelTime = near ? travelTimeLabel(near.distance) : "";

  // Same as the listing page's player: Esc closes it and the results don't scroll behind it.
  useEffect(() => {
    if (!playing) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setPlaying(false);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [playing]);

  return (
    <article
      className={cn(
        "group relative isolate min-w-0",
        compact ? "min-h-[23rem]" : "min-h-[28rem]",
        "overflow-hidden rounded-2xl bg-[#4A1022] text-white transition-[scale] duration-150 ease-out has-[a:active]:scale-[0.98]",
      )}
    >
      {imageFailed || !card.image ? (
        <span className="absolute inset-x-0 top-0 bottom-[4.5rem] flex items-center justify-center">
          <HomeIcon className="size-10 text-white/40" />
        </span>
      ) : (
        <WatermarkedPhoto
          src={card.image}
          alt={card.title}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          onError={() => setImageFailed(true)}
          frameClassName="absolute inset-x-0 top-0 bottom-[4.5rem] overflow-hidden"
          watermarkTopClassName="top-[30%]"
          className="size-full object-cover transition-[scale] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.02]"
        />
      )}

      {/* Solid at the photo's bottom edge and easing off as it goes up, so white text reads on any
          photo without a hard edge. It reaches 2px past the photo so no line shows above the
          buttons. The top stays clear, where the watermark sits. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 bottom-[calc(4.5rem-2px)]"
        style={{ background: FADE }}
      />

      {/* Like a "Must-see" tag, so the card says why it's on top without the word Featured. */}
      <span className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-1 rounded-lg bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground shadow-sm">
        <Star weight="fill" className="size-3.5 text-primary" aria-hidden /> Must-see
      </span>

      <Link
        to="/listing"
        search={{ home: card.id }}
        className="absolute inset-0 flex flex-col justify-end px-4 pb-[5rem] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {/* One line: a long name ends in "..." and the check always shows right after it. */}
        <h2
          className={cn(
            "flex min-w-0 items-center gap-1.5 font-display font-medium",
            compact ? "text-lg leading-6" : "text-xl leading-6",
          )}
        >
          <span className="min-w-0 truncate" title={card.title}>
            {card.title}
          </span>
          {card.landlordVerified && (
            <span
              role="img"
              aria-label="Verified landlord"
              title="Verified landlord"
              className="shrink-0"
            >
              <VerifiedIcon className="block size-[18px]" />
            </span>
          )}
        </h2>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-white/80">
          <MapPin className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 truncate">{card.area}</span>
        </p>
        {near && (
          <p className="mt-1 flex items-start gap-1.5 text-sm text-white/80">
            <GraduationCap className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="min-w-0 wrap-anywhere">
              {near.distance} to {near.name}
              {travelTime && <span className="whitespace-nowrap"> · {travelTime}</span>}
            </span>
          </p>
        )}
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2 tabular-nums">
          <span className={cn("font-display font-medium", compact ? "text-xl" : "text-2xl")}>
            <RentPrice amount={card.price} />
            {extra?.priceTo && (
              <>
                {" to "}
                <RentPrice amount={extra.priceTo} />
              </>
            )}
          </span>
          <span className="text-xs text-white/70">{cardPriceBasis()}</span>
        </p>
        <Availability
          available={card.available}
          left={card.availableRooms}
          className="mt-1 [&.text-muted-foreground]:text-white/70 [&_span.text-muted-foreground]:text-white/70"
        />
      </Link>

      <div className="absolute inset-x-4 bottom-4 flex gap-2">
        {video && (
          <button
            type="button"
            onClick={() => {
              setPlaying(true);
              posthog?.capture("video_tour_opened", { home_id: card.id, source: "featured_card" });
            }}
            aria-label="Play the video tour"
            className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-white/15 px-3 text-sm font-semibold backdrop-blur-sm outline-none transition-[background-color,scale] duration-150 ease-out hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white active:scale-[0.97]"
          >
            <Play weight="fill" className="size-4" aria-hidden /> Video
          </button>
        )}
        <Link
          to="/listing"
          search={{ home: card.id }}
          tabIndex={-1}
          className="flex h-10 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          View details <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>

      {/* On the page body, so the card's clipping and layering can't cover the player. */}
      {playing &&
        video &&
        createPortal(
          <VideoPlayer
            video={video}
            title={card.title}
            poster={card.image}
            onClose={() => setPlaying(false)}
          />,
          document.body,
        )}
    </article>
  );
}
