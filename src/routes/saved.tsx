import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "@/components/icons";
import { HomeCard, HomeCardSkeleton } from "@/components/home-card";
import { LoadError } from "@/components/load-error";
import { button, link as inlineLink } from "@/components/calm-ui";
import { FindRoomButton, PageHero, PagePanel } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { removeSaved, useSavedIds } from "@/lib/activity";
import { homeById, homeCard, useCatalog } from "@/lib/homes";
import { usePlusUser } from "@/lib/plus";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved homes | Instay Homes" },
      {
        name: "description",
        content:
          "Keep your favourite student homes together and compare room prices and availability before arranging a viewing.",
      },
      { property: "og:title", content: "Saved homes | Instay Homes" },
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

const grid = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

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

  const unlisted = homes.length - listed + gone.length;

  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <PageHero
          title="Saved homes"
          sub={
            homes.length > 0 ? (
              <span className="tabular-nums">
                {listed} {listed === 1 ? "home" : "homes"}
                {unlisted > 0 && ` · ${unlisted} no longer listed`}
                {!user && (
                  <>
                    {" · "}
                    <Link to="/login" search={{ from: "/saved" }} className={inlineLink}>
                      Log in
                    </Link>{" "}
                    to keep them on every phone
                  </>
                )}
              </span>
            ) : undefined
          }
        />
        <main className="mx-auto min-h-[50svh] max-w-6xl px-4 py-5 sm:px-6">
          {catalog.loading && ids.length > 0 ? (
            // Skeletons wait 120ms so a fast load doesn't flash them.
            <div
              className={`${grid} animate-in fade-in-0 fill-mode-backwards delay-[120ms]`}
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
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
                <Heart className="size-6" aria-hidden />
              </span>
              <h2 className="type-title mt-3">
                {gone.length > 0 ? "Your saved homes are no longer listed" : "No saved homes yet"}
              </h2>
              <p className="mt-1 max-w-sm text-muted-foreground">
                {gone.length > 0
                  ? "The landlords have taken them down. Have a look at what's available now."
                  : "Tap the heart on any home to keep it here and compare your favourites."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <FindRoomButton label="Browse homes" />
                {gone.length > 0 && (
                  <button type="button" onClick={removeGone} className={button.ghost}>
                    Clear my list
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className={grid}>
              {homes.map((home) => (
                <HomeCard
                  key={home.id}
                  card={homeCard(home)}
                  footer={
                    home.status === "removed" ? (
                      <div className="flex flex-wrap gap-2 px-4 pb-3">
                        <Link to="/listing" search={{ home: home.id }} className={button.outline}>
                          See similar homes
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeSaved(home.id)}
                          className={button.ghost}
                        >
                          Remove
                        </button>
                      </div>
                    ) : null
                  }
                />
              ))}
            </div>
          )}
        </main>
      </PagePanel>
      <SiteFooter />
    </div>
  );
}
