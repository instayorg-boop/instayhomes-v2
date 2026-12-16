import { breadcrumbLd, canonical, faqLd, shareImage } from "@/lib/seo";
import { universityPagePath } from "@/lib/university-pages";
import { usePostHog } from "@posthog/react";
import {
  createFileRoute,
  Link,
  useCanGoBack,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  BackIcon,
  CaretDown,
  CaretRight,
  Check,
  ErrorIcon,
  HomeIcon,
  MapPin,
  NotifyIcon,
  PromiseIcon,
  SaveIcon,
  SearchIcon,
  ShareIcon,
} from "@/components/icons";
import { button, filterChip, input, link as inlineLink } from "@/components/calm-ui";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { AccountMenu } from "@/components/account-menu";
import { Brand } from "@/components/brand";
import { SiteFooter } from "@/components/site-footer";
import { HomeCard, HomeCardSkeleton } from "@/components/home-card";
import { FeaturedHomeCard } from "@/components/featured-home-card";
import { RentCurrencyControl } from "@/components/rent-currency";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { rememberSearch } from "@/lib/recent";
import {
  cityAndCount,
  useUniversities,
  useUniversitiesStatus,
  matchUniversities,
  toPublicUniversities,
  universityById,
  type University,
} from "@/lib/universities";
import { UniversityMark } from "@/components/university-mark";
import { UniversityPicker } from "@/components/university-picker";
import { useIsMobile } from "@/hooks/use-mobile";
import { useOfflineBannerState } from "@/components/offline-status";
import {
  campusesNear,
  featuredFirst,
  homeCard,
  homesNear,
  isCatalogReady,
  nearestFirst,
  searchHomes,
  useCatalog,
  type Home,
  type HomeCard as Card,
} from "@/lib/homes";
import { dbConfigured } from "@/lib/db/client";
import { fetchLiveHomes } from "@/lib/db/homes";
import { fetchUniversityDb, universityDbQuery } from "@/lib/db/universities";
import { fetchPublishedPosts } from "@/lib/db/blog";
import { publicGuides } from "@/lib/guides-content";
import { universityGuide, liveSentence, type UniversityGuide } from "@/lib/university-guides";
import { FilterBar, FilterSidebar } from "@/components/search-filters";
import {
  applyFilters,
  readFilters,
  writeFilters,
  type FilterParams,
  type Filters,
} from "@/lib/search-filters";
import { addNotifyRequest, useNotifyRequests, useSavedIds } from "@/lib/activity";
import { searchStory } from "@/lib/guides";
import { TenantProtectionLink } from "@/components/tenant-protection";

type SearchParams = {
  university?: string | undefined;
  q?: string | undefined;
  campus?: string | undefined;
} & FilterParams;
const str = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);

/** Articles linked from a university page: a few, safety and moving-in first. */
type PostLink = { slug: string; title: string };
type SearchLoaderData = {
  /** The public universities, or null when the database is not configured or could not be read. */
  universities: University[] | null;
  /** Live homes near the university in the address, read on the server. Null when not read. */
  homes: Home[] | null;
  posts: PostLink[];
};

