// One card for a home, the same in search, saved homes and the home page.
import { Link } from "@tanstack/react-router";
import { Heart, Home as HomeIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Availability } from "@/components/availability";
import { VerifiedIcon } from "@/components/verified-badge";
import { toggleSaved, useSavedIds } from "@/lib/activity";
import { formatKwacha, type HomeCard as Card } from "@/lib/homes";

export function SaveHeart({ homeId, title, className = "" }: { homeId: string; title: string; className?: string }) {
  const saved = useSavedIds().includes(homeId);
  return (
    <button
      type="button"
      aria-label={saved ? `Remove ${title} from saved homes` : `Save ${title}`}
      aria-pressed={saved}
      onClick={() => toggleSaved(homeId)}
      className={`rounded-full bg-background/95 p-2 shadow-sm transition-transform duration-150 ease-out hover:scale-105 active:scale-95 ${className}`}
    >
      <Heart className={`size-4 ${saved ? "fill-primary text-primary" : ""}`} />
    </button>
  );
}

export function HomeCard({ card, footer }: { card: Card; footer?: ReactNode }) {
  const [imageFailed, setImageFailed] = useState(false);
  const removed = Boolean(card.removed);
  return (
    <article className="group min-w-0">
      <div className="relative overflow-hidden rounded-xl bg-muted">
        <Link to="/listing" search={{ home: card.id }} aria-label={`View ${card.title}`} className="block aspect-[4/3]">
          {imageFailed || !card.image ? (
            <span className="flex size-full items-center justify-center">
              <HomeIcon className="size-8 text-muted-foreground/60" />
            </span>
          ) : (
            <img
              src={card.image}
              alt={card.title}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className={`size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] ${removed ? "grayscale" : ""}`}
            />
          )}
        </Link>
        {removed ? (
          <span className="absolute left-3 top-3 rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background">
            No longer listed
          </span>
        ) : (
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-[11px] font-semibold shadow-sm">
            <VerifiedIcon className="size-3.5" /> Verified landlord
          </span>
        )}
        <SaveHeart homeId={card.id} title={card.title} className="absolute right-3 top-3" />
      </div>
      <Link to="/listing" search={{ home: card.id }} className={`mt-3 block ${removed ? "opacity-60" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-2 text-sm font-semibold leading-5 group-hover:underline" title={card.title}>{card.title}</h2>
          {card.rating && !removed && <span className="shrink-0 text-sm">★ {card.rating}</span>}
        </div>
        <p className="mt-0.5 truncate text-sm text-muted-foreground" title={card.area}>
          {card.area} · {card.type}
        </p>
        {removed ? (
          <p className="mt-2 text-sm text-muted-foreground">The landlord has taken this home down.</p>
        ) : (
          <>
            <p className="mt-2 text-base">
              <span className="font-bold">From {formatKwacha(card.price)}</span>
              <span className="text-sm text-muted-foreground"> / month</span>
            </p>
            <Availability available={card.available} left={card.availableRooms} className="mt-1.5" />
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
    <div aria-hidden className="animate-pulse">
      <div className="aspect-[4/3] rounded-xl bg-muted" />
      <div className="mt-3 h-4 w-4/5 rounded bg-muted" />
      <div className="mt-2 h-3.5 w-1/2 rounded bg-muted" />
      <div className="mt-3 h-4 w-1/3 rounded bg-muted" />
    </div>
  );
}
