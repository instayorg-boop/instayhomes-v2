import { canonical, faqLd, HERO_DESCRIPTION } from "@/lib/seo";
import { registrationLine } from "@/lib/company";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { animate } from "motion/react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, History, Search, ShieldCheck } from "@/components/icons";
import ctaPhoto from "@/assets/cta-students.webp";
import heroPhoto from "@/assets/hero-house.webp";
import protectionPhoto from "@/assets/protection-student.webp";
import { HomeCard } from "@/components/home-card";
import { button, input, link as inlineLink } from "@/components/calm-ui";
import { FaqList, PagePanel } from "@/components/page-bits";
import { homeById, homeCard, useCatalog } from "@/lib/homes";
import { WelcomeBack } from "@/components/welcome-back";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { HowItWorks } from "@/components/how-it-works";
import { protectionPerks } from "@/components/tenant-protection";
import { UniversityMark } from "@/components/university-mark";
import { UniversityPicker } from "@/components/university-picker";
import { useIsMobile } from "@/hooks/use-mobile";
import { rememberSearch, useRecentListing, useRecentSearch } from "@/lib/recent";
import {
  cityAndCount,
  listingCount,
  matchUniversities,
  useUniversities,
  useUniversitiesStatus,
  type University,
} from "@/lib/universities";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [canonical("/")],
    scripts: [faqLd(faqs)],
    meta: [
      { title: "Student accommodation near universities in Zambia | Instayhomes" },
      {
        name: "description",
        content: HERO_DESCRIPTION,
      },
      { property: "og:title", content: "Student accommodation near your university | Instayhomes" },
      {
        property: "og:description",
        content:
          "Hostels, boarding houses and student apartments near universities in Zambia, from landlords you chat with on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const faqs = [
  [
    "Is Instayhomes a rental agency?",
    "No. We list homes near universities from landlords, and connect you with them directly on WhatsApp.",
  ],
  [
    "How does it work?",
    "Search near your university and browse for free. When you find a room you like, get Instay Plus to message the landlord and book a viewing.",
  ],
  [
    "What is Instay Plus?",
    "A one-time payment by mobile money, from K199, that lets you message landlords for 30 days. It doesn't renew automatically.",
  ],
  [
    "Do I pay rent through Instayhomes?",
    "No. Rent and deposit are agreed between you and the landlord. Always view the room before you pay anything.",
  ],
  [
    "Why do I pay to chat with landlords?",
    "Landlords list for free, so more of them list and you get more rooms to choose from. Your payment goes to Instay Homes Limited, a company registered with PACRA, never to a person's number. It pays for the team that checks landlords before they list, takes down homes that break our rules, and answers you on WhatsApp.",
  ],
  [
    "What if the listing is fake or not as shown?",
    "Tell us within your 30 days. We usually check within 24 hours. If we confirm it, you choose: your money back or 30 free days.",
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
        className={`${button.outline} mt-4 tabular-nums`}
      >
        See all {universities.length} universities <ArrowRight className="size-4" />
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

const sectionTitle = "type-heading text-balance";

function Index() {
  const { universities, ready } = useUniversitiesStatus();
  const featuredUniversities = universities.slice(0, UNIVERSITY_TILES);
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
              src={heroPhoto}
              alt=""
              className="absolute inset-0 size-full object-cover object-[center_55%] md:rounded-2xl"
              fetchPriority="high"
            />
            {/* Phones keep the top of the photo clear and darken only behind the text. */}
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.4)_0%,rgba(0,0,0,0)_20%,rgba(0,0,0,0.05)_34%,rgba(0,0,0,0.7)_100%)] md:rounded-2xl md:bg-none md:bg-black/45"
            />

            <div className="relative flex flex-col gap-3 px-4 pb-5 sm:px-6 md:py-6">
              <h1 className="type-page max-w-2xl">Student accommodation near your university</h1>
              <p className="max-w-xl text-pretty">
                Hostels, boarding houses and student apartments near universities in Zambia, from
                landlords we've checked. Browse free. When you're ready, K199 lets you chat with all
                of them on WhatsApp for 30 days.
              </p>
              {ready && universities.length === 0 ? <BrowseAllHomes /> : <UniversitySearch />}
              <ContinueSearch />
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

        <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-5 sm:px-6 sm:py-6">
          {universities.length > 0 && (
            <section aria-labelledby="uni-h">
              <h2 id="uni-h" className={sectionTitle}>
                Search by university
              </h2>
              <p className="mt-1 text-pretty text-muted-foreground">
                Homes close to {universities.length} universities across Zambia.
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
              {universities.length > featuredUniversities.length && <AllUniversitiesButton />}
            </section>
          )}

          <HowItWorks titleClassName={sectionTitle} />

          <section
            id="tenant-protection"
            aria-labelledby="tp-h"
            className="grid scroll-mt-24 overflow-hidden rounded-2xl border bg-card md:grid-cols-2"
          >
            <img
              src={protectionPhoto}
              alt="A student smiling while chatting at a table"
              loading="lazy"
              className="aspect-[4/3] size-full object-cover object-[center_35%] md:aspect-auto md:min-h-72"
            />
            <div className="self-center p-4 sm:p-6">
              <h2 id="tp-h" className={sectionTitle}>
                Money-back Promise
              </h2>
              <ul className="mt-4 space-y-4">
                {protectionPerks.map(([title, body]) => (
                  <li key={title} className="flex gap-2.5">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-tint text-primary">
                      <Check className="size-3" />
                    </span>
                    <span>
                      <span className="block font-medium">{title}</span>
                      <span className="block text-muted-foreground">{body}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section
            aria-labelledby="faq-h"
            className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8"
          >
            <div>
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

      <SiteFooter />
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

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const pick = matches[active] ?? matches[0];
    if (!isMobile && !query.trim()) setPicker(true);
    else if (pick) go(pick);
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

      <UniversityPicker open={picker} onOpenChange={setPicker} initialQuery={query} onPick={go} />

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
              No university matches “{query}”. Try its short name or city.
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
