import {
  createFileRoute,
  Link,
  useCanGoBack,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpDown,
  BellRing,
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Search,
  Share,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { AccountMenu } from "@/components/account-menu";
import { SiteFooter } from "@/components/site-footer";
import { HomeCard, HomeCardSkeleton } from "@/components/home-card";
import { rememberSearch } from "@/lib/recent";
import {
  cityAndCount,
  useUniversities,
  useUniversitiesStatus,
  matchUniversities,
  universityById,
  type University,
} from "@/lib/universities";
import { UniversityMark } from "@/components/university-mark";
import { UniversityPicker } from "@/components/university-picker";
import { useIsMobile } from "@/hooks/use-mobile";
import { homeCard, homesNear, searchHomes, useCatalog, type HomeCard as Card } from "@/lib/homes";
import { FilterBar } from "@/components/search-filters";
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
import { NoResultsIllustration } from "@/components/no-results-illustration";

type SearchParams = { university?: string | undefined; q?: string | undefined } & FilterParams;
const str = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    university: str(search["university"]),
    q: str(search["q"]),
    ...writeFilters(readFilters(search)),
  }),
  head: ({ match }) => {
    const uni = universityById(match.search.university);
    const place = uni ? `near ${uni.name}` : "in Zambia";
    return {
      meta: [
        { title: `Student accommodation ${place} | Instayhomes` },
        {
          name: "description",
          content: `Hostels, boarding houses and student apartments ${place}. Browse for free, then chat with landlords on WhatsApp.`,
        },
        { property: "og:title", content: `Student accommodation ${place} | Instayhomes` },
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
// Strong ease-out: presses answer instantly instead of easing in.
const press =
  "transition-[scale,background-color,color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]";
// Keyboard-only focus ring; mouse and touch presses stay clean.
const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const chip = `inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium ${press} ${focusRing}`;

function SearchPage() {
  const params = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const filters = useMemo(() => readFilters(params), [params]);
  const [sort, setSort] = useState<Sort>("recommended");
  const catalog = useCatalog();
  const { universities: allUniversities, ready: universitiesReady } = useUniversitiesStatus();
  const university = universityById(params.university, allUniversities);
  // A ?university= link we don't recognise (old link, typo, or a university since removed).
  const unknownUniversity = universitiesReady && Boolean(params.university) && !university;

  // Arriving here for a university (from the home page search or its tiles) is a search worth
  // offering again as "Continue your search".
  useEffect(() => {
    if (university) rememberSearch({ label: university.name, universityId: university.id });
  }, [university]);

  const found: Card[] = useMemo(() => {
    if (catalog.status === "loading") return [];
    const homes = university ? homesNear(university.id) : searchHomes(params.q ?? "");
    return homes.map(homeCard);
  }, [university, params.q, catalog.status]);
  const dataset = found;

  const matches = useMemo(() => applyFilters(dataset, filters), [dataset, filters]);
  const visible = useMemo(() => {
    if (sort === "price-asc") return [...matches].sort((x, y) => x.price - y.price);
    if (sort === "price-desc") return [...matches].sort((x, y) => y.price - x.price);
    return matches;
  }, [matches, sort]);

  // Filters live in the URL; replace (not push) so each tap doesn't add a Back step.
  const changeFilters = (patch: Filters) =>
    void navigate({
      search: (prev) => ({ ...prev, ...writeFilters({ ...readFilters(prev), ...patch }) }),
      replace: true,
      resetScroll: false,
    });
  const clearFilters = () =>
    changeFilters({
      gender: undefined,
      min: undefined,
      max: undefined,
      rooms: undefined,
      types: undefined,
    });

  // A new place to search; the filters carry over.
  const searchFor = (place: { university: string } | { q: string | undefined }) =>
    void navigate({
      search: (prev) => ({
        ...prev,
        university: "university" in place ? place.university : undefined,
        q: "q" in place ? place.q : undefined,
      }),
    });

  const heading = university
    ? `Homes near ${university.name}`
    : params.q
      ? `Homes matching "${params.q}"`
      : "Student accommodation in Zambia";

  const loading = catalog.loading;
  const failed = catalog.failed;

  let body;
  if (loading) {
    body = (
      <div
        className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3"
        aria-busy="true"
        aria-label="Loading homes"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <HomeCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (failed) {
    body = <LoadError />;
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
          <Link to="/search" className={`mt-5 ${chip} hover:bg-muted`}>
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
        text={`There ${dataset.length === 1 ? "is 1 home" : `are ${dataset.length} homes`} here without them. Try a wider price range or another room type.`}
        action={
          <Button type="button" variant="outline" onClick={clearFilters} className="mt-5 h-11 px-5">
            Reset filters
          </Button>
        }
      />
    );
  } else {
    body = (
      // Re-keyed on filter and sort so the new set fades in instead of snapping into place.
      <div
        key={`${JSON.stringify(writeFilters(filters))}-${sort}`}
        className="mt-6 grid gap-x-5 gap-y-8 animate-in fade-in-0 duration-200 ease-out sm:grid-cols-2 lg:grid-cols-3"
      >
        {visible.map((card) => (
          <HomeCard key={card.id} card={card} />
        ))}
      </div>
    );
  }

  const showCount = !loading && !failed && !unknownUniversity && dataset.length > 0;
  // Nothing to filter or write about when there are no homes here.
  const hasHomes = loading || dataset.length > 0;

  return (
    <div className="min-h-svh bg-background text-foreground">
      {/* The search page's own nav, on every screen size, in place of the site header: back,
          the search box, and the filters always in view, pinned while scrolling. */}
      {/* top-8: just below the registration strip, which stays pinned above everything. */}
      <section className="sticky top-8 z-40 border-b bg-background/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 pb-2 pt-3 sm:px-12 md:pb-3 md:pt-4">
          <div className="flex items-center gap-2.5 md:gap-4">
            <BackButton />
            <div className="min-w-0 flex-1 md:max-w-2xl">
              <SearchBox
                key={params.q ?? ""}
                initialText={params.q ?? ""}
                university={university}
                onSearch={searchFor}
              />
            </div>
            {/* Tablet and desktop: share this search, saved homes, then the account button. */}
            <div className="ml-auto hidden shrink-0 items-center gap-1 md:flex">
              <ShareSearch />
              <SavedLink />
              <div className="ml-1.5 hidden lg:block">
                <AccountMenu />
              </div>
            </div>
          </div>

          {hasHomes && (
            <FilterBar filters={filters} onChange={changeFilters} count={matches.length} />
          )}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-12 sm:py-8">
        <h1 className="text-balance text-[26px] font-medium leading-tight tracking-[-0.045em]">
          {unknownUniversity ? "Find homes near your university" : heading}
        </h1>
        {showCount && (
          <>
            {/* Promise on its own line so it never wraps into the count on small phones. */}
            <TenantProtectionLink className="group mt-1.5 inline-flex items-center gap-1.5 rounded-sm text-[13px] text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden />
              Covered by our Money-back Promise
              <ChevronRight
                aria-hidden
                className="size-3.5 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
              />
            </TenantProtectionLink>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-sm font-medium">
                <span className="tabular-nums">{visible.length}</span>{" "}
                {visible.length === 1 ? "home" : "homes"}
              </p>
              {visible.length > 1 && (
                <SortMenu sort={sort} onChange={setSort} nearest={Boolean(university)} />
              )}
            </div>
          </>
        )}
        {loading && (
          <div className="mt-4 flex h-10 items-center md:h-9" aria-hidden>
            <div className="h-4 w-48 animate-pulse rounded bg-muted" />
          </div>
        )}

        {body}

        {hasHomes && <SearchStorySection university={university} />}
      </main>

      <SiteFooter />
    </div>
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
        className={`group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border bg-background pl-3 pr-2.5 text-[13px] font-medium hover:border-foreground/40 data-[state=open]:border-foreground md:h-9 ${press} ${focusRing}`}
      >
        <ArrowUpDown aria-hidden className="size-3.5 text-muted-foreground" />
        {current.label}
        <ChevronDown
          aria-hidden
          className="size-3.5 text-muted-foreground transition-transform duration-200 ease-out group-data-[state=open]:rotate-180"
        />
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align="end"
          sideOffset={8}
          className="z-50 w-60 origin-(--radix-dropdown-menu-content-transform-origin) rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-100"
        >
          <DropdownMenuPrimitive.Label className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Sort by
          </DropdownMenuPrimitive.Label>
          <DropdownMenuPrimitive.RadioGroup
            value={sort}
            onValueChange={(value) => onChange(value as Sort)}
          >
            {options.map((option) => (
              <DropdownMenuPrimitive.RadioItem
                key={option.value}
                value={option.value}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 outline-none transition-colors duration-100 data-highlighted:bg-muted"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span className="block text-xs text-muted-foreground">{option.hint}</span>
                </span>
                <DropdownMenuPrimitive.ItemIndicator>
                  <Check className="size-4 animate-in zoom-in-75 duration-150" aria-hidden />
                </DropdownMenuPrimitive.ItemIndicator>
              </DropdownMenuPrimitive.RadioItem>
            ))}
          </DropdownMenuPrimitive.RadioGroup>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}

const navAction = `relative inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold transition-[scale,background-color] duration-150 ease-out hover:bg-muted active:scale-[0.97] xl:px-4 ${focusRing}`;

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
        <Check className="size-4 text-emerald-600 animate-in zoom-in-50 duration-200" aria-hidden />
      ) : (
        <Share className="size-4" aria-hidden />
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
        <Heart className={`size-4 ${count ? "fill-primary text-primary" : ""}`} aria-hidden />
        {count > 0 && (
          <span className="absolute -right-2.5 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-foreground px-1 text-[10px] font-bold tabular-nums text-background lg:hidden">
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
      className={`grid size-11 shrink-0 place-items-center rounded-full border bg-background hover:border-foreground/40 ${press} ${focusRing}`}
    >
      <ArrowLeft className="size-4.5" />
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
    <form
      ref={boxRef}
      role="search"
      onSubmit={submit}
      className="relative flex items-center gap-2 rounded-full border border-transparent bg-muted p-1.5 pl-4 transition-[border-color,background-color] duration-200 ease-out hover:border-foreground/15 focus-within:border-foreground/40 focus-within:bg-background"
    >
      <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <label className="min-w-0 flex-1">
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
          className="h-10 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground md:h-9 md:cursor-pointer md:text-sm"
        />
      </label>
      {/* Phones: a round icon button, so the box itself gets the width. */}
      <button
        type="submit"
        aria-label="Search"
        className={`grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 md:flex md:h-9 md:w-auto md:px-5 ${press} ${focusRing}`}
      >
        <Search className="size-4 md:hidden" aria-hidden />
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
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-[min(60dvh,26rem)] origin-top overflow-y-auto overscroll-contain rounded-2xl border bg-background p-1.5 text-foreground shadow-soft animate-in fade-in-0 zoom-in-95 duration-150 ease-out"
        >
          {!typed && matches.length > 0 && (
            <li
              role="presentation"
              className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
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
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${
                index === active ? "bg-muted" : ""
              } ${uni.id === university?.id ? "font-semibold" : ""}`}
            >
              <UniversityMark university={uni} size="chip" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{uni.name}</span>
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
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${
                active === matches.length ? "bg-muted" : ""
              } ${matches.length ? "mt-1 border-t pt-3" : ""}`}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted">
                <Search className="size-4 text-muted-foreground" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">
                Search homes for <span className="font-semibold">“{typed}”</span>
              </span>
            </li>
          )}
        </ul>
      )}
    </form>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="mt-8 flex flex-col items-center px-6 py-10 text-center">
      <NoResultsIllustration className="w-56 sm:w-64" />
      <h2 className="mt-6 text-balance text-lg font-medium tracking-[-0.03em]">{title}</h2>
      <p className="mt-1.5 max-w-sm text-pretty text-sm leading-6 text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

function UnknownUniversity() {
  const universities = useUniversities();
  return (
    <div className="mt-6">
      <p className="max-w-lg text-pretty text-[15px] leading-6 text-muted-foreground">
        We couldn't find that university. It may be spelt differently, or we don't list homes near
        it yet.{universities.length > 0 ? " Pick yours:" : ""}
      </p>
      {universities.length === 0 && (
        <Link to="/search" className={`mt-4 ${chip} hover:border-foreground`}>
          See all homes
        </Link>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        {universities.map((uni) => (
          <Link
            key={uni.id}
            to="/search"
            search={{ university: uni.id }}
            className={`${chip} hover:border-foreground`}
          >
            {uni.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

/** Nothing is listed anywhere yet: say so, and give students and landlords somewhere to go. */
function NoHomesAtAll({ universities }: { universities: University[] }) {
  return (
    <EmptyState
      title="Nothing here yet"
      text={
        universities.length > 0
          ? "We're signing up landlords now. Pick your university and we'll message you when the first home near it is listed."
          : "We're adding homes near universities. Check back soon."
      }
      action={
        <>
          {universities.length > 0 && (
            <div className="mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
              {universities.slice(0, 10).map((uni) => (
                <Link
                  key={uni.id}
                  to="/search"
                  search={{ university: uni.id }}
                  className={`${chip} hover:border-foreground`}
                >
                  {uni.short}
                </Link>
              ))}
            </div>
          )}
          <Link
            to="/landlords"
            className={`mt-5 inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground ${focusRing}`}
          >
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
  const nearby = universities.filter(
    (u) => u.city === university.city && u.id !== university.id && homesNear(u.id).length > 0,
  );

  return (
    <div className="mt-8 flex flex-col items-center px-2 py-6 text-center">
      <NoResultsIllustration className="w-56 sm:w-64" />
      <h2 className="mt-6 text-balance text-xl font-medium tracking-[-0.035em]">
        No homes near {university.short} yet
      </h2>
      <p className="mt-1.5 max-w-sm text-pretty text-sm leading-6 text-muted-foreground">
        We're checking landlords near {university.name} now. Leave your WhatsApp number or email and
        we'll message you when the first home is listed.
      </p>
      {done ? (
        <p
          className="mt-6 flex max-w-full items-center gap-2 rounded-full bg-emerald-600/10 px-4 py-2.5 text-sm font-semibold text-emerald-700 animate-in fade-in zoom-in-95 duration-200 ease-out"
          aria-live="polite"
        >
          <Check className="size-4 shrink-0" aria-hidden />{" "}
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
            });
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
              className="h-12 w-full rounded-full border-2 bg-background px-5 text-base outline-none transition-[border-color] duration-150 ease-out placeholder:text-muted-foreground focus:border-foreground"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className={`inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 ${press} ${focusRing}`}
          >
            <BellRing className="size-4" aria-hidden /> {busy ? "Sending…" : "Tell me"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      {nearby.length > 0 && (
        <div className="mt-8">
          <p className="text-sm font-semibold">Homes elsewhere in {university.city}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {nearby.map((uni) => (
              <Link
                key={uni.id}
                to="/search"
                search={{ university: uni.id }}
                className={`${chip} hover:border-foreground`}
              >
                Near {uni.short}
              </Link>
            ))}
          </div>
        </div>
      )}
      {searchHomes("").length > 0 && (
        <Link
          to="/search"
          className={`mt-4 inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold underline decoration-foreground/30 underline-offset-4 transition-[text-decoration-color,scale] duration-150 ease-out hover:decoration-foreground active:scale-[0.97] ${focusRing}`}
        >
          See all homes in Zambia
        </Link>
      )}
    </div>
  );
}

/** The text and links under the results, written for the university being searched. */
function SearchStorySection({ university }: { university: University | null }) {
  const story = searchStory(university, useUniversities());
  const linkClass =
    "block w-fit rounded-sm py-1 text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-[color,text-decoration-color] duration-150 ease-out hover:text-foreground hover:decoration-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <section className="mt-14 border-t pt-10">
      <h2 className="text-balance text-xl font-semibold tracking-[-0.02em]">{story.heading}</h2>
      <div className="mt-4 max-w-3xl space-y-4 text-pretty text-sm leading-6 text-muted-foreground">
        {story.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {story.columns.map((column) => (
          <div key={column.heading}>
            <h3 className="text-sm font-semibold">{column.heading}</h3>
            <div className="mt-2 space-y-1">
              {column.links.map((link) => (
                <Link
                  key={link.universityId}
                  to="/search"
                  search={{ university: link.universityId }}
                  className={linkClass}
                >
                  Homes near {link.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
