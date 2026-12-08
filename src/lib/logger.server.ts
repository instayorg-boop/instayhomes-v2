// SERVER ONLY. Dedicated logger for PostHog Logs (posthog-node native logs API, OTLP under the hood).
// Only lines written through this module are exported; the app's existing console output and
// loggers are untouched. To also route existing logs, call `serverLog` from the existing logging
// sites (e.g. next to the console.error in src/start.ts).
//
// Never pass secrets, request bodies, or user data (emails, names, phone numbers) as attributes.
import type { PostHog } from "posthog-node";

import { getPostHogClient } from "./posthog.server";

type LogAttributes = NonNullable<Parameters<PostHog["logger"]["info"]>[1]>;

type ServerLogLevel = "debug" | "info" | "warn" | "error";

/**
 * Queues one log line and returns immediately; delivery never blocks the caller. Does nothing
 * when PostHog is not configured, and never throws.
 */
export function serverLog(level: ServerLogLevel, body: string, attributes?: LogAttributes): void {
  try {
    getPostHogClient()?.logger[level](body, attributes);
  } catch {
    // Logging must never break the app's own work.
  }
}

/**
 * Sends queued log lines. Workers are torn down after the response, so call this (without
 * delaying the response where possible) after logging in a handler. Never rejects.
 */
export async function flushServerLogs(): Promise<void> {
  try {
    await getPostHogClient()?.flush();
  } catch {
    // Never fail the handler because PostHog is unreachable.
  }
}
