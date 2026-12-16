// A home's video tour: a "Video tour" pill on the photos, a tile at the top of the full gallery,
// and a full-screen player. Nothing loads from YouTube until the student opens the player, so
// browsing a listing never spends their data on video.
import { useHideSalesAgent } from "@/components/SalesAgentWidget";
import { Play, X } from "@/components/icons";
import { WatermarkedPhoto } from "@/components/watermarked-photo";
import { useState } from "react";
import { embedUrl, isVertical, type VideoTour } from "@/lib/video";
import { cn } from "@/lib/utils";

const press =
  "transition-[scale,background-color,opacity] duration-150 ease-out active:scale-[0.97] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/** Small round play mark, red like our primary actions. */
function PlayMark({ className = "size-6" }: { className?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-primary text-primary-foreground ${className}`}
    >
      <Play weight="fill" className="size-[45%] translate-x-px" aria-hidden />
    </span>
  );
}

/** The pill on the listing photos, beside "All photos". */
export function VideoTourButton({ video, onClick }: { video: VideoTour; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-9 items-center gap-2 rounded-full bg-foreground pl-1.5 pr-3.5 text-[13px] font-medium text-background shadow-sm hover:bg-foreground/90 ${press}`}
    >
      <PlayMark />
      Video tour
      {video.duration && (
        <span className="font-medium tabular-nums text-background/70">{video.duration}</span>
      )}
    </button>
  );
}

/** A still with a big play button, for the top of the full photo gallery. */
export function VideoTile({
  video,
  poster,
  onClick,
  className = "aspect-video w-full",
}: {
  video: VideoTour;
  poster: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Play the video tour"
      className={cn(
        "group relative block overflow-hidden rounded-2xl bg-neutral-900",
        className,
        press,
      )}
    >
      {poster && (
        <WatermarkedPhoto
          src={poster}
          alt=""
          frameClassName="absolute inset-0"
          className="size-full object-cover opacity-80"
        />
      )}
      <span className="absolute inset-0 bg-black/30" aria-hidden />
      <span className="absolute inset-0 grid place-items-center">
        <PlayMark className="size-12 transition-transform duration-200 ease-out group-hover:scale-105" />
      </span>
      <span className="absolute bottom-4 left-4 text-left text-white">
        <span className="type-title block">Video tour</span>
        <span className="block text-xs text-white/80">
          {video.duration ? `${video.duration} · ` : ""}Plays on YouTube, uses mobile data
        </span>
      </span>
    </button>
  );
}

/**
 * Full-screen player over the listing. The parent owns open/close (and Esc), like the photo
 * viewer. The still shows behind a spinner until YouTube's player has loaded.
 */
export function VideoPlayer({
  video,
  title,
  poster,
  onClose,
}: {
  video: VideoTour;
  title: string;
  poster: string;
  onClose: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  useHideSalesAgent(true);
  const src = embedUrl(video.url);
  const vertical = isVertical(video.url);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} video tour`}
      className="fixed inset-0 z-[75] flex flex-col bg-black text-white animate-in fade-in-0 duration-200 ease-out"
    >
      <div className="flex min-h-14 items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <div className="min-w-0">
          <p className="type-subtitle truncate">Video tour</p>
          <p className="mt-0.5 truncate text-xs text-white/60">{title}</p>
        </div>
        <button
          autoFocus
          type="button"
          aria-label="Close video"
          onClick={onClose}
          className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 ${press}`}
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center px-0 pb-4 sm:px-8 sm:pb-8">
        <div
          className={`relative overflow-hidden bg-neutral-900 sm:rounded-2xl ${
            vertical
              ? "aspect-9/16 h-full max-h-full max-w-full"
              : "aspect-video max-h-full w-full max-w-6xl"
          }`}
        >
          {/* Shown until the player is ready, so the screen is never a black void. */}
          {!loaded && (
            <div className="absolute inset-0">
              {poster && (
                <WatermarkedPhoto
                  src={poster}
                  alt=""
                  frameClassName="absolute inset-0"
                  className="size-full object-cover opacity-40 blur-sm"
                />
              )}
              {/* Pulses while the player loads. */}
              <div
                role="status"
                aria-label="Loading video"
                className="absolute inset-0 animate-pulse bg-white/10"
              />
            </div>
          )}
          {src ? (
            <iframe
              src={src}
              title={`${title} video tour`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              onLoad={() => setLoaded(true)}
              className={`absolute inset-0 size-full transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
            />
          ) : (
            <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-white/70">
              This video can't be played right now.
            </p>
          )}
        </div>
      </div>

      <p className="px-5 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-white/50">
        On mobile data? Tap ⚙ in the player to pick a lower quality.
      </p>
    </div>
  );
}
