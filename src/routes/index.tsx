import { canonical, faqLd, HERO_DESCRIPTION, shareImage, SITE_LOGO_URL, SITE_URL } from "@/lib/seo";
import { registrationLine } from "@/lib/company";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { animate } from "motion/react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, History, Search, ShieldCheck } from "@/components/icons";
import ctaPhoto from "@/assets/cta-students.webp";
import heroPhoto from "@/assets/hero-house.webp";
import { HomeCard } from "@/components/home-card";
import { button, input, link as inlineLink } from "@/components/calm-ui";
import { FaqList, PagePanel } from "@/components/page-bits";
import { homeById, homeCard, useCatalog } from "@/lib/homes";
import { WelcomeBack } from "@/components/welcome-back";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { HowItWorks } from "@/components/how-it-works";
import { UniversityMark } from "@/components/university-mark";
import { UniversityPicker } from "@/components/university-picker";
import { useIsMobile } from "@/hooks/use-mobile";
import { rememberSearch, useRecentListing, useRecentSearch } from "@/lib/recent";
import {
  cityAndCount,
  listingCount,
  matchUniversities,
  toPublicUniversities,
  useUniversities,
  useUniversitiesStatus,
  universitiesWithListings,
  type University,
} from "@/lib/universities";
import { cn } from "@/lib/utils";
import { dbConfigured } from "@/lib/db/client";
import { fetchUniversityDb } from "@/lib/db/universities";

