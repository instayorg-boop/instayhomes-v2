import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  redirect,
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
import { TeamWhatsAppButton } from "@/components/team-whatsapp-button";
import { isLaunchGateActive } from "@/lib/launch";
import { captureArrival, linkCodeFrom } from "@/lib/arrival";
import { recordCampaignVisitFn } from "@/lib/db/campaign-visits";
import { loadTiktokPixel, tiktokPageView, tiktokPixelId } from "@/lib/tiktok-pixel";

function NotFoundComponent() {
  return <NotFoundPage />;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  // Null-safe: no PostHogProvider is mounted when no project token is configured.
  const posthog = usePostHog();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    // The router's error boundary swallows render errors, so report them to PostHog here.
    posthog?.captureException(error, { boundary: "tanstack_root_error_component" });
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
  beforeLoad: ({ location }) => {
    const path = location.pathname;
    const admin = path === "/admin" || path.startsWith("/admin/");
    const openingSoon = path === "/opening-soon";
    const hostname = typeof window === "undefined" ? null : new URL(window.location.href).hostname;
    const gateActive = isLaunchGateActive(import.meta.env.DEV, hostname);
    const adminLogin =
      path === "/login" &&
      new URLSearchParams(location.searchStr).get("from")?.startsWith("/admin") === true;

    if (openingSoon && !gateActive) throw redirect({ to: "/" });
    if (gateActive && !admin && !openingSoon && !adminLogin) {
      // Keep a tracking link's code (?src=) so the visit still counts on the opening-soon page.
      const src = linkCodeFrom(location.searchStr);
      throw redirect({ href: src ? `/opening-soon?src=${src}` : "/opening-soon" });
    }
  },
  head: () => ({
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#ffffff" },
      // iOS Safari otherwise turns digit runs (the 12-digit company number in the footer) and dates
      // into links before React hydrates, so the text no longer matches the server's (React error
      // 418). Real phone and email links are written as <a href="tel:"> and mailto: where we want them.
      { name: "format-detection", content: "telephone=no, date=no, address=no, email=no" },
      { title: "Student accommodation in Zambia: hostels, boarding houses | Instay Homes" },
      { name: "description", content: HERO_DESCRIPTION },
      { name: "author", content: "Instay Homes" },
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
      // Self hosted (src/fonts.css). Preload the body font so text doesn't wait for the CSS.
      {
        rel: "preload",
        href: "/fonts/inter-latin.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "icon", href: "/favicon-48.png?v=3", type: "image/png", sizes: "48x48" },
      { rel: "icon", href: "/favicon.png?v=3", type: "image/png" },
      { rel: "icon", href: "/icon-192.png?v=3", type: "image/png", sizes: "192x192" },
      { rel: "icon", href: "/icon-512.png?v=3", type: "image/png", sizes: "512x512" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=3" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const rawPosthogToken: unknown = import.meta.env["VITE_PUBLIC_POSTHOG_PROJECT_TOKEN"];
const posthogToken =
  typeof rawPosthogToken === "string" && rawPosthogToken.trim()
    ? rawPosthogToken.trim()
    : undefined;
const rawPosthogHost: unknown = import.meta.env["VITE_PUBLIC_POSTHOG_HOST"];
const posthogHost =
  typeof rawPosthogHost === "string" && rawPosthogHost.trim()
    ? rawPosthogHost.trim()
    : "https://us.i.posthog.com";

// Only the browser raises this, and only in development: PostHog stays off without a token.
if (typeof window !== "undefined" && !posthogToken && import.meta.env.DEV) {
  console.error(
    "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
}

// Ties PostHog to the signed-in Supabase user. Auth state is an external store that also
// restores the session on page load, so one effect covers login, signup and refresh.
// The distinct id is the auth user's uuid; email and name go on the person, not on events.
function PostHogIdentity() {
  const posthog = usePostHog();
  const { status, user, profile, isAdmin } = useAuth();
  const identifiedId = useRef<string | null>(null);
  const userId = user?.id;
  const email = user?.email;
  const name = profile?.name;

  useEffect(() => {
    if (status === "signedIn" && userId) {
      posthog.identify(userId, {
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
        is_admin: isAdmin,
      });
      identifiedId.current = userId;
    } else if (status === "signedOut" && identifiedId.current) {
      // Only the move out of an identified session resets; an anonymous load never does.
      posthog.reset();
      identifiedId.current = null;
    }
  }, [posthog, status, userId, email, name, isAdmin]);

  return null;
}

/** Remembers a tracking link (?src=) from the admin Traffic page and counts the visit once. */
function ArrivalCapture() {
  useEffect(() => {
    const slug = captureArrival(window.location.search);
    if (slug) recordCampaignVisitFn({ data: { slug } }).catch(() => {});
  }, []);
  return null;
}

/** Loads the TikTok pixel on public pages and records a page view on every route change. */
function TiktokPixel() {
  const href = useRouterState({ select: (state) => state.location.href });
  const lastHref = useRef<string | null>(null);
  useEffect(() => {
    if (lastHref.current === href) return;
    lastHref.current = href;
    // The base code records the first page view itself; later route changes add one each.
    if (!loadTiktokPixel()) tiktokPageView();
  }, [href]);
  return null;
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {/* No PostHogProvider without a token: an empty apiKey would silently disable analytics. */}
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
              // Adds X-POSTHOG-SESSION-ID and X-POSTHOG-DISTINCT-ID to same-origin requests
              // so server-side events join the browser session. Guarded for SSR.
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
  const path = useRouterState({ select: (state) => state.location.pathname });
  const admin = path === "/admin" || path.startsWith("/admin/");
  const openingSoon = path === "/opening-soon";

  const page = <Outlet />;

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      {admin ? (
        page
      ) : (
        <IconContext.Provider value={{ weight: "duotone" }}>
          <div className="calm-shell contents">
            {!openingSoon && <RegisteredStrip />}
            {page}
          </div>
        </IconContext.Provider>
      )}
      {!admin && !openingSoon && <WelcomeCard />}
      {posthogToken ? <PostHogIdentity /> : null}
      {!admin && <ArrivalCapture />}
      {!admin && tiktokPixelId ? <TiktokPixel /> : null}
      {!openingSoon && <OfflineBanner />}
      {!admin && !openingSoon && <TeamWhatsAppButton />}
    </QueryClientProvider>
  );
}
