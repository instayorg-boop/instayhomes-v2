// A home's video tour. Landlords (or our team) paste a YouTube link, ideally an unlisted video;
// YouTube picks the quality for the student's connection, which matters on mobile data.

export type VideoTour = {
  /** Any YouTube link: watch?v=, youtu.be/, /shorts/ or /embed/. */
  url: string;
  /** Shown on the button and tile, like "1:45". Optional. */
  duration?: string;
};

/** The video id from a YouTube link, or null if it isn't one we recognise. */
export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1) || null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const match = /^\/(shorts|embed|live)\/([\w-]{6,})/.exec(u.pathname);
      return match?.[2] ?? null;
    }
  } catch {
    // Not a URL at all.
  }
  return null;
}

/** A pasted link ready to store ("youtu.be/…" gets https://), or null if it isn't YouTube. */
export function videoLink(input: string): string | null {
  const s = input.trim();
  const url = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  return youtubeId(url) ? url : null;
}

/** Shorts are filmed upright, so the player is upright too. */
export const isVertical = (url: string) => url.includes("/shorts/");

/**
 * The embed address. youtube-nocookie keeps YouTube from setting tracking cookies until the
 * student presses play; autoplay is fine because the player only opens when they ask for it.
 */
export function embedUrl(url: string): string | null {
  const id = youtubeId(url);
  if (!id) return null;
  const params = new URLSearchParams({
    autoplay: "1",
    rel: "0",
    playsinline: "1",
    modestbranding: "1",
  });
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`;
}
