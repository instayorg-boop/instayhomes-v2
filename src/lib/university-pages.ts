// Each university's page lives at a clean address, /student-accommodation/unza, which reads better
// in search results than /search?university=unza and is easier for Google to treat as its own page.
// The /search route still renders it: the router rewrites the clean address to /search?university=
// on the way in and back on the way out, so every <Link to="/search" search={{ university }}> shows
// the clean address. Old /search?university= links get a permanent redirect (src/server.ts).
import type { LocationRewrite } from "@tanstack/react-router";

export const UNIVERSITY_PAGE_PREFIX = "/student-accommodation";

/** The path of a university's page, e.g. /student-accommodation/unza. */
export const universityPagePath = (id: string) =>
  `${UNIVERSITY_PAGE_PREFIX}/${encodeURIComponent(id)}`;

const PAGE = /^\/student-accommodation\/([^/]+)\/?$/;

const decode = (part: string) => {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
};

/** /student-accommodation/unza?max=1500 → /search?university=unza&max=1500 (what the router reads). */
export function toSearchUrl(url: URL): URL | undefined {
  const match = PAGE.exec(url.pathname);
  const id = match ? decode(match[1]!) : null;
  if (!id) return undefined;
  url.pathname = "/search";
  url.searchParams.set("university", id);
  return url;
}

/** /search?university=unza&max=1500 → /student-accommodation/unza?max=1500 (what people see). */
export function toUniversityPageUrl(url: URL): URL | undefined {
  if (url.pathname !== "/search" && url.pathname !== "/search/") return undefined;
  const id = url.searchParams.get("university")?.trim();
  if (!id) return undefined;
  url.searchParams.delete("university");
  url.pathname = universityPagePath(id);
  return url;
}

export const universityPageRewrite: LocationRewrite = {
  input: ({ url }) => toSearchUrl(url),
  output: ({ url }) => toUniversityPageUrl(url),
};

/**
 * Where an address from the previous version of the site now lives, or null. Google and old shared
 * links still send people to these. Old listing links with a uuid have no home to go to any more,
 * so they stay a 404.
 */
export function oldSiteRedirect(requestUrl: string): string | null {
  const { pathname, search } = new URL(requestUrl);
  const path = pathname.replace(/\/+$/, "").toLowerCase();
  if (path === "/landlord") return `/landlords${search}`;
  if (path === "/faq") return `/help${search}`;
  if (path === "/university") return `/universities${search}`;
  const university = /^\/university\/([^/]+)$/.exec(path);
  if (university) {
    const id = decode(university[1]!);
    return id ? universityPagePath(id) + search : null;
  }
  const listing = /^\/listings\/([^/]+)$/.exec(path);
  if (listing && !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(listing[1]!)) {
    const id = decode(listing[1]!);
    if (!id) return null;
    const params = new URLSearchParams(search);
    params.set("home", id);
    return `/listing?${params}`;
  }
  return null;
}

/**
 * Where an old /search?university= address now lives (path and query, for a 301), or null when
 * the request isn't one.
 */
export function legacyUniversityRedirect(requestUrl: string): string | null {
  const url = toUniversityPageUrl(new URL(requestUrl));
  return url ? url.pathname + url.search : null;
}
