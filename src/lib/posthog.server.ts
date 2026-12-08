// SERVER ONLY. One shared posthog-node client per process; posthog-js is browser-only.
import { PostHog } from "posthog-node";

let posthogClient: PostHog | null = null;
let hasWarnedMissingToken = false;

/** The shared server client, or null when no project token is configured (PostHog stays off).
 *  Handlers are short-lived, so after capturing: `await posthog.flush().catch(() => {})`. */
export function getPostHogClient(): PostHog | null {
  const rawToken: unknown =
    process.env["VITE_PUBLIC_POSTHOG_PROJECT_TOKEN"] ??
    import.meta.env["VITE_PUBLIC_POSTHOG_PROJECT_TOKEN"];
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
      // Native PostHog logs: only lines sent through posthog.logger (see posthog-logs.server.ts) are exported.
      logs: { serviceName: "instayhomes-server" },
    });
  }
  return posthogClient;
}
