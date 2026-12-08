import { PostHog } from "posthog-node";

let posthogClient: PostHog | null = null;
let hasWarnedMissingToken = false;

/**
 * Server-side PostHog client (singleton). Returns null when no project token is configured so
 * the app keeps working without PostHog. Handlers are short-lived: after capturing, call
 * `await posthog.flush().catch(() => {})` so the event is sent before the invocation ends.
 */
export function getPostHogClient(): PostHog | null {
  const rawToken =
    process.env["VITE_PUBLIC_POSTHOG_PROJECT_TOKEN"] ??
    (import.meta.env["VITE_PUBLIC_POSTHOG_PROJECT_TOKEN"] as string | undefined);
  const token = typeof rawToken === "string" && rawToken.trim() ? rawToken.trim() : undefined;

  if (!token) {
    if (
      !import.meta.env.PROD &&
      process.env["NODE_ENV"] !== "production" &&
      !hasWarnedMissingToken
    ) {
      hasWarnedMissingToken = true;
      console.warn(
        "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
      );
    }
    return null;
  }

  if (!posthogClient) {
    posthogClient = new PostHog(token, {
      host:
        process.env["VITE_PUBLIC_POSTHOG_HOST"] ||
        (import.meta.env["VITE_PUBLIC_POSTHOG_HOST"] as string | undefined) ||
        "https://us.i.posthog.com",
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      enableExceptionAutocapture: true,
      // Native PostHog Logs. Only lines written through src/lib/logger.server.ts are exported.
      logs: {
        serviceName: "instayhomes-server",
        environment: import.meta.env.PROD ? "production" : "development",
      },
    });
  }
  return posthogClient;
}
