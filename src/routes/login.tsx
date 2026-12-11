import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { X } from "@/components/icons";
import { useEffect } from "react";
import { Brand } from "@/components/brand";
import { button } from "@/components/calm-ui";
import { EmailSignIn } from "@/components/email-sign-in";
import { signOut, useAuth } from "@/lib/auth";
import { safeReturnPath } from "@/lib/plus";
import { homeById, useCatalog } from "@/lib/homes";

// One page for logging in and signing up (see EmailSignIn). Once signed in, people go straight
// back to the page they came from.
const loginHeroImage =
  "https://images.unsplash.com/photo-1761370981349-f66946720dd1?q=80&w=1974&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D";

type LoginSearch = {
  from?: string | undefined;
  home?: string | undefined;
  mode?: "signup" | "login";
  room?: string | undefined;
};
const str = (value: unknown) => (typeof value === "string" ? value : undefined);

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    from: str(search["from"]),
    home: str(search["home"]),
    mode: search["mode"] === "login" ? "login" : "signup",
    room: str(search["room"]),
  }),
  head: () => ({
    meta: [
      { title: "Log in or sign up | Instay Homes" },
      { property: "og:title", content: "Log in or sign up | Instay Homes" },
      {
        property: "og:description",
        content: "Log in or sign up to Instay Homes with your email and a password.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "Log in or sign up to Instay Homes with your email and a password.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const search = Route.useSearch();
  const router = useRouter();
  const returnTo = safeReturnPath(search.from);
  useCatalog();
  const room = homeById(search.home)?.rooms.find((r) => r.id === search.room) ?? null;
  const { status, isAdmin, user } = useAuth();
  // Signed in but not on the team, on the way to /admin (for example after signing up with a
  // different email than the invite went to). Sending them on would bounce between /admin and
  // /login forever, so they stay here and see why.
  const notOnTeam = status === "signedIn" && !isAdmin && isAdminPath(returnTo);

  // Signed in (just now, or already): back to where they were, query string included.
  // Admins land on the dashboard instead (status is only "signedIn" once roles have loaded).
  useEffect(() => {
    if (status !== "signedIn" || notOnTeam) return;
    router.history.replace(isAdmin && !isAdminPath(returnTo) ? "/admin" : returnTo);
  }, [status, isAdmin, notOnTeam, router, returnTo]);

  return (
    <div className="grid min-h-[calc(100svh-2rem)] bg-page text-foreground lg:grid-cols-2 lg:gap-2 lg:p-2">
      {/* Desktop: room photo with the promise; phones go straight to the form. */}
      <aside className="relative hidden overflow-hidden rounded-2xl lg:block">
        <img src={loginHeroImage} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-black/45" aria-hidden />
        <Link to="/" className="absolute left-6 top-6 rounded-lg text-white">
          <Brand />
        </Link>
        <div className="absolute inset-x-6 bottom-6 text-white">
          <p className="type-stat">
            Your next home
            <br />
            is one chat away
          </p>
          <p className="mt-2 max-w-md text-pretty opacity-90">
            Landlords we've checked, and a Money-back Promise for homes that are fake, taken or
            materially different from their listing.
          </p>
        </div>
      </aside>

      <main className="flex flex-col bg-background lg:rounded-2xl lg:border">
        <header className="type-subtitle relative flex min-h-14 items-center justify-center border-b px-4 lg:border-0">
          <Link
            to={returnTo}
            aria-label="Close"
            className={`${button.ghost} absolute left-2 w-9 px-0!`}
          >
            <X className="size-4" />
          </Link>
          <span className="lg:hidden">Log in or sign up</span>
        </header>

        <div className="mx-auto flex w-full max-w-sm flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 lg:flex-1 lg:justify-center lg:pt-0">
          {notOnTeam ? (
            <NotOnTeam email={user?.email ?? null} />
          ) : (
            <EmailSignIn
              initialMode={search.mode ?? "signup"}
              heading={(title, description) => (
                <>
                  <h1 className="type-page">{title}</h1>
                  <p className="mt-1 text-muted-foreground">{description}</p>
                </>
              )}
              intro={
                room && (
                  <div className="mt-4 flex items-center gap-3 rounded-xl border bg-card p-3">
                    {room.images[0] && (
                      <img
                        src={room.images[0].src}
                        alt=""
                        className="size-11 shrink-0 rounded-lg object-cover"
                      />
                    )}
                    <div className="min-w-0 text-sm">
                      <p className="text-xs text-muted-foreground">
                        Log in to message the landlord of
                      </p>
                      <p className="truncate font-medium tabular-nums">
                        {room.shortName} · K{room.price.toLocaleString("en")}/month
                      </p>
                    </div>
                  </div>
                )
              }
            />
          )}
        </div>
        <div className="relative min-h-64 flex-1 overflow-hidden lg:hidden">
          <img
            src={loginHeroImage}
            alt=""
            className="absolute inset-0 size-full object-cover object-center"
          />
          <div
            className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-background to-transparent"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/60 to-transparent"
            aria-hidden="true"
          />
          <Link
            to="/"
            className="absolute left-4 top-4 origin-top-left scale-75 rounded-lg text-white drop-shadow-sm"
          >
            <Brand />
          </Link>
          <div className="absolute inset-x-4 bottom-4 text-white">
            <p className="type-stat text-[22px]! leading-7!">
              Your next home
              <br />
              is one chat away
            </p>
            <p className="mt-1 max-w-md text-pretty text-xs opacity-90">
              Landlords we've checked, and a Money-back Promise for homes that are fake, taken or
              materially different from their listing.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

const isAdminPath = (path: string) => path === "/admin" || path.startsWith("/admin/");

function NotOnTeam({ email }: { email: string | null }) {
  return (
    <div role="alert">
      <h1 className="type-page">This account isn't on the team</h1>
      <p className="mt-1 text-muted-foreground">
        You're signed in as {email ?? "this account"}. Team access goes to the email address your
        invite was sent to. Log out and use that email, or ask the person who invited you to invite
        this one instead.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => void signOut()} className={button.primary}>
          Log out
        </button>
        <Link to="/" className={button.outline}>
          Go to the homepage
        </Link>
      </div>
    </div>
  );
}
