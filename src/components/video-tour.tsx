// A home's video tour: a "Video tour" pill on the photos, a tile at the top of the full gallery,
// and a full-screen player. Nothing loads from YouTube until the student opens the player, so
// browsing a listing never spends their data on video.
import { Loader2, Play, X } from "lucide-react";
import { useState } from "react";
import { embedUrl, isVertical, type VideoTour } from "@/lib/video";

const press =
  "transition-[scale,background-color,opacity] duration-150 ease-out active:scale-[0.97] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

/** Small round play mark, red like our primary actions. */
function PlayMark({ className = "size-6" }: { className?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-primary text-primary-foreground ${className}`}
    >
      <Play className="ml-[8%] size-[45%] fill-current" aria-hidden />
    </span>
  );
}

/** The pill on the listing photos, beside "All photos". */
export function VideoTourButton({ video, onClick }: { video: VideoTour; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-10 items-center gap-2 rounded-full bg-background/95 py-2 pl-2 pr-4 text-[13px] font-semibold shadow-md backdrop-blur-sm hover:bg-background ${press}`}
    >
      <PlayMark />
      Video tour
      {video.duration && (
        <span className="font-medium tabular-nums text-muted-foreground">{video.duration}</span>
      )}
    </button>
  );
}

/** A still with a big play button, for the top of the full photo gallery. */
export function VideoTile({
  video,
  poster,
  onClick,
}: {
  video: VideoTour;
  poster: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Play the video tour"
      className={`group relative block aspect-video w-full overflow-hidden rounded-xl bg-neutral-900 ${press}`}
    >
      {poster && <img src={poster} alt="" className="size-full object-cover opacity-80" />}
      <span
        className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent"
        aria-hidden
      />
      <span className="absolute inset-0 grid place-items-center">
        <PlayMark className="size-16 shadow-xl transition-transform duration-200 ease-out group-hover:scale-105" />
      </span>
      <span className="absolute bottom-4 left-4 text-left text-white">
        <span className="block text-base font-semibold">Video tour</span>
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
  const src = embedUrl(video.url);
  const vertical = isVertical(video.url);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} video tour`}
      className="fixed inset-0 z-60 flex flex-col bg-black text-white animate-in fade-in-0 duration-200 ease-out"
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Video tour</p>
          <p className="mt-0.5 truncate text-xs text-white/60">{title}</p>
        </div>
        <button
          autoFocus
          type="button"
          aria-label="Close video"
          onClick={onClose}
          className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 ${press}`}
        >
          <X className="size-5" />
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
                <img src={poster} alt="" className="size-full object-cover opacity-40 blur-sm" />
              )}
              <div className="absolute inset-0 grid place-items-center">
                <Loader2 className="size-8 animate-spin text-white/80" aria-label="Loading video" />
              </div>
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
