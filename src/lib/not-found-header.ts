/** Internal marker from a loader (markNotFound) to src/server.ts. Never sent to visitors. */
export const NOT_FOUND_HEADER = "x-instay-not-found";

/** Sends a marked page as 404 and drops the marker; every other response is returned as it is. */
export function applyNotFoundStatus(response: Response): Response {
  if (!response.headers.has(NOT_FOUND_HEADER)) return response;
  const headers = new Headers(response.headers);
  headers.delete(NOT_FOUND_HEADER);
  // Only a page that rendered normally: a redirect or an error keeps its own status.
  const status = response.status === 200 ? 404 : response.status;
  return new Response(response.body, { status, headers });
}
