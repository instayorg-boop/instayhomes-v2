// Supabase stamps each session with an expiry on the server's clock, and supabase-js compares it
// with the device's. On a phone running an hour or more fast every new session looks expired, so
// it is refreshed in a loop until the rate limit signs the person out. Restate the expiry on the
// device's own clock instead. The server still enforces the real expiry of the token itself.
export const deviceClockFetch: typeof fetch = async (request, init) => {
  const response = await fetch(request, init);
  const url = request instanceof Request ? request.url : String(request);
  if (!response.ok || !/\/auth\/v1\/(token|verify|signup)(\?|$)/.test(url)) return response;

  const body: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  if (!body || typeof body !== "object" || !("expires_in" in body)) return response;
  const lifetime = Number(body.expires_in);
  if (!Number.isFinite(lifetime)) return response;

  const headers = new Headers(response.headers);
  // The body is decoded and its length has changed.
  headers.delete("content-encoding");
  headers.delete("content-length");
  return new Response(
    JSON.stringify({ ...body, expires_at: Math.floor(Date.now() / 1000) + lifetime }),
    { status: response.status, statusText: response.statusText, headers },
  );
};