export const Route = createFileRoute("/")({
  // The university tiles and footer links are read on the server (anon reads, public data only),
  // so the first HTML links to every university page for crawlers that run no JavaScript. In the
  // browser the shared query fills them in, so a visit back to the home page never waits on this.
  loader: async (): Promise<{ universities: University[] | null }> => {
    if (!dbConfigured || typeof window !== "undefined") return { universities: null };
    const db = await fetchUniversityDb().catch((error: unknown) => {
      console.warn("Could not load universities for the home page.", error);
      return null;
    });
    return { universities: db ? toPublicUniversities(db) : null };
  },
  head: () => ({
    links: [canonical("/")],
    scripts: [faqLd(faqs)],
    meta: [
      { title: "Student accommodation near universities in Zambia | Instay Homes" },
      {
        name: "description",
        content: HERO_DESCRIPTION,
      },
      {
        property: "og:title",
        content: "Student accommodation near your university | Instay Homes",
      },
      {
        property: "og:description",
        content:
          "Hostels, boarding houses and student apartments near universities in Zambia, from landlords you chat with on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: SITE_URL },
      { property: "og:image", content: shareImage(SITE_LOGO_URL, 640) },
      { property: "og:image:alt", content: "Instay Homes" },
      { name: "twitter:image", content: shareImage(SITE_LOGO_URL, 640) },
    ],
  }),
  component: Index,
});

const faqs = [
  [
    "Is Instay Homes registered?",
    "Yes. We're Instay Homes Limited, registered in Zambia with PACRA (no. 120261049684), and you can see our certificate. You pay us through a prompt on your own phone, never to a person's number.",
  ],
  [
    "Why do I pay before I've seen the place?",
    "The K199 isn't for the room. It gets you direct WhatsApp contact with every landlord for 30 days, so you can ask questions and book viewings. Rent and deposit go to the landlord, only after you've seen the room. And if a room you contacted turns out fake or already taken, you get your money back.",
  ],
  [
    "Is the room still available?",
    "Listings show whether the landlord has marked a room as available. Rooms near campus go fast, so confirm with the landlord on WhatsApp before you go to see it.",
  ],
  [
    "What if the room is already taken?",
    "Tell us within 30 days of starting your plan. If we confirm it was taken when you contacted the landlord, you choose: your money back or 30 free days. You can also keep messaging other landlords in the meantime.",
  ],
  [
    "Do I pay rent or a deposit through Instay Homes?",
    "No. You agree rent and deposit with the landlord. See the room first and get a receipt. If a landlord asks for rent or a deposit before a viewing, don't pay, and report them to us.",
  ],
  [
    "What do I get for K199?",
    "Browsing is free. Instay Plus (K199) lets you message every landlord on WhatsApp for 30 days. It's a one-time payment by MTN MoMo or Airtel Money and doesn't renew automatically.",
  ],
  [
    "I'm not in Lusaka yet. Can you help?",
    "Yes. With Assisted (K399), an Instay Homes helper shortlists rooms and arranges viewings for you. Moving from abroad? Talk to our team about the International plan first.",
  ],
  [
    "What if a listing is fake, misleading or the price changes?",
    "Tell us within your 30 days if a home you contacted is fake, already taken or materially different from its listing. For price differences, include the amount listed and what the landlord quoted. Routine price updates, or changes made afterwards, don't automatically qualify. We usually review within 24 hours. If we confirm a covered issue, choose your Plus payment back or 30 free days.",
  ],
  [
    "What if I don't find a room in 30 days?",
    "Your plan simply ends and nothing renews. You can buy another 30 days whenever you're ready. The Money-back Promise covers homes that were fake, taken or materially different from their listing when you contacted the landlord; ordinary later price updates don't automatically qualify.",
  ],
] as const;

/** At most 10 tiles (two rows on desktop), in the order of the list. The rest are one tap away. */
const UNIVERSITY_TILES = 10;

function AllUniversitiesButton() {
  const universities = useUniversities();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${inlineLink} mt-4 inline-flex items-center gap-1.5 tabular-nums`}
      >
        Can't find your university? Search all {universities.length} universities{" "}
        <ArrowRight className="size-4" />
      </button>
      <UniversityPicker
        open={open}
        onOpenChange={setOpen}
        initialQuery=""
        onPick={(uni) => {
          rememberSearch({ label: uni.name, universityId: uni.id });
          setOpen(false);
          void navigate({ to: "/search", search: { university: uni.id } });
        }}
      />
    </>
  );
}

const sectionTitle =
  "type-heading text-balance text-xl sm:text-2xl lg:text-[28px] lg:leading-[34px]";

function Index() {
  const loaded = Route.useLoaderData();
  const live = useUniversitiesStatus();
  // Until the browser's own read answers, use what the server read (so the first HTML and the
  // first browser render match).
  const universities = live.ready ? live.universities : (loaded.universities ?? []);
  const ready = live.ready || loaded.universities !== null;
  const listedUniversities = universitiesWithListings(universities);
  const featuredUniversities = listedUniversities.slice(0, UNIVERSITY_TILES);
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader overlay />

      <PagePanel className="max-md:border-t-0">
        {/* No overflow clipping on the hero: the phone suggestions drop out of it. */}
        {/* Phones: the photo runs edge to edge, tall, with the header see-through over it. */}
        <div className="mx-auto max-w-6xl md:px-6 md:pt-6">
          <section
            aria-label="Find a room"
            className="relative flex min-h-[560px] flex-col justify-end text-white md:min-h-[420px]"
          >
            <img
              src="https://ailsausnebzlvikttqkh.supabase.co/storage/v1/object/public/listings/listings/9f11eb3b-9999-4a54-9ddc-3b038fce396e/89214def-5aa0-4912-b541-e5c1cd04466d.jpg"
              alt=""
              className="absolute inset-0 size-full object-cover object-[center_55%] md:rounded-2xl"
              fetchPriority="high"
            />
            {/* Phones keep the top of the photo clear and darken only behind the text. */}
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.35)_0%,rgba(0,0,0,0.08)_18%,rgba(0,0,0,0.32)_40%,rgba(0,0,0,0.88)_100%)] md:rounded-2xl"
            />

            <div className="relative flex flex-col gap-3 px-4 pb-5 sm:px-6 md:py-6">
              <h1 className="type-page max-w-2xl">Find student accommodation with confidence.</h1>
              <p className="max-w-xl text-pretty">
                Hostels, boarding houses and student apartments near universities across Zambia.
                Explore listings, compare prices and connect directly with verified landlords on
                WhatsApp.
              </p>
              {ready && universities.length === 0 ? <BrowseAllHomes /> : <UniversitySearch />}
              <ContinueSearch />
              <Link
                to="/plans"
                search={{ plan: "international", from: "/" }}
                className="-my-2 inline-flex min-h-10 items-center gap-1.5 self-start rounded-md text-[13px] font-medium underline underline-offset-4"
              >
                Coming to Zambia from abroad? Get tailored help <ArrowRight className="size-4" />
              </Link>
              <a
                href="#tenant-protection"
                onClick={scrollToProtection}
                className="-my-2 inline-flex min-h-10 items-center gap-1.5 self-start rounded-md text-[13px] font-medium underline-offset-4 hover:underline"
              >
                <ShieldCheck className="size-4" /> Covered by our Money-back Promise
              </a>
            </div>
          </section>
        </div>

        <WelcomeBack />
        <RecentlyViewed />

        <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-6 sm:gap-16 sm:px-6 sm:py-8">
          {listedUniversities.length > 0 && (
            <section aria-labelledby="uni-h">
              <h2 id="uni-h" className={sectionTitle}>
                Search by university
              </h2>
              <p className="mt-1 text-pretty text-muted-foreground">
                Homes close to {listedUniversities.length} universities across Zambia.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {featuredUniversities.map((uni, index) => (
                  <Link
                    key={uni.id}
                    to="/search"
                    search={{ university: uni.id }}
                    className="group min-w-0 rounded-2xl"
                  >
                    <UniversityMark university={uni} size="tile" index={index} />
                    <p
                      className="mt-2 line-clamp-2 text-pretty font-medium wrap-anywhere group-hover:text-primary"
                      title={uni.name}
                    >
                      {uni.name}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                      <span className="min-w-0 truncate">{uni.city}</span>
                      {uni.listings !== undefined && (
                        <>
                          <span className="size-1 rounded-full bg-current" aria-hidden />
                          <span
                            className={`tabular-nums ${uni.listings > 0 ? "font-medium text-foreground" : ""}`}
                          >
                            {listingCount(uni.listings)}
                          </span>
                        </>
                      )}
                    </p>
                  </Link>
                ))}
              </div>
              <div className="mt-4 text-center">
                <AllUniversitiesButton />
                <p className="mt-1">
                  <Link
                    to="/universities"
                    className="inline-flex min-h-9 items-center text-[13px] font-medium text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                  >
                    See every university we cover
                  </Link>
                </p>
              </div>
            </section>
          )}

          <section
            id="tenant-protection"
            aria-labelledby="tp-h"
            className="grid scroll-mt-24 overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40 md:grid-cols-2"
          >
            <div className="grid place-items-center px-6 pt-10 md:min-h-96 md:py-10">
              <img
                src="https://ailsausnebzlvikttqkh.supabase.co/storage/v1/object/public/companyPics/Mint%20Green%20Shield%20Checkmark%20Badge.png"
                alt=""
                loading="lazy"
                width={1536}
                height={1024}
                className="h-36 w-auto sm:h-44 md:h-56"
              />
            </div>
            <div className="self-center p-5 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <ShieldCheck aria-hidden="true" className="size-3.5" /> 30-day money-back promise
              </span>
              <h2 id="tp-h" className={cn(sectionTitle, "mt-3 text-2xl sm:text-3xl")}>
                Fake, taken or materially misrepresented? You may qualify for money back.
              </h2>
              <p className="mt-3 text-muted-foreground max-w-sm">
                Report it within 30 days. If confirmed, choose a refund of your Plus payment or 30
                free days.
              </p>
              <p className="mt-2 text-sm text-muted-foreground  max-w-sm">
                Routine price updates don&apos;t automatically qualify. Rent and deposits go to the
                landlord, so see the room before you pay.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link
                  to="/claim"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 font-medium text-white transition-colors hover:bg-emerald-700"
                >
                  How to claim <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  to="/money-back"
                  className="font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-300"
                >
                  Full details
                </Link>
              </div>
            </div>
          </section>

          <HowItWorks titleClassName={sectionTitle} />

          <section
            aria-labelledby="faq-h"
            className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8"
          >
            <div className="self-start md:sticky md:top-24">
              <h2 id="faq-h" className={sectionTitle}>
                Your questions, answered
              </h2>
              <p className="mt-1 text-pretty text-muted-foreground">
                Can't find what you need?{" "}
                <Link to="/help" className={inlineLink}>
                  Visit the Help Center
                </Link>
              </p>
            </div>
            <FaqList items={faqs.map(([q, a]) => ({ id: q, q, a }))} />
          </section>

          <section aria-labelledby="visitor-paths-heading">
            <h2 id="visitor-paths-heading" className={sectionTitle}>
              Here for a different reason?
            </h2>
            <p className="mt-1 text-pretty text-muted-foreground">
              Families, university teams and accommodation providers can find their next step here.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: "Parents & family",
                  text: "Read about viewings, payments and keeping a student safe.",
                  action: "Read the help centre",
                  to: "/help",
                },
                {
                  title: "University teams",
                  text: "Have a question about student accommodation? Contact our team.",
                  action: "Get in touch",
                  to: "/contact",
                },
                {
                  title: "Property owners & managers",
                  text: "List a hostel, boarding house or student apartment.",
                  action: "List your property",
                  to: "/landlords",
                },
                {
                  title: "Just exploring",
                  text: "Learn who we are and read our student accommodation guides.",
                  action: "About Instay Homes",
                  to: "/about",
                },
              ].map(({ title, text, action, to }) => (
                <Link
                  key={title}
                  to={to}
                  className="group flex min-h-36 flex-col items-start rounded-2xl border bg-card p-4 transition-colors hover:border-primary"
                >
                  <h3 className="type-title">{title}</h3>
                  <p className="mt-1 flex-1 text-pretty text-[13px] text-muted-foreground">
                    {text}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                    {action}
                    <ArrowRight
                      aria-hidden
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section
            aria-labelledby="cta-h"
            className="relative flex min-h-72 items-end overflow-hidden rounded-2xl text-white"
          >
            <img
              src={ctaPhoto}
              alt="Four friends laughing at something on a phone"
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
            <div aria-hidden className="absolute inset-0 bg-black/45" />
            <div className="relative max-w-lg p-4 sm:p-6">
              <h2 id="cta-h" className="type-page">
                The endless hunt is over
              </h2>
              <p className="mt-1">Rooms near your campus. Landlords one message away.</p>
              <Link to="/search" className={`${button.primary} mt-4`}>
                Find a room <ArrowRight className="size-4" />
              </Link>
            </div>
          </section>
        </main>
      </PagePanel>

      <SiteFooter universities={universities} />
    </div>
  );
}

/** Glides down to the Money-back Promise section with Motion (instantly for reduced-motion
 *  users). Any wheel, touch or key input hands control straight back to the user. */
function scrollToProtection(event: React.MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById("tenant-protection");
  if (!target) return;
  event.preventDefault();
  window.history.replaceState(null, "", "#tenant-protection");
  const start = window.scrollY;
  const header = parseFloat(document.documentElement.style.getPropertyValue("--site-header-h"));
  const end = start + target.getBoundingClientRect().top - (header || 0) - 8;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, end);
    return;
  }
  // Longer trips take a little longer, within 0.6-1.1s, with a soft ease-in-out.
  const duration = Math.min(1.1, Math.max(0.6, Math.abs(end - start) / 1800));
  const glide = animate(start, end, {
    duration,
    ease: [0.65, 0, 0.35, 1],
    onUpdate: (y) => window.scrollTo(0, y),
  });
  const events = ["wheel", "touchstart", "keydown"] as const;
  const cancel = () => {
    glide.stop();
    events.forEach((name) => window.removeEventListener(name, cancel));
  };
  events.forEach((name) => window.addEventListener(name, cancel, { once: true, passive: true }));
  void glide.then(() => events.forEach((name) => window.removeEventListener(name, cancel)));
}

/** Shown in place of the university search while no universities have been added yet. */
function BrowseAllHomes() {
  return (
    <div className="flex w-full max-w-xl items-center gap-2 rounded-2xl bg-card p-2 text-left text-foreground">
      <p className="min-w-0 flex-1 px-2 text-muted-foreground">
        Universities will be listed here soon.
      </p>
      <Link to="/search" className={button.primary}>
        Browse homes
      </Link>
    </div>
  );
}

/** One search box: type a university (or its short name or city) and pick from the suggestions. */
function UniversitySearch() {
  const navigate = useNavigate();
  const listId = useId();
  const boxRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const { universities, ready } = useUniversitiesStatus();
  const matches = matchUniversities(query, universities).slice(0, 6);
  // Desktop opens the search window instead of the inline dropdown.
  const isMobile = useIsMobile();
  const [picker, setPicker] = useState(false);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const go = (uni: University) => {
    rememberSearch({ label: uni.name, universityId: uni.id });
    setOpen(false);
    void navigate({ to: "/search", search: { university: uni.id } });
  };

  const searchText = (text: string) => void navigate({ to: "/search", search: { q: text.trim() } });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const pick = matches[active] ?? matches[0];
    if (!isMobile && !query.trim()) setPicker(true);
    else if (pick) go(pick);
    else if (query.trim()) searchText(query);
    else void navigate({ to: "/search" });
  };

  // Nothing to pick from: a plain way into the homes instead of a search box that finds nothing.
  if (ready && universities.length === 0) {
    return (
      <Link to="/search" className={`${button.primary} self-start`}>
        Find a room <ArrowRight className="size-[18px]" />
      </Link>
    );
  }

  return (
    <form
      ref={boxRef}
      onSubmit={submit}
      role="search"
      className="relative flex w-full max-w-xl gap-2 rounded-2xl bg-card p-2 text-left text-foreground"
    >
      <label className="relative min-w-0 flex-1">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
        />
        <span className="sr-only">Search for your university</span>
        <input
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && matches[active] ? `${listId}-${matches[active].id}` : undefined
          }
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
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
              // Typing in the hero box carries straight into the search window.
              if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                event.preventDefault();
                setQuery((current) => current + event.key);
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
              setActive((index) => Math.min(index + 1, matches.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="Search for your university"
          autoComplete="off"
          enterKeyHint="search"
          className={`${input} min-w-0 pl-9 md:cursor-pointer`}
        />
      </label>
      <button type="submit" className={`${button.primary} max-md:w-9 max-md:px-0`}>
        <Search className="size-4 md:hidden" /> <span className="max-md:sr-only">Search</span>
      </button>

      <UniversityPicker
        open={picker}
        onOpenChange={setPicker}
        initialQuery={query}
        onPick={go}
        onSearchText={searchText}
      />

      {isMobile && open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Universities"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border bg-popover p-1 text-foreground shadow-lg origin-top animate-in fade-in zoom-in-95 duration-150 ease-out"
        >
          {!ready ? (
            <li className="px-2 py-3 text-muted-foreground">Loading universities…</li>
          ) : matches.length === 0 ? (
            <li className="text-pretty px-2 py-3 text-muted-foreground">
              No university matches “{query}”. Press Search to find homes for it.
            </li>
          ) : (
            matches.map((uni, index) => (
              <li
                key={uni.id}
                id={`${listId}-${uni.id}`}
                role="option"
                aria-selected={index === active}
                onPointerEnter={() => setActive(index)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => go(uni)}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 ${index === active ? "bg-muted" : ""}`}
              >
                <UniversityMark university={uni} size="chip" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{uni.name}</span>
                  <span className="block text-xs tabular-nums text-muted-foreground">
                    {cityAndCount(uni)}
                  </span>
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </form>
  );
}

/** Under the search box: a link back to the last university they searched. Hidden until there is one. */
function ContinueSearch() {
  const recent = useRecentSearch();
  const universities = useUniversities();
  // Also hidden when that university is no longer listed.
  if (!recent || !universities.some((uni) => uni.id === recent.universityId)) return null;
  return (
    <p className="-mt-1 text-left text-[13px] font-medium">
      Continue your search:{" "}
      <Link
        to="/search"
        search={{ university: recent.universityId }}
        className="-my-2 inline-flex min-h-10 items-center rounded-md underline underline-offset-4"
      >
        {recent.label}
      </Link>
    </p>
  );
}

/** The last listing they opened, so they can pick up where they left off. Hidden until there is one. */
function RecentlyViewed() {
  const recent = useRecentListing();
  const { loading } = useCatalog();
  const home = recent && !loading ? homeById(recent.homeId) : null;
  if (!home) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <h2 className="type-title flex items-center gap-2">
        <History className="size-4 text-muted-foreground" /> Continue where you left off
      </h2>
      {/* Same card as the search results (live, so a home taken down shows as no longer listed). */}
      <div className="mt-3 w-[82%] max-w-[320px]">
        <HomeCard card={homeCard(home)} />
      </div>
    </section>
  );
}
