import { createIsomorphicFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { NOT_FOUND_HEADER } from "@/lib/not-found-header";

/**
 * Answers the current page request with 404 while the page still renders its own "not found"
 * message. Without it a missing home or guide is sent as 200, which Google treats as a real page.
 * Call it from a loader. Does nothing in the browser.
 *
 * The router sets a rendered page's status itself and ignores setResponseStatus, so this leaves a
 * header that src/server.ts turns into the status.
 */
export const markNotFound = createIsomorphicFn()
  .server(() => setResponseHeader(NOT_FOUND_HEADER, "1"))
  .client(() => undefined);
