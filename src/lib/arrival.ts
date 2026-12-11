// Tracking links built on the admin Traffic page: https://instayhomes.com/?src=<link code>.
// The code is kept in this browser for 30 days, so a sign-up a few days later still counts for
// the link, and each link's visit is counted once per browser.
import { readJson, writeJson } from "@/lib/store";

const KEY = "instayhomes-arrival";
const SEEN_KEY = "instayhomes-arrival-seen";
const KEEP_MS = 30 * 86_400_000;
export const LINK_CODE = /^[a-z0-9-]{2,40}$/;

type Arrival = { slug: string; at: number };

/** The link code from `?src=` in a query string, or null when there is none or it's malformed. */
export function linkCodeFrom(search: string): string | null {
  const code = new URLSearchParams(search).get("src")?.trim().toLowerCase() ?? "";
  return LINK_CODE.test(code) ? code : null;
}

/** The link this browser last arrived through, within the last 30 days. */
export function readArrival(now = Date.now()): string | null {
  const a = readJson<Arrival | null>(KEY, null);
  if (!a || typeof a.slug !== "string" || typeof a.at !== "number") return null;
  return LINK_CODE.test(a.slug) && now - a.at < KEEP_MS ? a.slug : null;
}

/**
 * Remembers the link in the page's address. Returns the code when this browser hasn't been
 * counted for that link yet (so the caller records one visit), otherwise null.
 */
export function captureArrival(search: string, now = Date.now()): string | null {
  const slug = linkCodeFrom(search);
  if (!slug) return null;
  writeJson(KEY, { slug, at: now } satisfies Arrival);
  const seen = readJson<unknown>(SEEN_KEY, []);
  const list = Array.isArray(seen) ? seen.filter((s): s is string => typeof s === "string") : [];
  if (list.includes(slug)) return null;
  writeJson(SEEN_KEY, [...list, slug].slice(-50));
  return slug;
}
