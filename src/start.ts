import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

const errorMiddleware = createMiddleware().server(async ({ next, request }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    // Single server-side place where unhandled request errors reach PostHog. Never blocks the response.
    try {
      const { getPostHogClient } = await import("./lib/posthog.server");
      const posthog = getPostHogClient();
      if (posthog) {
        const distinctId = request.headers.get("X-PostHog-Distinct-Id") || undefined;
        posthog.captureException(error, {
          ...(distinctId ? { distinctId } : {}),
          properties: { $session_id: request.headers.get("X-PostHog-Session-Id") || undefined },
        });
        await posthog.flush().catch(() => {});
        const { serverLog } = await import("./lib/posthog-logs.server");
        await serverLog("error", "unhandled server request error", {
          method: request.method,
          error_name: error instanceof Error ? error.name : "UnknownError",
        });
      }
    } catch {
      // Analytics must never break error handling.
    }
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// Attaches the browser's Supabase access token to every server function call so server code
// (src/lib/db/auth.server.ts) can tell who is calling. Client side only; the token is verified
// server side with supabase.auth.getUser, never trusted as sendContext.
const attachAuthToken = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { getAccessToken } = await import("./lib/auth");
  const token = await getAccessToken();
  return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
});

// requestMiddleware runs on every request; functionMiddleware only on server functions, where
// client sendContext is unvalidated input. Append to these arrays, never replace them.
// Enabling Lovable Cloud adds functionMiddleware: [attachSupabaseAuth], the bearer token that
// requireSupabaseAuth server functions need. Add it by hand only if Lovable Cloud or a
// user-managed Supabase project is connected, no middleware here sets Authorization, and the
// project did not intentionally replace it.
export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, csrfMiddleware],
  functionMiddleware: [attachAuthToken],
}));
