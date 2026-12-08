import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { IconContext } from "@phosphor-icons/react";
import { PostHogProvider, usePostHog } from "@posthog/react";
import { useEffect, useRef, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { button } from "@/components/calm-ui";

import { organizationLd, websiteLd, HERO_DESCRIPTION } from "@/lib/seo";
import { WelcomeCard } from "@/components/welcome-card";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { RegisteredStrip } from "@/components/registered-strip";
import { OfflineBanner } from "@/components/offline-banner";
import { NotFoundPage } from "@/components/not-found";
import { SalesAgentWidget } from "@/components/SalesAgentWidget";

const rawPosthogToken = import.meta.env["VITE_PUBLIC_POSTHOG_PROJECT_TOKEN"] as string | undefined;
const posthogToken =
  typeof rawPosthogToken === "string" && rawPosthogToken.trim()
    ? rawPosthogToken.trim()
    : undefined;
const posthogHost =
  (import.meta.env["VITE_PUBLIC_POSTHOG_HOST"] as string | undefined)?.trim() ||
  "https://us.i.posthog.com";

// Only raise the browser console error on the client in development when the token is unset.
if (typeof window !== "undefined" && !posthogToken && import.meta.env.DEV) {
  console.error(
    "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
}

// Ties PostHog to the signed-in user. The auth store (src/lib/auth.ts) is the single place that
// learns who the user is (login, signup and session restore on reload all end in status
// "signedIn"), so identify once per user id here and reset on sign-out. The distinct id is the
// Supabase user id; email and name are person properties, never event properties.
// Only mounted when PostHogProvider is (token set).
function PostHogIdentify() {
  const posthog = usePostHog();
  const { status, user, profile, roles, isAdmin } = useAuth();
  const identifiedId = useRef<string | null>(null);
  const userId = user?.id;
  const email = user?.email;
  const name = profile?.name;

  // Synchronises an external system (the PostHog SDK) with the external auth store.
  useEffect(() => {
    if (status === "signedIn" && userId) {
      if (identifiedId.current === userId) return;
      // Switching straight from one account to another: start clean first.
      if (identifiedId.current) posthog.reset();
      identifiedId.current = userId;
      posthog.identify(userId, {
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
        roles,
        is_admin: isAdmin,
      });
    } else if (status === "signedOut" && identifiedId.current) {
      // Only on the transition out of an identified session, never on an anonymous page load.
      identifiedId.current = null;
      posthog.reset();
    }
  }, [posthog, status, userId, email, name, roles, isAdmin]);

  return null;
}

function NotFoundComponent() {
  return <NotFoundPage />;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const posthog = usePostHog();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    // React error boundaries swallow errors before window.onerror, so PostHog's exception
    // autocapture never sees them. Report them here, once, for every route.
    if (posthogToken) {
      posthog.captureException(error, { boundary: "tanstack_root_error_component" });
    }
  }, [error, posthog]);

  return (
    <div className="calm-shell flex min-h-svh items-center justify-center bg-page px-4 text-foreground">
      <div className="max-w-md text-center">
        <h1 className="type-page">This page didn't load</h1>
        <p className="mt-2 text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className={button.primary}
          >
            Try again
          </button>
          <a href="/" className={button.outline}>
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#ffffff" },
      { title: "Student accommodation in Zambia: hostels, boarding houses | Instay Homes" },
      { name: "description", content: HERO_DESCRIPTION },
      { name: "author", content: "Instayhomes" },
      { property: "og:title", content: "Instay Homes: student accommodation in Zambia" },
      { property: "og:description", content: HERO_DESCRIPTION },
      { property: "og:site_name", content: "Instay Homes" },
      { property: "og:locale", content: "en_ZM" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [organizationLd(), websiteLd()],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:wght@400;500&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {/* Skip PostHogProvider when the token is missing instead of passing an empty apiKey. */}
        {posthogToken ? (
          <PostHogProvider
            apiKey={posthogToken}
            options={{
              api_host: posthogHost,
              ui_host: posthogHost.includes("eu.")
                ? "https://eu.posthog.com"
                : "https://us.posthog.com",
              defaults: "2026-08-30",
              capture_exceptions: true,
              debug: import.meta.env.DEV,
              // Adds X-POSTHOG-SESSION-ID / X-POSTHOG-DISTINCT-ID to same-origin requests.
              // Guarded for SSR, where window is undefined.
              tracing_headers: typeof window !== "undefined" ? [window.location.hostname] : [],
            }}
          >
            {children}
          </PostHogProvider>
        ) : (
          children
        )}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // The admin brings its own theme (see styles.css); everything else uses the calm one.
  const admin = useRouterState({ select: (state) => state.location.pathname.startsWith("/admin") });

  const page = <Outlet />;

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      {admin ? (
        page
      ) : (
        <IconContext.Provider value={{ weight: "duotone" }}>
          <div className="calm-shell contents">
            <RegisteredStrip />
            {page}
          </div>
        </IconContext.Provider>
      )}
      {!admin && <WelcomeCard />}
      <OfflineBanner />
      <SalesAgentWidget />
      {/* Only mounted when PostHogProvider is (token set), so usePostHog has an initialised client. */}
      {posthogToken ? <PostHogIdentify /> : null}
    </QueryClientProvider>
  );
}
