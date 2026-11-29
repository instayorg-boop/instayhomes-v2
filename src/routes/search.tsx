import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BellRing, Check, Search } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { LoadError } from "@/components/load-error";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HomeCard, HomeCardSkeleton } from "@/components/home-card";
import { rememberSearch } from "@/lib/recent";
import { universities, universityById, type University } from "@/lib/universities";
import { homeCard, homesNear, searchHomes, type HomeCard as Card, type HomeType } from "@/lib/homes";
import { addNotifyRequest, useNotifyRequests } from "@/lib/activity";
import { searchStory } from "@/lib/guides";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { NoResultsIllustration } from "@/components/no-results-illustration";
import { DataToggle, pickDataset, useDataMode } from "./-search-worst-case";

type SearchParams = { university?: string | undefined; q?: string | undefined };
const str = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    university: str(search["university"]),
    q: str(search["q"]),
  }),
  head: ({ match }) => {
    const uni = universityById(match.search.university);
    const place = uni ? `near ${uni.name}` : "in Zambia";
    return {
      meta: [
        { title: `Student accommodation ${place} | Instayhomes` },
        {
          name: "description",
          content: `Hostels, boarding houses and student apartments ${place} from verified landlords. Browse for free, then chat with landlords on WhatsApp.`,
        },
        { property: "og:title", content: `Student accommodation ${place} | Instayhomes` },
        { property: "og:description", content: `Rooms ${place} from verified landlords, covered by our Money-back Promise.` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: SearchPage,
});

const filters = ["All", "Hostel", "Boarding house", "Apartment"] as const satisfies readonly ("All" | HomeType)[];
const filterLabel: Record<Filter, string> = { All: "All homes", Hostel: "Hostels", "Boarding house": "Boarding houses", Apartment: "Apartments" };

type Filter = (typeof filters)[number];
type Sort = "recommended" | "price-asc" | "price-desc";
const press = "transition-[scale,background-color,color,border-color] duration-150 ease-out active:scale-[0.97]";

function SearchPage() {
  const params = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const [activeFilter, setActiveFilter] = useState<Filter>("All");
  const [sort, setSort] = useState<Sort>("recommended");
  const [query, setQuery] = useState(params.q ?? "");
  const dataMode = useDataMode();
  const university = universityById(params.university);
  // A ?university= link we don't recognise (old link, typo).
  const unknownUniversity = Boolean(params.university) && !university;

  useEffect(() => setQuery(params.q ?? ""), [params.q]);

  // Arriving here for a university (from the home page search or its tiles) is a search worth
  // offering again as "Continue your search".
  useEffect(() => {
    if (university) rememberSearch({ label: university.name, universityId: university.id });
  }, [university]);

  const found: Card[] = useMemo(() => {
    const homes = university ? homesNear(university.id) : searchHomes(params.q ?? "");
    return homes.map(homeCard);
  }, [university, params.q]);
  const dataset = pickDataset(dataMode, found);

  const visible = useMemo(() => {
    const matches = dataset.filter((card) => activeFilter === "All" || card.type === activeFilter);
    if (sort === "price-asc") return [...matches].sort((x, y) => x.price - y.price);
    if (sort === "price-desc") return [...matches].sort((x, y) => y.price - x.price);
    return matches;
  }, [activeFilter, dataset, sort]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = query.trim();
    // Typing a university's name or short name searches near it.
    const uni = universities.find((u) => [u.name, u.short].some((name) => name.toLowerCase() === typed.toLowerCase()));
    void navigate({ search: uni ? { university: uni.id } : { q: typed || undefined } });
  };

  const heading = university
    ? `Homes near ${university.name}`
    : params.q
      ? `Homes matching "${params.q}"`
      : "Student accommodation in Zambia";

  const loading = dataMode === "loading";
  const failed = dataMode === "error";

  let body;
  if (loading) {
    body = (
      <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading homes">
        {Array.from({ length: 6 }, (_, i) => <HomeCardSkeleton key={i} />)}
      </div>
    );
  } else if (failed) {
    body = <LoadError />;
  } else if (unknownUniversity) {
    body = <UnknownUniversity />;
  } else if (dataset.length === 0 && university) {
    body = <NoHomesYet university={university} />;
  } else if (dataset.length === 0) {
    body = (
      <EmptyState
        title={params.q ? `No homes match "${params.q}"` : "No homes to show yet"}
        text="Try a university, an area like Kalundu, or a city like Kitwe."
        action={
          <Link to="/search" className={`mt-5 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted ${press}`}>
            See all homes
          </Link>
        }
      />
    );
  } else if (visible.length === 0) {
    body = (
      <EmptyState
        title={`No ${filterLabel[activeFilter].toLowerCase()} here yet`}
        text="Try another home type."
        action={
          <button type="button" onClick={() => setActiveFilter("All")} className={`mt-5 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted ${press}`}>
            Show all homes
          </button>
        }
      />
    );
  } else {
    body = (
      <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((card) => <HomeCard key={card.id} card={card} />)}
      </div>
    );
  }

  const showCount = !loading && !failed && !unknownUniversity && dataset.length > 0;

  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />

      <section className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-12">
          <form onSubmit={submitSearch} className="flex items-center gap-2 rounded-full border bg-background p-1.5 pl-4 shadow-sm">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <label className="min-w-0 flex-1">
              <span className="sr-only">University, area or city</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={university ? university.name : "University, area or city"}
                enterKeyHint="search"
                className="h-9 w-full bg-transparent text-base outline-none md:text-sm"
              />
            </label>
            <button type="submit" className={`h-9 shrink-0 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 ${press}`}>
              Search
            </button>
          </form>

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                aria-pressed={activeFilter === filter}
                className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-medium ${press} ${
                  activeFilter === filter ? "border-foreground bg-foreground text-background" : "bg-background hover:bg-muted"
                }`}
              >
                {filterLabel[filter]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-12 sm:py-8">
        <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.045em]">{unknownUniversity ? "Find homes near your university" : heading}</h1>
        {showCount && (
          <div className="mt-1 flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              {visible.length} {visible.length === 1 ? "home" : "homes"} ·{" "}
              <TenantProtectionLink className="underline decoration-dotted underline-offset-4 hover:text-foreground">
                Covered by our Money-back Promise
              </TenantProtectionLink>
            </p>
            {visible.length > 1 && (
              <label className="flex items-center gap-1 text-sm">
                <span className="sr-only">Sort homes</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as Sort)}
                  className="cursor-pointer rounded-md bg-transparent py-1 text-base font-medium outline-none hover:text-primary md:text-sm"
                >
                  <option value="recommended">{university ? "Nearest" : "Recommended"}</option>
                  <option value="price-asc">Lowest price</option>
                  <option value="price-desc">Highest price</option>
                </select>
              </label>
            )}
          </div>
        )}
        {loading && <div className="mt-2 h-4 w-48 animate-pulse rounded bg-muted" aria-hidden />}

        {body}

        <SearchStorySection university={university} />
      </main>

      <SiteFooter />
      <DataToggle mode={dataMode} />
    </div>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="mt-8 flex flex-col items-center px-6 py-10 text-center">
      <NoResultsIllustration className="w-56 sm:w-64" />
      <h2 className="mt-6 text-lg font-extrabold tracking-[-0.03em]">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

function UnknownUniversity() {
  return (
    <div className="mt-6">
      <p className="max-w-lg text-[15px] text-muted-foreground">
        We couldn't find that university. It may be spelt differently, or we don't list homes near it yet. Pick yours:
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {universities.map((uni) => (
          <Link key={uni.id} to="/search" search={{ university: uni.id }} className={`rounded-full border px-4 py-2 text-sm font-medium hover:border-foreground ${press}`}>
            {uni.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

/** A university with no homes yet: say so, and offer to tell them when there are. */
function NoHomesYet({ university }: { university: University }) {
  const requests = useNotifyRequests();
  const done = requests[university.id];
  const [contact, setContact] = useState("");
  const nearby = universities.filter((u) => u.city === university.city && u.id !== university.id && homesNear(u.id).length > 0);

  return (
    <div className="mt-8 flex flex-col items-center px-2 py-6 text-center">
      <NoResultsIllustration className="w-48 sm:w-56" />
      <h2 className="mt-6 text-xl font-extrabold tracking-[-0.035em]">No homes near {university.short} yet</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        We're checking landlords near {university.name} now. Leave your WhatsApp number or email and we'll message you when the first home is listed.
      </p>
      {done ? (
        <p className="mt-6 flex items-center gap-2 rounded-full bg-emerald-600/10 px-4 py-2.5 text-sm font-semibold text-emerald-700" aria-live="polite">
          <Check className="size-4" /> We'll message {done}
        </p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (contact.trim()) addNotifyRequest(university.id, contact.trim());
          }}
          className="mt-6 flex w-full max-w-md flex-col gap-2 sm:flex-row"
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">WhatsApp number or email</span>
            <input
              required
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              placeholder="WhatsApp number or email"
              className="h-12 w-full rounded-full border-2 bg-background px-5 text-base outline-none focus:border-foreground"
            />
          </label>
          <button type="submit" className={`inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90 ${press}`}>
            <BellRing className="size-4" /> Tell me
          </button>
        </form>
      )}
      {nearby.length > 0 && (
        <div className="mt-8">
          <p className="text-sm font-semibold">Homes elsewhere in {university.city}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {nearby.map((uni) => (
              <Link key={uni.id} to="/search" search={{ university: uni.id }} className={`rounded-full border px-4 py-2 text-sm font-medium hover:border-foreground ${press}`}>
                Near {uni.short}
              </Link>
            ))}
          </div>
        </div>
      )}
      <Link to="/search" className="mt-6 text-sm font-semibold underline underline-offset-4">See all homes in Zambia</Link>
    </div>
  );
}

/** The text and links under the results, written for the university being searched. */
function SearchStorySection({ university }: { university: University | null }) {
  const story = searchStory(university);
  const linkClass = "block text-sm text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground";
  return (
    <section className="mt-14 border-t pt-10">
      <h2 className="text-xl font-bold">{story.heading}</h2>
      <div className="mt-4 max-w-3xl space-y-4 text-sm leading-6 text-muted-foreground">
        {story.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {story.columns.map((column) => (
          <div key={column.heading}>
            <h3 className="text-sm font-semibold">{column.heading}</h3>
            <div className="mt-3 space-y-2.5">
              {column.links.map((link) =>
                link.kind === "guide" ? (
                  <Link key={link.slug} to="/blog/$slug" params={{ slug: link.slug }} className={linkClass}>
                    {link.label}
                  </Link>
                ) : (
                  <Link key={link.universityId} to="/search" search={{ university: link.universityId }} className={linkClass}>
                    Homes near {link.label}
                  </Link>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
