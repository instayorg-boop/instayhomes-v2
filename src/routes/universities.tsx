import { canonical, jsonLd, abs } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, GraduationCap, ShieldCheck } from "@/components/icons";
import { button } from "@/components/calm-ui";
import { teamChatLink } from "@/components/contact-landlord";
import { PagePanel, PageHero } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { UniversityMark } from "@/components/university-mark";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { dbConfigured } from "@/lib/db/client";
import { fetchUniversityDb } from "@/lib/db/universities";
import { universityPagePath } from "@/lib/university-pages";
import {
  listingCount,
  sortUniversitiesByListings,
  toPublicUniversities,
  useUniversitiesStatus,
  type University,
} from "@/lib/universities";

const TITLE = "Universities we cover | Instay Homes";
const DESCRIPTION =
  "Every university in Zambia where Instay Homes lists student accommodation, with the number of homes near each campus.";

export const Route = createFileRoute("/universities")({
  // Read on the server so the first HTML links to every university page, for crawlers that run
  // no JavaScript. In the browser the shared query takes over (as on the home page).
  loader: async (): Promise<{ universities: University[] | null }> => {
    if (!dbConfigured || typeof window !== "undefined") return { universities: null };
    const db = await fetchUniversityDb().catch((error: unknown) => {
      console.warn("Could not load universities for the universities page.", error);
      return null;
    });
    return { universities: db ? toPublicUniversities(db) : null };
  },
  head: ({ loaderData }) => {
    const list = loaderData?.universities ?? [];
    return {
      links: [canonical("/universities")],
      scripts:
        list.length > 0
          ? [
              jsonLd({
                "@type": "ItemList",
                name: "Universities we cover",
                itemListElement: sortUniversitiesByListings(list).map((uni, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: `Student accommodation near ${uni.name}`,
                  url: abs(universityPagePath(uni.id)),
                })),
              }),
            ]
          : [],
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESCRIPTION },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: UniversitiesPage,
});

function UniversitiesPage() {
  const loaded = Route.useLoaderData();
  const live = useUniversitiesStatus();
  // Until the browser's own read answers, use what the server read, so both renders match.
  const universities = sortUniversitiesByListings(
    live.ready ? live.universities : (loaded.universities ?? []),
  );
  const ready = live.ready || loaded.universities !== null;
  const cities = [...new Set(universities.map((uni) => uni.city).filter(Boolean))];
  const chat = teamChatLink("Hi Instay Homes, can you add my university?");

  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main>
          <PageHero
            title="Universities we cover"
            sub={
              universities.length > 0
                ? `Student accommodation near ${universities.length} ${universities.length === 1 ? "university" : "universities"}${cities.length > 0 ? ` in ${cities.join(", ")}` : ""}. Pick yours to see the homes close to campus.`
                : "Student accommodation near universities in Zambia. Pick yours to see the homes close to campus."
            }
          >
            <Link to="/search" className={button.primary}>
              Browse all rooms <ArrowRight className="size-4" />
            </Link>
          </PageHero>

          <section aria-labelledby="list-heading" className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
            <h2 id="list-heading" className="sr-only">
              Universities
            </h2>
            {universities.length > 0 ? (
              <>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {universities.map((uni, index) => (
                    <li key={uni.id} className="min-w-0">
                      <Link
                        to="/search"
                        search={{ university: uni.id }}
                        className="group block min-w-0 rounded-2xl"
                      >
                        <UniversityMark university={uni} size="tile" index={index} />
                        <p
                          className="mt-2 line-clamp-2 text-pretty font-medium wrap-anywhere group-hover:text-primary"
                          title={uni.name}
                        >
                          {uni.name}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                          <span className="min-w-0 truncate">{uni.short}</span>
                          {uni.city && (
                            <>
                              <span className="size-1 rounded-full bg-current" aria-hidden />
                              <span className="min-w-0 truncate">{uni.city}</span>
                            </>
                          )}
                        </p>
                        {uni.listings !== undefined && (
                          <p
                            className={`text-xs tabular-nums ${uni.listings > 0 ? "font-medium text-foreground" : "text-muted-foreground"}`}
                          >
                            {listingCount(uni.listings)}
                          </p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : ready ? (
              <div className="flex flex-col items-center rounded-2xl border bg-card px-6 py-10 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
                  <GraduationCap className="size-6" aria-hidden />
                </span>
                <p className="mt-3 max-w-sm text-muted-foreground">
                  We haven't added any universities yet. You can still browse every home on Instay
                  Homes.
                </p>
                <Link to="/search" className={`${button.outline} mt-4`}>
                  Browse all rooms
                </Link>
              </div>
            ) : (
              <div className="h-48" aria-hidden />
            )}
          </section>

          <section className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border bg-card p-4">
                <h2 className="type-title">Don't see your university?</h2>
                <p className="mt-1 text-muted-foreground">
                  We add universities as landlords near them join. Tell us where you study, so we
                  know where students need rooms.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {chat ? (
                    <a
                      href={chat}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center gap-2 rounded-full bg-[#128C4A] px-3.5 text-sm font-medium text-white transition-[scale,background-color] duration-150 ease-out hover:bg-[#0F7A40] active:scale-[0.97] motion-reduce:active:scale-100"
                    >
                      <WhatsAppIcon /> Tell us on WhatsApp
                    </a>
                  ) : (
                    <Link to="/contact" className={button.outline}>
                      Contact us
                    </Link>
                  )}
                </div>
              </div>
              <div className="rounded-2xl border bg-card p-4">
                <h2 className="type-title flex items-center gap-2">
                  <ShieldCheck className="size-5 text-success" /> Checked landlords
                </h2>
                <p className="mt-1 text-muted-foreground">
                  We check landlords' NRC and proof that they own or manage the home, and landlords
                  who pass get a blue tick. Browsing is free, and the Money-back Promise covers fake
                  or taken rooms.
                </p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <Link
                    to="/why-we-charge"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    Why you pay before you visit
                  </Link>
                  <Link
                    to="/money-back"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    Money-back Promise
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </main>
      </PagePanel>
      <SiteFooter universities={loaded.universities} />
    </div>
  );
}
