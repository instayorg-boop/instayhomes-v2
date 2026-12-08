// SERVER ONLY. Dedicated PostHog log channel. Only lines sent through serverLog() are exported;
// the app's console output and existing loggers are untouched. Never pass secrets, request
// bodies, emails, names or phone numbers in `attributes`.
import { getPostHogClient } from "@/lib/posthog.server";

type LogLevel = "info" | "warn" | "error";
type LogAttributes = Record<string, string | number | boolean>;

/** Emit one purpose-written log line to PostHog Logs, then give the send a short bounded window
 *  (handlers are short-lived). Never throws and never fails the caller's own work. */
export async function serverLog(
  level: LogLevel,
  message: string,
  attributes: LogAttributes = {},
): Promise<void> {
  try {
    const posthog = getPostHogClient();
    if (!posthog) return;
    posthog.logger[level](message, attributes);
    await posthog.flush().catch(() => {});
  } catch {
    // Logging must never break a request.
  }
}
