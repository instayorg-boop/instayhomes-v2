import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect } from "react";
import { EmailSignIn } from "@/components/email-sign-in";
import { useAuth } from "@/lib/auth";
import { safeReturnPath } from "@/lib/plus";
import { homeById, useCatalog } from "@/lib/homes";

// One page for logging in and signing up (see EmailSignIn). Once signed in, people go straight
// back to the page they came from.
type LoginSearch = {
  from?: string | undefined;
  home?: string | undefined;
  room?: string | undefined;
};
const str = (value: unknown) => (typeof value === "string" ? value : undefined);

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    from: str(search["from"]),
    home: str(search["home"]),
    room: str(search["room"]),
  }),
  head: () => ({
    meta: [
      { title: "Log in or sign up | Instayhomes" },
      { property: "og:title", content: "Log in or sign up | Instayhomes" },
      {
        property: "og:description",
        content: "Log in or sign up to Instayhomes with your email and a password.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "Log in or sign up to Instayhomes with your email and a password.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

const press =
  "outline-none transition-[scale,background-color,border-color,color,opacity] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.98] motion-reduce:active:scale-100";

function LoginPage() {
  const search = Route.useSearch();
  const router = useRouter();
  const returnTo = safeReturnPath(search.from);
  useCatalog();
  const room = homeById(search.home)?.rooms.find((r) => r.id === search.room) ?? null;
  const { status } = useAuth();

  // Signed in (just now, or already): back to where they were, query string included.
  useEffect(() => {
    if (status === "signedIn") router.history.replace(returnTo);
  }, [status, router, returnTo]);

  return (
    <div className="grid min-h-svh bg-background text-foreground lg:grid-cols-2">
      {/* Desktop: room photo with the promise; phones go straight to the form. */}
      <aside className="relative hidden overflow-hidden lg:block">
        <img
          src="https://images.unsplash.com/photo-1761370981349-f66946720dd1?q=80&w=1974&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/5 to-black/75"
          aria-hidden
        />
        <Link
          to="/"
          className="absolute left-8 top-7 rounded-sm font-display text-2xl tracking-wide text-white outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
        >
          INSTAYHOMES
        </Link>
        <div className="absolute inset-x-8 bottom-8 text-white">
          <p className="text-[36px] font-medium  leading-[0.92] tracking-[-0.06em]">
            YOUR NEXT HOME
            <br />
            IS ONE CHAT AWAY
          </p>
          <p className="mt-3 max-w-md text-base text-pretty opacity-90">
            Landlords we've checked, and your money back if a home you contacted is fake, taken or
            not as shown.
          </p>
        </div>
      </aside>

      <main className="flex flex-col">
        <header className="relative flex h-14 items-center justify-center border-b px-4 text-sm font-semibold lg:border-0">
          <Link
            to={returnTo}
            aria-label="Close"
            className={`absolute left-2 flex size-10 items-center justify-center rounded-full hover:bg-muted ${press}`}
          >
            <X className="size-5" />
          </Link>
          <span className="lg:hidden">Log in or sign up</span>
        </header>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 lg:justify-center lg:pt-0">
          <EmailSignIn
            heading={(title, description) => (
              <>
                <h1 className="text-2xl font-semibold tracking-tight text-balance lg:text-3xl">
                  {title}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">{description}</p>
              </>
            )}
            intro={
              room && (
                <div className="mt-5 flex items-center gap-3 rounded-xl bg-muted p-3">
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
                    <p className="truncate font-semibold">
                      {room.shortName} · K{room.price.toLocaleString("en")}/month
                    </p>
                  </div>
                </div>
              )
            }
          />
        </div>
      </main>
    </div>
  );
}
