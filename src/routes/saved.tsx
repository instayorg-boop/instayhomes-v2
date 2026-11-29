import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { HomeCard } from "@/components/home-card";
import { FindRoomButton } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { removeSaved, useSavedIds } from "@/lib/activity";
import { homeById, homeCard } from "@/lib/homes";
import { usePlusUser } from "@/lib/plus";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved homes | Instayhomes" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const ids = useSavedIds();
  const user = usePlusUser();
  const homes = ids.flatMap((id) => {
    const home = homeById(id);
    return home ? [home] : [];
  });
  const listed = homes.filter((h) => h.status === "listed").length;

  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto min-h-[60svh] max-w-7xl px-4 pb-20 pt-8 sm:px-12 md:pt-12">
        <h1 className="text-[34px] font-extrabold uppercase leading-[0.95] tracking-[-0.06em] md:text-6xl">Saved homes</h1>

        {homes.length === 0 ? (
          <div className="mt-10 flex flex-col items-center rounded-3xl bg-muted px-6 py-14 text-center md:py-20">
            <span className="flex size-16 items-center justify-center rounded-full bg-background">
              <Heart className="size-7 text-primary" />
            </span>
            <h2 className="mt-5 text-xl font-extrabold tracking-[-0.035em] md:text-2xl">No saved homes yet</h2>
            <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">
              Tap the heart on any home to keep it here, so you can compare and come back to it later.
            </p>
            <div className="mt-6">
              <FindRoomButton label="Find homes" />
            </div>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              {listed} {listed === 1 ? "home" : "homes"}
              {homes.length > listed && ` · ${homes.length - listed} no longer listed`}
              {!user && (
                <>
                  {" · "}
                  <Link to="/login" search={{ from: "/saved" }} className="font-semibold text-foreground underline underline-offset-4">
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
                      <div className="mt-3 flex gap-2">
                        <Link to="/listing" search={{ home: home.id }} className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-muted">
                          See similar homes
                        </Link>
                        <button type="button" onClick={() => removeSaved(home.id)} className="rounded-full px-4 py-2 text-sm font-semibold underline underline-offset-4">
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
