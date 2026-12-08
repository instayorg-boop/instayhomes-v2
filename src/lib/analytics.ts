// Browser-side capture helper. PostHogProvider (src/routes/__root.tsx) is only mounted when the
// project token is set, so every capture goes through this guard and is a no-op without it.
// Distinct id and person properties are set once by PostHogIdentify in __root.tsx; never put
// emails, names or phone numbers in event properties.
import { usePostHog } from "@posthog/react";
import { useCallback } from "react";

const isPostHogConfigured = Boolean(
  (import.meta.env["VITE_PUBLIC_POSTHOG_PROJECT_TOKEN"] as string | undefined)?.trim(),
);

export function useCapture() {
  const posthog = usePostHog();
  return useCallback(
    (event: string, properties?: Record<string, unknown>) => {
      if (!isPostHogConfigured) return;
      posthog.capture(event, properties);
    },
    [posthog],
  );
}
