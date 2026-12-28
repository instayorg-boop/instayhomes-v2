// One card for a home, the same in search, saved homes and the home page.
import { Link } from "@tanstack/react-router";
import { usePostHog } from "@posthog/react";
import { useState, type ReactNode } from "react";
import { Availability } from "@/components/availability";
import {
  Building2,
  ChevronRight,
  GraduationCap,
  HomeIcon,
  MapPin,
  SaveIcon,
} from "@/components/icons";
import { VerifiedIcon } from "@/components/verified-badge";
import { RentPrice } from "@/components/rent-currency";
import { WatermarkedPhoto } from "@/components/watermarked-photo";
import { toggleSaved, useSavedIds } from "@/lib/activity";
import { type HomeCard as Card } from "@/lib/homes";
import { cardPriceBasis, travelTimeLabel } from "@/lib/rental-clarity";

export function SaveHeart({
  homeId,
  title,
  className = "",
}: {
  homeId: string;
  title: string;
  className?: string;
}) {
  const saved = useSavedIds().includes(homeId);
  const posthog = usePostHog();
  // Only a tap pops the heart, not hearts that were already saved when the page loaded.
  const [tapped, setTapped] = useState(false);
  return (
    <button
      type="button"
      aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
      aria-pressed={saved}
      onClick={() => {
        setTapped(true);
        toggleSaved(homeId);
        posthog?.capture(saved ? "home_unsaved" : "home_saved", {
          home_id: homeId,
          source: "home_card",
        });
      }}
      className={`rounded-full bg-background/95 p-2 shadow-sm outline-none transition-[scale] duration-150 ease-out before:absolute before:-inset-1 before:content-[''] hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.92] ${className}`}
    >
      {/* Re-keyed so saving pops the heart once; unsaving just fades. */}
      <SaveIcon
        key={saved ? "saved" : "unsaved"}
        aria-hidden
        weight={saved ? "fill" : "regular"}
        className={`size-4 transition-[color,fill] ease-out ${saved ? `text-primary ${tapped ? "animate-in zoom-in-50 duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:animate-none" : ""}` : "duration-150"}`}
      />
    </button>
  );
}

export function HomeCard({
  card,
  footer,
  priority = false,
}: {
  card: Card;
  footer?: ReactNode;
  priority?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const removed = Boolean(card.removed);
  const travelTime = card.near ? travelTimeLabel(card.near.distance) : "";
  return (
    <article className="group min-w-0 overflow-hidden rounded-2xl border bg-card transition-[scale,border-color] duration-150 ease-out hover:border-primary has-[a:active]:scale-[0.98]">
      <div className={`relative overflow-hidden bg-muted `}>
        <Link
          to="/listing"
          search={{ home: card.id }}
          aria-label={`View ${card.title}`}
          className={`block aspect-[4/3] outline-none   focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring`}
        >
          {imageFailed || !card.image ? (
            <span className="flex size-full items-center justify-center">
              <HomeIcon className="size-8 text-muted-foreground/60" />
            </span>
          ) : (
            <WatermarkedPhoto
              src={card.image}
              alt={card.title}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              // Cached images can finish before React attaches onLoad, so check on mount too.
              ref={(img) => {
                if (img?.complete && img.naturalWidth > 0) setImageLoaded(true);
              }}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageFailed(true)}
              className={`size-full object-cover transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.02] ${imageLoaded ? "opacity-100" : "opacity-0"} ${removed ? "grayscale" : ""}`}
            />
          )}
        </Link>
        {removed ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background">
            No longer listed
          </span>
        ) : card.landlordVerified ? (
          <span className="pointer-events-none absolute left-3 top-3 flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-[11px] font-semibold shadow-sm">
            <VerifiedIcon className="size-3.5" /> Verified landlord
          </span>
        ) : null}
        <SaveHeart homeId={card.id} title={card.title} className="absolute right-3 top-3" />
      </div>
      <Link
        to="/listing"
        search={{ home: card.id }}
        className={`block outline-none focus-visible:ring-2 focus-visible:ring-ring px-4 py-3 focus-visible:ring-inset ${removed ? "opacity-60" : ""}`}
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            className={`line-clamp-2 min-w-0 text-pretty text-sm leading-5 wrap-anywhere font-sans font-medium tracking-normal`}
            title={card.title}
          >
            {card.title}
          </h2>
          {card.rating && !removed && (
            <span className="shrink-0 text-sm tabular-nums">★ {card.rating}</span>
          )}
        </div>
        <p className="mt-1 flex min-w-0 items-start gap-1.5 text-sm text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span className="min-w-0 wrap-anywhere" title={card.area}>
            {card.area}
          </span>
        </p>
        {card.near && (
          <p className="mt-1 flex min-w-0 items-start gap-1.5 text-sm text-muted-foreground">
            <GraduationCap className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="min-w-0 wrap-anywhere">
              {card.near.distance} to {card.near.name}
              {travelTime && <span className="whitespace-nowrap"> · {travelTime}</span>}
            </span>
          </p>
        )}
        <p className="mt-1 flex min-w-0 items-start gap-1.5 text-sm text-muted-foreground">
          <Building2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span className="min-w-0 wrap-anywhere" title={card.type}>
            {card.type}
          </span>
        </p>
        {removed ? (
          <p className="mt-2 text-sm text-muted-foreground">
            The landlord has taken this home down.
          </p>
        ) : (
          <>
            <p className="mt-2 text-base tabular-nums">
              <span className="font-display text-lg font-medium">
                From <RentPrice amount={card.price} />
              </span>
            </p>
            <p className="text-xs text-muted-foreground">{cardPriceBasis()}</p>
            <Availability
              available={card.available}
              left={card.availableRooms}
              className="mt-1.5"
            />
            <span className="mt-3 flex items-center justify-between rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-primary/90">
              View details <ChevronRight className="size-4" aria-hidden />
            </span>
          </>
        )}
      </Link>
      {footer}
    </article>
  );
}

/** Grey blocks in the shape of a card, while homes load. */
export function HomeCardSkeleton() {
  return (
    <div aria-hidden className={`animate-pulse overflow-hidden rounded-2xl border bg-card`}>
      <div className={`aspect-[4/3] bg-muted `} />
      <div className="px-4 pb-4">
        <div className="mt-3 h-4 w-4/5 rounded-md bg-muted" />
        <div className="mt-2 h-3.5 w-1/2 rounded-md bg-muted" />
        <div className="mt-3 h-4 w-1/3 rounded-md bg-muted" />
      </div>
    </div>
  );
}
