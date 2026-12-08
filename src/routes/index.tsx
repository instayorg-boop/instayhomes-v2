import { registrationLine } from "@/lib/company";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, animate, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, History, Plus, Search, ShieldCheck } from "lucide-react";
import ctaPhoto from "@/assets/cta-students.webp";
import heroPhoto from "@/assets/hero-house.webp";
import protectionPhoto from "@/assets/protection-student.webp";
import { HomeCard } from "@/components/home-card";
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
    meta: [
      { title: "Student accommodation near universities in Zambia | Instayhomes" },
      {
        name: "description",
        content:
          "Student accommodation near universities in Zambia: hostels, boarding houses and student apartments from landlords. Browse free, then chat with them on WhatsApp.",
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
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold tabular-nums outline-none transition-[scale,background-color] duration-150 ease-out hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]"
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

const sectionTitle =
  "text-balance text-[26px] font-medium leading-tight tracking-[-0.045em] md:text-[38px]";
// The same calm ease as the drawers: the answer opens at 240ms and closes quicker, at 180ms.
const faqEase = [0.32, 0.72, 0, 1] as const;

function Index() {
  const [open, setOpen] = useState<number | null>(0);
  const { universities, ready } = useUniversitiesStatus();
  const featuredUniversities = universities.slice(0, UNIVERSITY_TILES);
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader overlay />

      <section
        aria-label="Find a room"
        className="relative flex min-h-[460px] flex-col text-white md:min-h-[540px] lg:min-h-[560px]"
      >
        <img
          src={heroPhoto}
          alt=""
          className="absolute inset-0 size-full object-cover object-[center_55%]"
          fetchPriority="high"
        />
        {/* A light fade at the top and bottom only, so the white text stays readable. */}
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.35)_0%,rgba(0,0,0,0)_22%,rgba(0,0,0,0.05)_32%,rgba(0,0,0,0.62)_100%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.45)_0%,rgba(0,0,0,0.2)_45%,rgba(0,0,0,0)_70%)]"
        />

        <div aria-hidden className="relative h-16 shrink-0 md:h-20" />

        <div className="relative mx-auto mt-auto flex w-full max-w-7xl flex-col gap-3 px-5 pb-6 pt-10 sm:px-12 md:gap-4 md:pb-12">
          <h1 className="max-w-5xl text-balance text-[clamp(22px,6.4vw,26px)] font-medium uppercase leading-[0.95] tracking-[-0.06em] [text-shadow:0_2px_24px_rgba(0,0,0,0.25)] sm:text-5xl lg:text-[60px]">
            Student accommodation near your university
          </h1>
          <p className="max-w-xl text-pretty text-sm font-semibold leading-snug [text-shadow:0_1px_12px_rgba(0,0,0,0.45)] md:text-lg">
            Hostels, boarding houses and student apartments from landlords we've checked. Browse
            free. When you're ready, K199 lets you chat with all of them for 30 days.
          </p>
          {ready && universities.length === 0 ? <BrowseAllHomes /> : <UniversitySearch />}
          <ContinueSearch />
          <a
            href="#tenant-protection"
            onClick={scrollToProtection}
            className="-my-2 inline-flex min-h-10 items-center gap-1.5 self-start rounded-sm text-[13px] font-semibold underline-offset-4 outline-none [text-shadow:0_1px_8px_rgba(0,0,0,0.45)] hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-white md:text-[15px]"
          >
            <ShieldCheck className="size-4" /> Covered by our Money-back Promise
          </a>
        </div>
      </section>

      <WelcomeBack />
      <RecentlyViewed />

      <main className="mx-auto flex max-w-7xl flex-col gap-14 px-5 pt-10 sm:px-12 md:gap-24 md:pt-16">
        {universities.length > 0 && (
          <section aria-labelledby="uni-h">
            <h2 id="uni-h" className={sectionTitle}>
              Search by university
            </h2>
            <p className="mt-1.5 text-pretty text-[15px] text-muted-foreground md:text-[17px]">
              Homes close to {universities.length} universities across Zambia.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:mt-7 lg:grid-cols-5">
              {featuredUniversities.map((uni, index) => (
                <Link
                  key={uni.id}
                  to="/search"
                  search={{ university: uni.id }}
                  className="group min-w-0 rounded-lg outline-none"
                >
                  <UniversityMark university={uni} size="tile" index={index} />
                  <p
                    className="mt-2 line-clamp-2 text-pretty text-sm font-semibold leading-5 wrap-anywhere group-hover:underline group-focus-visible:underline"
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
          className="-mx-5 grid scroll-mt-6 items-center bg-muted sm:-mx-12 md:mx-0 md:grid-cols-2 md:gap-16 md:rounded-[28px] md:p-8"
        >
          <img
            src={protectionPhoto}
            alt="A student smiling while chatting at a table"
            loading="lazy"
            className="aspect-[4/3] w-full object-cover object-[center_35%] md:aspect-[5/4] md:rounded-[20px]"
          />
          <div className="px-5 pb-8 pt-6 sm:px-12 md:p-0">
            <h2 id="tp-h" className={`text-primary ${sectionTitle}`}>
              Money-back Promise
            </h2>
            <ul className="mt-4 space-y-4 md:mt-6 md:space-y-5">
              {protectionPerks.map(([title, body]) => (
                <li key={title} className="flex gap-3.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary md:size-7">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold md:text-[17px]">{title}</span>
                    <span className="block text-sm text-muted-foreground md:text-base">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="faq-h"
          className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16"
        >
          <div>
            <h2 id="faq-h" className={sectionTitle}>
              Your questions, answered
            </h2>
            <p className="mt-2 text-pretty text-[15px] text-muted-foreground md:text-[17px]">
              Can't find what you need?{" "}
              <Link
                to="/help"
                className="rounded-sm font-semibold text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Visit the Help Center
              </Link>
            </p>
          </div>
          <div className="border-t">
            {faqs.map(([q, a], i) => (
              <div key={q} className="border-b">
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  aria-expanded={open === i}
                  className="flex min-h-14 w-full items-center justify-between gap-4 rounded-sm py-4 text-left text-base font-semibold text-pretty outline-none focus-visible:ring-2 focus-visible:ring-ring md:py-5 md:text-lg"
                >
                  {q}
                  <Plus
                    aria-hidden
                    className={`size-5 shrink-0 text-muted-foreground transition-[rotate,color] duration-200 ease-out ${open === i ? "rotate-45 text-foreground" : ""}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open === i && (
                    <motion.div
                      key="answer"
                      className="overflow-hidden"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{
                        height: 0,
                        opacity: 0,
                        transition: { duration: 0.18, ease: faqEase },
                      }}
                      transition={{ duration: 0.24, ease: faqEase }}
                    >
                      <p className="max-w-2xl text-pretty pb-4 text-[15px] text-muted-foreground md:pb-5 md:text-[17px]">
                        {a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="cta-h"
          className="relative -mx-5 flex min-h-[360px] items-end overflow-hidden text-white sm:-mx-12 md:mx-0 md:min-h-[420px] md:items-center md:rounded-[28px]"
        >
          <img
            src={ctaPhoto}
            alt="Four friends laughing at something on a phone"
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,0.65)_0%,rgba(0,0,0,0.2)_55%,rgba(0,0,0,0)_100%)] md:bg-[linear-gradient(90deg,rgba(0,0,0,0.65)_0%,rgba(0,0,0,0.3)_45%,rgba(0,0,0,0)_75%)]"
          />
          <div className="relative max-w-lg px-5 pb-8 pt-7 sm:px-12 md:p-16">
            <h2
              id="cta-h"
              className="text-balance text-[28px] font-medium leading-[1.03] tracking-[-0.05em] md:text-[48px]"
            >
              The endless hunt is over
            </h2>
            <p className="mt-2 text-[15px] font-semibold md:mt-4 md:text-lg">
              Rooms near your campus. Landlords one message away.
            </p>
            <Link
              to="/search"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-[15px] font-semibold md:mt-6 md:px-6 md:py-3.5 md:text-base text-primary-foreground outline-none transition-[scale,background-color] duration-150 ease-out hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/40 active:scale-[0.97]"
            >
              Find a room <ArrowRight className="size-[18px]" />
            </Link>
          </div>
        </section>
      </main>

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
  const end = start + target.getBoundingClientRect().top - 16;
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
    <div className="mt-1 flex w-full max-w-2xl items-center gap-3 rounded-xl bg-background p-1.5 text-left text-foreground shadow-[0_8px_30px_-12px_rgba(0,0,0,0.45)] md:p-2">
      <p className="min-w-0 flex-1 px-3 text-sm text-muted-foreground">
        Universities will be listed here soon.
      </p>
      <Link
        to="/search"
        className="flex h-10 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground outline-none transition-[scale,background-color] duration-150 ease-out hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97] md:h-11 md:px-8"
      >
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
      <Link
        to="/search"
        className="mt-1 inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-primary px-6 font-semibold text-primary-foreground outline-none transition-[scale,background-color] duration-150 ease-out hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-white active:scale-[0.97]"
      >
        Find a room <ArrowRight className="size-[18px]" />
      </Link>
    );
  }

  return (
    <form
      ref={boxRef}
      onSubmit={submit}
      role="search"
      className="relative mt-1 flex w-full max-w-2xl gap-2 rounded-xl bg-background p-1.5 text-left text-foreground shadow-[0_8px_30px_-12px_rgba(0,0,0,0.45)] has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-primary/60 md:p-2"
    >
      <label className="flex min-w-0 flex-1 items-center rounded-md px-3">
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
          className="h-10 w-full min-w-0 bg-transparent text-base outline-none md:h-11 md:cursor-pointer md:text-sm"
        />
      </label>
      <button
        type="submit"
        className="flex h-10 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground outline-none transition-[scale,background-color] duration-150 ease-out hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97] md:h-11 md:px-10"
      >
        <Search className="size-4 md:hidden" /> <span className="max-md:sr-only">Search</span>
      </button>

      <UniversityPicker open={picker} onOpenChange={setPicker} initialQuery={query} onPick={go} />

      {isMobile && open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Universities"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border bg-background p-1.5 text-foreground shadow-soft origin-top animate-in fade-in zoom-in-95 duration-150 ease-out"
        >
          {!ready ? (
            <li className="px-3 py-3 text-sm text-muted-foreground">Loading universities…</li>
          ) : matches.length === 0 ? (
            <li className="text-pretty px-3 py-3 text-sm text-muted-foreground">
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
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${index === active ? "bg-muted" : ""}`}
              >
                <UniversityMark university={uni} size="chip" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{uni.name}</span>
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
    <p className="-mt-2 text-left text-sm font-semibold [text-shadow:0_1px_8px_rgba(0,0,0,0.45)]">
      Continue your search:{" "}
      <Link
        to="/search"
        search={{ university: recent.universityId }}
        className="-my-2 inline-flex min-h-10 items-center rounded-sm underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-white"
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
    <section className="mx-auto max-w-7xl px-5 pt-8 sm:px-12 md:pt-12">
      <h2 className="flex items-center gap-2 text-base font-semibold md:text-lg">
        <History className="size-[18px] text-muted-foreground md:size-5" /> Continue where you left
        off
      </h2>
      {/* Same card as the search results (live, so a home taken down shows as no longer listed). */}
      <div className="mt-3 grid gap-x-5 sm:grid-cols-2 md:mt-4 lg:grid-cols-4">
        <div className="w-[64%] max-w-[260px] sm:w-auto sm:max-w-none">
          <HomeCard card={homeCard(home)} />
        </div>
      </div>
    </section>
  );
}
