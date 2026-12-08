import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { HomeCard, HomeCardSkeleton } from "@/components/home-card";
import { LoadError } from "@/components/load-error";
import { FindRoomButton } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { removeSaved, useSavedIds } from "@/lib/activity";
import { homeById, homeCard, useCatalog } from "@/lib/homes";
import { usePlusUser } from "@/lib/plus";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved homes | Instayhomes" },
      {
        name: "description",
        content:
          "Keep your favourite student homes together and compare room prices and availability before arranging a viewing.",
      },
      { property: "og:title", content: "Saved homes | Instayhomes" },
      {
        property: "og:description",
        content: "Your shortlist of student homes, with room prices and availability in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SavedPage,
});

const press =
  "transition-[scale,background-color,text-decoration-color] duration-150 ease-out active:scale-[0.97]";
const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function SavedPage() {
  const ids = useSavedIds();
  const user = usePlusUser();
  const catalog = useCatalog();
  const homes = ids.flatMap((id) => {
    const home = homeById(id);
    return home ? [home] : [];
  });
  const listed = homes.filter((h) => h.status === "listed").length;
  // Saved earlier but gone from the catalog: the home has since been taken down.
  const gone = ids.filter((id) => !homeById(id));
  const removeGone = () => gone.forEach(removeSaved);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto min-h-[60svh] max-w-7xl px-4 pb-10 pt-8 sm:px-12 md:pt-12">
        <h1 className="text-balance text-[34px] font-medium uppercase leading-[0.95] tracking-[-0.06em] md:text-6xl">
          Saved homes
        </h1>

        {catalog.loading && ids.length > 0 ? (
          <div
            className="mt-8 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
            aria-label="Loading saved homes"
          >
            {ids.slice(0, 6).map((id) => (
              <HomeCardSkeleton key={id} />
            ))}
          </div>
        ) : catalog.failed && ids.length > 0 ? (
          <LoadError what="your saved homes" />
        ) : homes.length === 0 ? (
          <div className="mt-10 flex flex-col items-center border-y px-6 py-14 text-center md:py-20">
            <span className="flex size-16 items-center justify-center rounded-full bg-background shadow-sm animate-in fade-in zoom-in-90 duration-250 ease-out">
              <Heart className="size-7 fill-primary/15 text-primary" aria-hidden />
            </span>
            <h2 className="mt-5 text-balance text-xl font-medium tracking-[-0.035em] md:text-2xl">
              {gone.length > 0 ? "Your saved homes are no longer listed" : "No saved homes yet"}
            </h2>
            <p className="mt-1.5 max-w-sm text-pretty text-[15px] leading-6 text-muted-foreground">
              {gone.length > 0
                ? "The landlords have taken them down. Have a look at what's available now."
                : "Tap the heart on any home to keep it here and compare your favourites."}
            </p>
            <div className="mt-6 flex flex-col items-center gap-2">
              <FindRoomButton label="Browse homes" />
              {gone.length > 0 && (
                <button
                  type="button"
                  onClick={removeGone}
                  className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground ${press} ${focusRing}`}
                >
                  Clear my list
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <p className="mt-3 text-pretty text-sm leading-6 text-muted-foreground tabular-nums">
              {listed} {listed === 1 ? "home" : "homes"}
              {homes.length - listed + gone.length > 0 &&
                ` · ${homes.length - listed + gone.length} no longer listed`}
              {!user && (
                <>
                  {" · "}
                  <Link
                    to="/login"
                    search={{ from: "/saved" }}
                    className="rounded-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 transition-[text-decoration-color] duration-150 ease-out hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Log in
                  </Link>{" "}
                  to keep them on every phone
                </>
              )}
            </p>
            <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {homes.map((home) => (
                <HomeCard
                  key={home.id}
                  card={homeCard(home)}
                  footer={
                    home.status === "removed" ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          to="/listing"
                          search={{ home: home.id }}
                          className={`inline-flex h-10 items-center rounded-full border px-4 text-sm font-semibold hover:bg-muted ${press} ${focusRing}`}
                        >
                          See similar homes
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeSaved(home.id)}
                          className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold underline decoration-foreground/30 underline-offset-4 hover:bg-muted hover:decoration-foreground ${press} ${focusRing}`}
                        >
                          Remove
                        </button>
                      </div>
                    ) : null
                  }
                />
              ))}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