const POST_ORDER = ["Renting safely", "Moving to uni", "Money", "Housemates", "Using Instayhomes"];

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    university: str(search["university"]),
    q: str(search["q"]),
    campus: str(search["campus"]),
    ...writeFilters(readFilters(search)),
  }),
  // A university page is read on the server (anon reads, public data only) so its first HTML has
  // its own title, canonical, homes and guide, for search engines and AI crawlers that run no
  // JavaScript. Filters stay in the browser, so only the university re-runs this.
  loaderDeps: ({ search }) => ({ university: search.university }),
  loader: async ({ deps, context }): Promise<SearchLoaderData> => {
    if (!dbConfigured) return { universities: null, homes: null, posts: [] };
    const browser = typeof window !== "undefined";
    const [db, homes, posts] = await Promise.all([
      // In the browser the shared query cache answers; on the server each request reads afresh.
      (browser
        ? context.queryClient.ensureQueryData(universityDbQuery)
        : fetchUniversityDb()
      ).catch((error: unknown) => {
        console.warn("Could not load universities for this page.", error);
        return null;
      }),
      // In the browser the catalog has every home once it has loaded, so only ask before then.
      deps.university && !(browser && isCatalogReady())
        ? fetchLiveHomes({ universityId: deps.university }).catch((error: unknown) => {
            console.warn("Could not load the homes near this university.", error);
            return null;
          })
        : Promise.resolve(null),
      deps.university ? fetchPublishedPosts() : Promise.resolve(null),
    ]);
    return {
      universities: db ? toPublicUniversities(db) : null,
      homes,
      posts: publicGuides(posts)
        .sort((a, b) => POST_ORDER.indexOf(a.category) - POST_ORDER.indexOf(b.category))
        .slice(0, 3)
        .map((g) => ({ slug: g.slug, title: g.title })),
    };
  },
  head: ({ match, loaderData }) => {
    const list = loaderData?.universities ?? undefined;
    const uni = universityById(match.search.university, list);
    // A university the database doesn't have: keep it out of search results.
    const unknown = Boolean(match.search.university) && Boolean(list) && !uni;
    const place = uni ? `near ${uni.name}` : "in Zambia";
    const path = uni ? universityPagePath(uni.id) : "/search";
    const guide = uni
      ? universityGuide(uni, nearestFirst(loaderData?.homes ?? homesNear(uni.id), uni.id))
      : null;
    return {
      links: [canonical(path)],
      scripts: guide
        ? [
            faqLd(guide.faqs),
            breadcrumbLd([
              ["Home", "/"],
              ["Search", "/search"],
              [`Student accommodation near ${uni!.short}`, path],
            ]),
          ]
        : [],
      meta: [
        { title: `Student accommodation ${place} | Instay Homes` },
        ...(unknown ? [{ name: "robots", content: "noindex" }] : []),
        {
          name: "description",
          content: uni
            ? `Hostels, boarding houses and student apartments near ${uni.name} (${uni.short}) in ${uni.city}, Zambia. Compare prices and distances, browse free, then chat with landlords on WhatsApp.`
            : `Hostels, boarding houses and student apartments ${place}. Browse for free, then chat with landlords on WhatsApp.`,
        },
        ...(uni?.logo.startsWith("https://")
          ? [
              { property: "og:image", content: shareImage(uni.logo, 640) },
              { name: "twitter:image", content: shareImage(uni.logo, 640) },
              { property: "og:image:alt", content: `${uni.name} logo` },
            ]
          : []),
        { property: "og:title", content: `Student accommodation ${place} | Instay Homes` },
        {
          property: "og:description",
          content: `Rooms ${place}, covered by our Money-back Promise.`,
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: SearchPage,
});

type Sort = "recommended" | "price-asc" | "price-desc";
const grid = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3 min-[1440px]:grid-cols-4";

function SearchPage() {
  const params = Route.useSearch();
  const offlineBanner = useOfflineBannerState();
  const navigate = useNavigate({ from: "/search" });
  const filters = useMemo(() => readFilters(params), [params]);
  const [sort, setSort] = useState<Sort>("recommended");
  const catalog = useCatalog();
  const loaded = Route.useLoaderData();
  const live = useUniversitiesStatus();
  // Until the browser's own read answers, use what the server read (so the first HTML and the
  // first browser render match).
  const allUniversities = live.ready ? live.universities : (loaded.universities ?? []);
  const universitiesReady = live.ready || loaded.universities !== null;
  const university = universityById(params.university, allUniversities);
  const campusOptions = university ? campusesNear(university.id) : [];
  const campusId = campusOptions.some((campus) => campus.id === params.campus)
    ? params.campus
    : undefined;
  const selectedCampus = campusOptions.find((campus) => campus.id === campusId);
  // A ?university= link we don't recognise (old link, typo, or a university since removed).
  const unknownUniversity = universitiesReady && Boolean(params.university) && !university;

  // Arriving here for a university (from the home page search or its tiles) is a search worth
  // offering again as "Continue your search".
  useEffect(() => {
    if (university) rememberSearch({ label: university.name, universityId: university.id });
  }, [university]);

  // Large screens scroll inside the panel, which the router doesn't reset for a new place.
  const pane = useRef<HTMLDivElement>(null);
  const place = `${params.university ?? ""}|${params.q ?? ""}|${campusId ?? ""}`;
  const lastPlace = useRef(place);
  useEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    pane.current?.scrollTo({ top: 0 });
    window.scrollTo(0, 0);
  }, [place]);

  // The homes the server read for this university, until the catalog has loaded (or if it fails).
  const serverHomes = useMemo(
    () => (university && loaded.homes ? nearestFirst(loaded.homes, university.id, campusId) : null),
    [university, loaded.homes, campusId],
  );
  const useServerHomes = Boolean(serverHomes) && (catalog.status === "loading" || catalog.failed);
  const nearHomes: Home[] = useMemo(() => {
    if (!university) return [];
    if (useServerHomes) return serverHomes!;
    return catalog.status === "loading" ? [] : homesNear(university.id, campusId);
  }, [university, useServerHomes, serverHomes, catalog.status, campusId]);
  const found: Card[] = useMemo(() => {
    if (university) return nearHomes.map(homeCard);
    if (catalog.status === "loading") return [];
    return searchHomes(params.q ?? "").map(homeCard);
  }, [university, nearHomes, params.q, catalog.status]);
  const dataset = found;

  const matches = useMemo(() => applyFilters(dataset, filters), [dataset, filters]);
  // Featured homes stay on top whatever the sort; each group keeps the chosen order.
  const visible = useMemo(() => {
    if (sort === "price-asc") return featuredFirst([...matches].sort((x, y) => x.price - y.price));
    if (sort === "price-desc") return featuredFirst([...matches].sort((x, y) => y.price - x.price));
    return featuredFirst(matches);
  }, [matches, sort]);

  // Filters live in the URL; replace (not push) so each tap doesn't add a Back step.
  const changeFilters = (patch: Filters) =>
    void navigate({
      search: (prev) => ({ ...prev, ...writeFilters({ ...readFilters(prev), ...patch }) }),
      replace: true,
      resetScroll: false,
    });
  const clearFilters = () =>
    void navigate({
      search: (prev) => ({
        ...prev,
        campus: undefined,
        ...writeFilters({
          gender: undefined,
          min: undefined,
          max: undefined,
          rooms: undefined,
          types: undefined,
        }),
      }),
      replace: true,
      resetScroll: false,
    });

  // A new place to search; the filters carry over.
  const searchFor = (place: { university: string } | { q: string | undefined }) =>
    void navigate({
      search: (prev) => ({
        ...prev,
        university: "university" in place ? place.university : undefined,
        q: "q" in place ? place.q : undefined,
        campus: undefined,
      }),
    });

  const heading = university
    ? selectedCampus
      ? `Accommodation near ${university.name} · ${selectedCampus.name}`
      : `Accommodation near ${university.name}`
    : params.q
      ? `Homes matching "${params.q}"`
      : "Student accommodation in Lusaka";

  const loading = catalog.loading && !useServerHomes;
  const failed = catalog.failed && !useServerHomes;

  let body;
  if (loading) {
    body = (
      // Skeletons wait 120ms so a fast load doesn't flash them.
      <div
        className={`${grid} animate-in fade-in-0 fill-mode-backwards delay-[120ms]`}
        aria-busy="true"
        aria-label="Loading homes"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <HomeCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (failed) {
    body = <LoadFailed />;
  } else if (unknownUniversity) {
    body = <UnknownUniversity />;
  } else if (dataset.length === 0 && university) {
    body = <NoHomesYet university={university} />;
  } else if (dataset.length === 0 && (!params.q || searchHomes("").length === 0)) {
    body = <NoHomesAtAll universities={allUniversities} />;
  } else if (dataset.length === 0) {
    body = (
      <EmptyState
        title={params.q ? `No homes match "${params.q}"` : "No homes to show yet"}
        text="Try a university, an area or a city."
        action={
          <Link to="/search" className={button.outline}>
            See all homes
          </Link>
        }
      />
    );
  } else if (visible.length === 0) {
    body = (
      <EmptyState
        title={
          filters.max
            ? `No rooms${university ? ` near ${university.short}` : ""} under K${filters.max.toLocaleString("en")}`
            : "No homes match your filters"
        }
        text={`There ${dataset.length === 1 ? "is 1 home" : `are ${dataset.length} homes`} here, but none match your filters. Remove a filter or reset them to see more.`}
        action={
          <button type="button" onClick={clearFilters} className={button.outline}>
            Reset filters
          </button>
        }
      />
    );
  } else {
    body = (
      // Re-keyed on filter and sort so the new set fades in instead of snapping into place.
      <div
        key={`${JSON.stringify(writeFilters(filters))}-${sort}`}
        className={`${grid} animate-in fade-in-0 duration-200 ease-out`}
      >
        {visible.map((card, index) =>
          card.featured ? (
            <FeaturedHomeCard key={card.id} card={card} priority={index === 0} />
          ) : (
            <HomeCard key={card.id} card={card} priority={index === 0} />
          ),
        )}
      </div>
    );
  }

  const showCount = !loading && !failed && !unknownUniversity && dataset.length > 0;
  // Nothing to filter or write about when there are no homes here.
  const hasHomes = loading || dataset.length > 0;

  return (
    <>
      {/* Large screens: the sidebar sits on the page colour and the results are an inset panel
          that scrolls by itself. Smaller screens scroll the whole page. The 2rem is the
          registration strip. */}
      <div className="min-h-[calc(100svh-var(--top-strip-h,2rem))] bg-page text-foreground lg:flex lg:h-[calc(100dvh-var(--top-strip-h,2rem))] lg:overflow-hidden">
        <aside className="hidden w-[232px] shrink-0 flex-col gap-4 p-3 lg:flex">
          <Link
            to="/"
            aria-label="Instay Homes home"
            className="flex h-10 shrink-0 items-center rounded-lg px-1"
          >
            <Brand />
          </Link>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {hasHomes && <FilterSidebar filters={filters} onChange={changeFilters} />}
          </div>
          <div className="flex items-center gap-1 border-t pt-3 font-medium">
            <AccountMenu />
          </div>
        </aside>

        <div className="min-w-0 flex-1 lg:py-2 lg:pr-2">
          <div className="min-h-full bg-background lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:overflow-hidden lg:rounded-2xl lg:border">
            {/* Just below the top strips while the page scrolls (2rem, more on opening day). */}
            <header className="sticky top-[var(--top-strip-h,2rem)] z-40 border-b bg-background px-4 py-3 sm:px-6 lg:static">
              <div className="mx-auto max-w-6xl">
                <div className="flex items-center gap-2">
                  <BackButton />
                  <div className="min-w-0 flex-1 md:max-w-xl">
                    <SearchBox
                      key={params.q ?? ""}
                      initialText={params.q ?? ""}
                      university={university}
                      onSearch={searchFor}
                    />
                  </div>
                  <div className="ml-auto hidden shrink-0 items-center gap-1 md:flex">
                    <ShareSearch />
                    <SavedLink />
                  </div>
                </div>
                {hasHomes && (
                  <FilterBar filters={filters} onChange={changeFilters} count={matches.length} />
                )}
              </div>
            </header>

            <div
              ref={pane}
              data-scroll-restoration-id="search-results"
              className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
            >
              <div className="border-b px-4 py-4 sm:px-6">
                <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="type-page">
                      {unknownUniversity ? "Find homes near your university" : heading}
                    </h1>
                    {loading && (
                      <div
                        className="mt-2 h-4 w-48 animate-pulse rounded-md bg-muted"
                        aria-hidden
                      />
                    )}
                    {showCount && (
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
                        <span className="tabular-nums">
                          {visible.length} {visible.length === 1 ? "home" : "homes"}
                        </span>
                        <TenantProtectionLink className="group inline-flex items-center gap-1.5 rounded-md text-[13px] transition-colors duration-150 ease-out hover:text-foreground">
                          <PromiseIcon className="size-4 shrink-0 text-primary" aria-hidden />
                          Covered by our Money-back Promise
                          <CaretRight
                            aria-hidden
                            className="size-3.5 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
                          />
                        </TenantProtectionLink>
                      </p>
                    )}
                  </div>
                  {showCount && (
                    <div className="ml-auto flex w-full items-center justify-end gap-2 sm:w-auto">
                      <RentCurrencyControl compact />
                      {visible.length > 1 && (
                        <SortMenu sort={sort} onChange={setSort} nearest={Boolean(university)} />
                      )}
                    </div>
                  )}
                </div>
              </div>

              <main className="px-4 py-5 sm:px-6">
                <div className="mx-auto max-w-6xl">
                  {body}
                  {university && (
                    <UniversityGuideSection
                      guide={universityGuide(university, nearHomes)}
                      university={university}
                      posts={loaded.posts}
                    />
                  )}
                  {(hasHomes || university) && (
                    <SearchStorySection university={university} universities={allUniversities} />
                  )}
                </div>
              </main>

              <SiteFooter universities={allUniversities} />
            </div>
          </div>
        </div>
      </div>
      {university && campusOptions.length > 0 && !offlineBanner.visible && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-[70] flex justify-center px-4">
          <Select
            value={campusId ?? "all-campuses"}
            onValueChange={(value) =>
              void navigate({
                search: (prev) => ({
                  ...prev,
                  campus: value === "all-campuses" ? undefined : value,
                }),
                replace: true,
                resetScroll: false,
              })
            }
          >
            <SelectTrigger
              aria-label="Change campus"
              className="pointer-events-auto h-11 w-fit max-w-[calc(100vw-2rem)] gap-2 rounded-full border-neutral-800 bg-neutral-900 px-4 text-[13px] font-medium text-white shadow-sm [&>span]:truncate"
            >
              <MapPin className="size-4 shrink-0" aria-hidden />
              <SelectValue />
            </SelectTrigger>
            <SelectContent
              align="center"
              className="shadow-none data-[state=open]:duration-200 data-[state=closed]:duration-150"
            >
              <SelectItem value="all-campuses">All campuses</SelectItem>
              {campusOptions.map((campus) => (
                <SelectItem key={campus.id} value={campus.id}>
                  {campus.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}

/** Sort order as our own menu (not the browser's select), matching the filter chips. */
function SortMenu({
  sort,
  onChange,
  nearest,
}: {
  sort: Sort;
  onChange: (sort: Sort) => void;
  /** Searching near a university: the default order is by distance. */
  nearest: boolean;
}) {
  const options: { value: Sort; label: string; hint: string }[] = [
    nearest
      ? { value: "recommended", label: "Nearest", hint: "Closest to campus first" }
      : { value: "recommended", label: "Recommended", hint: "Our best matches first" },
    { value: "price-asc", label: "Lowest price", hint: "Cheapest room first" },
    { value: "price-desc", label: "Highest price", hint: "Most expensive first" },
  ];
  const current = options.find((option) => option.value === sort)!;
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger
        aria-label={`Sort homes: ${current.label}`}
        className="group inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border bg-card px-2 text-xs outline-none transition-[border-color] duration-150 ease-out hover:border-foreground/25 data-[state=open]:border-primary sm:gap-1.5 sm:px-2.5 sm:text-sm"
      >
        <span className="text-muted-foreground">Sort:</span>
        {current.label}
        <CaretDown aria-hidden className="size-4 text-muted-foreground" />
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="end"
          sideOffset={6}
          className="z-50 w-56 origin-(--radix-dropdown-menu-content-transform-origin) rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-100"
        >
          <DropdownMenuPrimitive.RadioGroup
            value={sort}
            onValueChange={(value) => onChange(value as Sort)}
          >
            {options.map((option) => (
              <DropdownMenuPrimitive.RadioItem
                key={option.value}
                value={option.value}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 outline-none transition-colors duration-100 data-highlighted:bg-muted"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{option.label}</span>
                  <span className="block text-xs text-muted-foreground">{option.hint}</span>
                </span>
                <DropdownMenuPrimitive.ItemIndicator>
                  <Check className="size-4" aria-hidden />
                </DropdownMenuPrimitive.ItemIndicator>
              </DropdownMenuPrimitive.RadioItem>
            ))}
          </DropdownMenuPrimitive.RadioGroup>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}

const navAction = `${button.ghost} relative`;

/**
 * Copies this search's link, filters included, so a student can send "female-only singles under
 * K1,500 near UNZA" to a parent or roommate. Phones and tablets get the system share sheet.
 */
function ShareSearch() {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      await navigator.share({ title: document.title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" onClick={() => void share()} className={navAction} aria-live="polite">
      {copied ? (
        <Check className="size-4 text-success animate-in zoom-in-50 duration-200" aria-hidden />
      ) : (
        <ShareIcon className="size-4" aria-hidden />
      )}
      <span className={copied ? "" : "max-lg:sr-only"}>{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}

/** Saved homes, with how many there are. */
function SavedLink() {
  const count = useSavedIds().length;
  return (
    <Link to="/saved" className={navAction} aria-label={`Saved homes${count ? `, ${count}` : ""}`}>
      <span className="relative">
        <SaveIcon
          weight={count ? "fill" : "duotone"}
          className={`size-4 ${count ? "text-primary" : ""}`}
          aria-hidden
        />
        {count > 0 && (
          <span className="absolute -right-2.5 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-foreground px-1 text-xs font-medium tabular-nums text-background lg:hidden">
            {count}
          </span>
        )}
      </span>
      <span className="max-lg:sr-only">
        Saved{count > 0 && <span className="ml-1 tabular-nums text-muted-foreground">{count}</span>}
      </span>
    </Link>
  );
}

/** Back to wherever they came from, or the home page if they landed here directly. */
function BackButton() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => (canGoBack ? router.history.back() : void router.navigate({ to: "/" }))}
      className={button.icon}
    >
      <BackIcon className="size-4" />
    </button>
  );
}

/**
 * The search box. Desktop: clicking it opens the university search window, the same as the home
 * page. Phones: a list of universities drops down under it as they type. Text that isn't a
 * university (an area like Kalundu, a city like Kitwe) still searches all homes.
 */
function SearchBox({
  initialText,
  university,
  onSearch,
}: {
  initialText: string;
  university: University | null;
  onSearch: (place: { university: string } | { q: string | undefined }) => void;
}) {
  const isMobile = useIsMobile();
  const listId = useId();
  const boxRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(initialText);
  const [open, setOpen] = useState(false);
  const [picker, setPicker] = useState(false);
  const [active, setActive] = useState(0);
  const typed = text.trim();
  const universities = useUniversities();
  const matches = matchUniversities(text, universities).slice(0, 6);
  // The last row searches the typed text itself, when it's not exactly a university.
  const offerText = typed.length > 0;
  const rows = matches.length + (offerText ? 1 : 0);

  useEffect(() => setActive(0), [text]);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const pickUniversity = (uni: University) => {
    setOpen(false);
    setText("");
    inputRef.current?.blur();
    onSearch({ university: uni.id });
  };
  const searchText = (value: string) => {
    setOpen(false);
    inputRef.current?.blur();
    // Typing a university's exact name or short name still goes to that university.
    const exact = universities.find((u) =>
      [u.name, u.short].some((name) => name.toLowerCase() === value.toLowerCase()),
    );
    if (exact) pickUniversity(exact);
    else onSearch({ q: value || undefined });
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isMobile) return setPicker(true);
    if (open && matches[active]) pickUniversity(matches[active]);
    else searchText(typed);
  };

  return (
    <form ref={boxRef} role="search" onSubmit={submit} className="relative flex items-center gap-2">
      <label className="relative min-w-0 flex-1">
        <SearchIcon
          className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
          aria-hidden
        />
        <span className="sr-only">University, area or city</span>
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={isMobile && open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={isMobile && open ? `${listId}-${active}` : undefined}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
          }}
          readOnly={!isMobile}
          onFocus={() => isMobile && setOpen(true)}
          onPointerDown={(event) => {
            if (isMobile) return;
            event.preventDefault();
            setPicker(true);
          }}
          onKeyDown={(event) => {
            if (!isMobile) {
              // Typing here carries straight into the search window.
              if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                event.preventDefault();
                setText((current) => current + event.key);
                setPicker(true);
              } else if (event.key === "ArrowDown" || event.key === " ") {
                event.preventDefault();
                setPicker(true);
              }
              return;
            }
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((i) => Math.min(i + 1, rows - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={university ? university.name : "University, area or city"}
          autoComplete="off"
          enterKeyHint="search"
          className={`${input} pl-9 md:cursor-pointer`}
        />
      </label>
      {/* Phones: a round icon button, so the box itself gets the width. */}
      <button
        type="submit"
        aria-label="Search"
        className={`${button.primary} max-md:w-9 max-md:px-0`}
      >
        <SearchIcon className="size-4 md:hidden" aria-hidden />
        <span className="max-md:sr-only">Search</span>
      </button>

      <UniversityPicker
        open={picker}
        onOpenChange={setPicker}
        initialQuery={text}
        onPick={pickUniversity}
        onSearchText={searchText}
      />

      {isMobile && open && rows > 0 && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Universities"
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-[min(60dvh,26rem)] origin-top overflow-y-auto overscroll-contain rounded-xl border bg-popover p-1 text-foreground shadow-lg animate-in fade-in-0 zoom-in-95 duration-150 ease-out"
        >
          {!typed && matches.length > 0 && (
            <li role="presentation" className="px-2 py-1.5 text-xs text-muted-foreground">
              Universities
            </li>
          )}
          {matches.map((uni, index) => (
            <li
              key={uni.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              onPointerEnter={() => setActive(index)}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => pickUniversity(uni)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 ${
                index === active ? "bg-muted" : ""
              } `}
            >
              <UniversityMark university={uni} size="chip" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{uni.name}</span>
                <span className="block text-xs tabular-nums text-muted-foreground">
                  {cityAndCount(uni)}
                </span>
              </span>
              {uni.id === university?.id && <Check className="size-4 shrink-0" aria-hidden />}
            </li>
          ))}
          {offerText && (
            <li
              id={`${listId}-${matches.length}`}
              role="option"
              aria-selected={active === matches.length}
              onPointerEnter={() => setActive(matches.length)}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => searchText(typed)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 ${
                active === matches.length ? "bg-muted" : ""
              } ${matches.length ? "mt-1 border-t pt-3" : ""}`}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted">
                <SearchIcon className="size-4 text-muted-foreground" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">
                Search homes for <span className="font-medium">“{typed}”</span>
              </span>
            </li>
          )}
        </ul>
      )}
    </form>
  );
}

function EmptyState({
  title,
  text,
  action,
  icon: Icon = SearchIcon,
}: {
  title: string;
  text: string;
  action?: ReactNode;
  icon?: typeof SearchIcon;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="type-title mt-3">{title}</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-4 flex w-full flex-col items-center gap-3">{action}</div>}
    </div>
  );
}

function LoadFailed() {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-10 text-center">
      <ErrorIcon className="size-5 text-destructive" aria-hidden />
      <h2 className="type-title mt-3">Could not load this</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        Check your connection and try again. Nothing you saved is lost.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className={`${button.outline} mt-4`}
      >
        Try again
      </button>
    </div>
  );
}

function UnknownUniversity() {
  const universities = useUniversities();
  return (
    <EmptyState
      title="We couldn't find that university"
      text={`It may be spelt differently, or we don't list homes near it yet.${universities.length > 0 ? " Pick yours." : ""}`}
      action={
        universities.length === 0 ? (
          <Link to="/search" className={button.outline}>
            See all homes
          </Link>
        ) : (
          <div className="flex max-w-2xl flex-wrap justify-center gap-2">
            {universities.map((uni) => (
              <Link
                key={uni.id}
                to="/search"
                search={{ university: uni.id }}
                className={filterChip(false)}
              >
                {uni.name}
              </Link>
            ))}
          </div>
        )
      }
    />
  );
}

/** Nothing is listed anywhere yet: say so, and give students and landlords somewhere to go. */
function NoHomesAtAll({ universities }: { universities: University[] }) {
  return (
    <EmptyState
      icon={HomeIcon}
      title="Nothing here yet"
      text={
        universities.length > 0
          ? "We're signing up landlords now. Pick your university and we'll message you when the first home near it is listed."
          : "We're adding homes near universities. Check back soon."
      }
      action={
        <>
          {universities.length > 0 && (
            <div className="flex max-w-2xl flex-wrap justify-center gap-2">
              {universities.slice(0, 10).map((uni) => (
                <Link
                  key={uni.id}
                  to="/search"
                  search={{ university: uni.id }}
                  className={filterChip(false)}
                >
                  {uni.short}
                </Link>
              ))}
            </div>
          )}
          <Link to="/landlords" className={inlineLink}>
            Are you a landlord? List your home
          </Link>
        </>
      }
    />
  );
}

/** A university with no homes yet: say so, and offer to tell them when there are. */
function NoHomesYet({ university }: { university: University }) {
  const requests = useNotifyRequests();
  const done = requests[university.id];
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const universities = useUniversities();
  const posthog = usePostHog();
  const nearby = universities.filter(
    (u) => u.city === university.city && u.id !== university.id && homesNear(u.id).length > 0,
  );

  return (
    <EmptyState
      icon={NotifyIcon}
      title={`No homes near ${university.short} yet`}
      text={`We're checking landlords near ${university.name} now. Leave your WhatsApp number or email and we'll message you when the first home is listed.`}
      action={
        <>
          {done ? (
            <p
              className="flex max-w-full items-center gap-2 rounded-lg bg-success/10 px-3 py-2 font-medium text-success animate-in fade-in zoom-in-95 duration-200 ease-out"
              aria-live="polite"
            >
              <Check className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 wrap-anywhere">We'll message {done}</span>
            </p>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!contact.trim() || busy) return;
                setBusy(true);
                setError(null);
                void addNotifyRequest(university.id, contact.trim()).then((res) => {
                  setBusy(false);
                  if (res.error) setError(res.error);
                  else
                    posthog?.capture("university_notify_requested", {
                      university_id: university.id,
                    });
                });
              }}
              className="flex w-full max-w-sm flex-col gap-2 sm:flex-row"
            >
              <label className="min-w-0 flex-1">
                <span className="sr-only">WhatsApp number or email</span>
                <input
                  required
                  value={contact}
                  onChange={(event) => setContact(event.target.value)}
                  placeholder="+260 97 000 0000 or your email"
                  className={input}
                />
              </label>
              <button type="submit" disabled={busy} className={button.primary}>
                <NotifyIcon className="size-4" aria-hidden /> {busy ? "Sending" : "Tell me"}
              </button>
            </form>
          )}
          {error && (
            <p role="alert" className="text-[13px] text-destructive">
              {error}
            </p>
          )}
          {nearby.length > 0 && (
            <div className="mt-3">
              <p className="type-subtitle">Homes elsewhere in {university.city}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {nearby.map((uni) => (
                  <Link
                    key={uni.id}
                    to="/search"
                    search={{ university: uni.id }}
                    className={filterChip(false)}
                  >
                    Near {uni.short}
                  </Link>
                ))}
              </div>
            </div>
          )}
          {searchHomes("").length > 0 && (
            <Link to="/search" className={inlineLink}>
              See all homes in Zambia
            </Link>
          )}
        </>
      }
    />
  );
}

/** The text and links under the results, written for the university being searched. */
function SearchStorySection({
  university,
  universities,
}: {
  university: University | null;
  universities: University[];
}) {
  const story = searchStory(university, universities);
  const linkClass =
    "block w-fit rounded-md py-1 text-muted-foreground underline-offset-4 transition-colors duration-150 ease-out hover:text-primary hover:underline";
  return (
    <section className="mt-8 border-t pt-6">
      <h2 className="type-heading">{story.heading}</h2>
      <div className="mt-3 max-w-3xl space-y-3 text-muted-foreground">
        {story.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {story.columns.map((column) => (
          <div key={column.heading}>
            <h3 className="type-title">{column.heading}</h3>
            <div className="mt-2">
              {column.links.map((link) => (
                <Link
                  key={link.universityId}
                  to="/search"
                  search={{ university: link.universityId }}
                  className={linkClass}
                >
                  Accommodation near {link.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * The written guide on a university page: where students live, getting to campus, staying safe,
 * questions with answers, links to read before renting, and the outside pages it draws on.
 * Rendered on the server with the rest of the page, so every answer is in the first HTML.
 */
function UniversityGuideSection({
  guide,
  university,
  posts,
}: {
  guide: UniversityGuide;
  university: University;
  posts: { slug: string; title: string }[];
}) {
  const { facts } = guide;
  return (
    <section className="mt-8 border-t pt-6" aria-labelledby="university-guide">
      <h2 id="university-guide" className="type-heading">
        {guide.heading}
      </h2>
      <div className="mt-4 grid max-w-3xl gap-6">
        <div>
          <h3 className="type-title">Where students live</h3>
          <div className="mt-2 space-y-3 text-muted-foreground">
            <p>{guide.campus}</p>
            <p>{guide.areas}</p>
            {facts && (
              <p>
                {liveSentence(university, facts)}
                {facts.nearest && (
                  <>
                    {" "}
                    The closest is{" "}
                    <Link to="/listing" search={{ home: facts.nearest.id }} className={inlineLink}>
                      {facts.nearest.title}
                    </Link>
                    , about {facts.nearest.km} km from campus.
                  </>
                )}
              </p>
            )}
          </div>
        </div>
        <div>
          <h3 className="type-title">Getting to campus</h3>
          <p className="mt-2 text-muted-foreground">{guide.commute}</p>
        </div>
        <div>
          <h3 className="type-title">Staying safe</h3>
          <p className="mt-2 text-muted-foreground">{guide.safety}</p>
          <p className="mt-3 text-muted-foreground">
            Every home here is covered by our{" "}
            <TenantProtectionLink className={inlineLink}>Money-back Promise</TenantProtectionLink>.
            See{" "}
            <Link to="/help" className={inlineLink}>
              Help
            </Link>{" "}
            for how to report a listing, and{" "}
            <Link to="/pricing" className={inlineLink}>
              Pricing
            </Link>{" "}
            for what it costs to contact landlords.
          </p>
        </div>
        <div>
          <h3 className="type-title">Questions students ask about {university.short}</h3>
          <dl className="mt-2 divide-y overflow-hidden rounded-2xl border bg-card">
            {guide.faqs.map(([q, a]) => (
              <div key={q} className="px-4 py-3">
                <dt className="font-medium text-balance">{q}</dt>
                <dd className="mt-1 text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
        {posts.length > 0 && (
          <div>
            <h3 className="type-title">Read before you rent</h3>
            <ul className="mt-2 space-y-1">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link to="/blog/$slug" params={{ slug: post.slug }} className={inlineLink}>
                    {post.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {guide.sources.length > 0 && (
          <div>
            <h3 className="type-subtitle text-muted-foreground">Sources</h3>
            <ul className="mt-1 space-y-1 text-[13px] text-muted-foreground">
              {guide.sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
