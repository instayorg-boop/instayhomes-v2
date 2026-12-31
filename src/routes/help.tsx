import { canonical } from "@/lib/seo";
import { company } from "@/lib/company";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  GraduationCap,
  Phone,
  ChevronRight,
  CreditCard,
  Flag,
  KeyRound,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "@/components/icons";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from "react";
import { button, filterChip, input } from "@/components/calm-ui";
import { teamChatLink } from "@/components/contact-landlord";
import { PagePanel } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { planPrice, teamReplyTime } from "@/lib/plus";

export const Route = createFileRoute("/help")({
  head: () => ({
    links: [canonical("/help")],
    meta: [
      { title: "Help & contact | Instay Homes" },
      { property: "og:title", content: "Help & contact | Instay Homes" },
      {
        property: "og:description",
        content:
          "Answers about contacting landlords, plans, payments and the Money-back Promise, or chat with the Instay Homes team on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Answers about contacting landlords, plans, payments and the Money-back Promise, or chat with the Instay Homes team on WhatsApp.",
      },
    ],
  }),
  component: HelpPage,
});

// PLACEHOLDER: replace with the real support email and opening hours.

type TopicId =
  "finding" | "landlords" | "payments" | "protection" | "account" | "safety" | "listing";

const topics: {
  id: TopicId;
  title: string;
  text: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  {
    id: "finding",
    title: "Finding a home",
    text: "Universities, availability, rent and deposits",
    icon: GraduationCap,
  },
  {
    id: "landlords",
    title: "Contacting landlords",
    text: "WhatsApp, viewings, move-in",
    icon: WhatsAppIcon,
  },
  {
    id: "payments",
    title: "Plans and payments",
    text: "Mobile money, receipts, promo codes",
    icon: CreditCard,
  },
  {
    id: "protection",
    title: "Money-back Promise and refunds",
    text: "What's covered and how to claim",
    icon: ShieldCheck,
  },
  { id: "account", title: "Your account", text: "Logging in, email, your plan", icon: UserRound },
  {
    id: "safety",
    title: "Safety and reporting",
    text: "Scams, wrong listings, bad experiences",
    icon: Flag,
  },
  {
    id: "listing",
    title: "For landlords",
    text: "Listing a property, getting verified",
    icon: KeyRound,
  },
];

type Faq = {
  id: string;
  topic: TopicId;
  q: string;
  a: string;
  popular?: boolean;
  offerChat?: boolean;
  /** A page with the full story, shown as a link under the answer. */
  link?: { to: "/why-we-charge" | "/universities" | "/money-back"; label: string };
};

const faqs: Faq[] = [
  {
    id: "why-pay-first",
    topic: "payments",
    q: "Why do I pay before I can see a room?",
    a: "Browsing is free. You pay once, from your own phone, only when you want to contact landlords. The payment pays for checking landlords, taking down fake or taken listings and a team that answers you, and it unlocks 30 days of free chats and viewings with every landlord. Rent and the deposit go to the landlord, only after you've seen the room.",
    popular: true,
    link: { to: "/why-we-charge", label: "Why you pay before you visit" },
  },
  {
    id: "universities",
    topic: "finding",
    q: "Which universities do you cover?",
    a: "Every university with homes on Instay Homes has its own page, with the homes closest to its campuses. If yours isn't listed yet, tell our team on WhatsApp so we know where students need rooms.",
    popular: true,
    link: { to: "/universities", label: "See the universities we cover" },
  },
  {
    id: "still-available",
    topic: "finding",
    q: "Is the room still available?",
    a: "Each listing shows whether a room is available now or from a later date, and how many beds are left. Landlords keep this up to date, so confirm when you message them. If a home you contacted was already taken, the Money-back Promise may apply.",
    link: { to: "/money-back", label: "What the Money-back Promise covers" },
  },
  {
    id: "distance-safety",
    topic: "finding",
    q: "How far is it from campus, and is it safe?",
    a: "Each listing shows its distance from the nearest campus, with a rough walking or driving time. Visit before you pay anything, ideally at the time of day you'd walk to class, and ask the landlord about gates, guards and lighting. Homes with a blue tick are from a landlord we've checked.",
  },
  {
    id: "whats-included",
    topic: "finding",
    q: "What's included in the rent, like water, power and Wi-Fi?",
    a: "Each listing shows what the landlord says is included, in its features and its note on bills. It varies from home to home, so confirm with the landlord before you agree.",
  },
  {
    id: "rent-deposit",
    topic: "finding",
    q: "How do rent and the deposit work?",
    a: "Listings show the rent per bed per month and the deposit for each room. You pay both straight to the landlord, never through Instay Homes, and only after you've seen the room. Ask the landlord for a receipt and a written agreement.",
  },
  {
    id: "parent-pay",
    topic: "payments",
    q: "Can a parent or guardian pay or look on my behalf?",
    a: "Yes. Anyone can browse homes for free. To pay, enter the parent's or guardian's mobile money number on the payment page: they approve the prompt on their own phone, and the access goes to the account that's signed in. On the Assisted plan, an Instay Homes helper can shortlist rooms and arrange viewings too.",
  },
  {
    id: "no-room-30-days",
    topic: "payments",
    q: "What if I don't find a room in 30 days?",
    a: "Your access simply ends and nothing is charged again. You can keep browsing and saving homes for free, and pay for another 30 days only if you choose to. If a home you contacted was fake, taken or materially different from its listing, the Money-back Promise can give you 30 free days.",
  },
  {
    id: "contact-landlord",
    topic: "landlords",
    q: "How do I contact a landlord?",
    a: 'Open a listing and tap "Chat with landlord". With Instay Plus, WhatsApp opens with a message ready to send, so you can book a viewing straight away.',
    popular: true,
  },
  {
    id: "viewing",
    topic: "landlords",
    q: "Can I see a home before I pay rent?",
    a: "Yes, and you always should. Visit in person or ask for a live video walk-through before you pay any rent or deposit. On the Assisted plan, an Instay Homes helper arranges viewings for you.",
  },
  {
    id: "refund",
    topic: "protection",
    q: "Can I get a refund?",
    a: "If a home you contacted is fake, already taken or materially different from its listing, tell us within your 30 days. For price differences, include the amount listed and what the landlord quoted. Routine price updates, or changes made afterwards, do not automatically qualify; we review whether the listing was materially misleading when you contacted them. We usually review within 24 hours. If we confirm a covered issue, choose your Plus payment back to the number you paid from or 30 free days.",
    popular: true,
    offerChat: true,
  },
  {
    id: "protection-cover",
    topic: "protection",
    q: "What does the Money-back Promise cover?",
    a: "Your Plus payment may be refunded, or you can choose 30 free days, if the home you contacted is fake, already taken or materially different from its listing. For price differences, include the listed amount and what the landlord quoted; routine updates or changes made afterwards do not automatically qualify. The promise covers Self-service and Assisted plans, not rent or deposits paid to a landlord. Report other listing issues and we will review them.",
  },
  {
    id: "payment-failed",
    topic: "payments",
    q: "My payment didn't go through. What now?",
    a: "Check that you approved the prompt on your phone and had enough balance. If a payment fails, no money is taken, so you can try again. If money left your account but you don't have access, message us with the number you paid from.",
    popular: true,
    offerChat: true,
  },
  {
    id: "plans",
    topic: "payments",
    q: "What's the difference between the plans?",
    get a() {
      return `Self-service (${planPrice("self-service")}) lets you message every landlord for 30 days. Assisted (${planPrice("assisted")}) adds an Instay Homes helper who shortlists rooms and arranges viewings for you. International ($50) is for students moving from abroad: talk to our team first, and you're invoiced once you've chosen a home.`;
    },
    popular: true,
  },
  {
    id: "pay-how",
    topic: "payments",
    q: "How do I pay?",
    a: "With Airtel Money, MTN MoMo or Zamtel Kwacha. Enter your number on the payment page and approve the prompt on your phone.",
  },
  {
    id: "promo",
    topic: "payments",
    q: "Can I use a promo code?",
    a: 'Yes. Tap "Have a promo code?" on the payment page. The discount shows before you pay.',
  },
  {
    id: "password",
    topic: "account",
    q: "Do I need a password?",
    a: "Yes. Sign up with your name, email and a password. After that you only need your email and password. If you forget it, message our team.",
  },
  {
    id: "plan-length",
    topic: "account",
    q: "How long does my plan last?",
    a: "30 days from when you pay. You can message as many landlords as you like in that time.",
  },
  {
    id: "report",
    topic: "safety",
    q: "How do I report a listing?",
    a: "Message our team on WhatsApp with the name of the listing and what's wrong. We review every report and take listings down when they break our rules.",
    offerChat: true,
  },
  {
    id: "checks",
    topic: "safety",
    q: "How do you check landlords?",
    a: "Before a home goes live, we check the landlord's NRC and proof they own or manage it, and review the photos. Landlords who pass these checks get a blue tick, so only homes with the tick are from a verified landlord.",
  },
  {
    id: "list-property",
    topic: "listing",
    q: "How do I list my property?",
    a: "Message our team on WhatsApp. We'll confirm you own the home, then help you put up your listing with photos, price and move-in dates.",
    offerChat: true,
  },
];

const suggestions = [
  { label: "Get a refund", query: "refund" },
  { label: "Payment didn't go through", query: "payment" },
  { label: "Report a listing", query: "report" },
  { label: "Change my plan", query: "plans" },
];

type TopicItem = {
  id: TopicId | null;
  title: string;
  text: string;
  icon: ComponentType<{ className?: string }>;
};

/** The sidebar list: "Popular questions" first, then every topic. */
const sideItems: TopicItem[] = [
  {
    id: null,
    title: "Popular questions",
    text: "The questions students ask most.",
    icon: Sparkles,
  },
  ...topics,
];

type Option =
  | { kind: "faq"; faq: Faq }
  | { kind: "search"; label: string; query: string }
  | { kind: "topic"; topic: TopicItem };

const optionKey = (o: Option) =>
  o.kind === "faq" ? o.faq.id : o.kind === "topic" ? `topic-${o.topic.id ?? "popular"}` : o.label;

const groupLabel: Record<Option["kind"], string> = {
  search: "Popular searches",
  topic: "Browse topics",
  faq: "Questions",
};

/** Bolds the parts of a question that match what was typed. */
function MatchText({ text, query }: { text: string; query: string }) {
  const words = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length === 0) return <>{text}</>;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-transparent font-semibold text-foreground">
            {part}
          </mark>
        ) : (
          <span key={i} className="text-muted-foreground">
            {part}
          </span>
        ),
      )}
    </>
  );
}

// Layout, like documentation: a short search header, then topics down the left (chips on phones)
// and the chosen topic's answers in full on the right, so nothing has to be opened one by one.
function HelpPage() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<TopicId | null>(null);
  const answersRef = useRef<HTMLElement>(null);

  const search = query.trim();
  const results = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length > 0)
      return faqs.filter((faq) =>
        words.every((w) => `${faq.q} ${faq.a}`.toLowerCase().includes(w)),
      );
    if (topic) return faqs.filter((faq) => faq.topic === topic);
    return faqs.filter((faq) => faq.popular);
  }, [search, topic]);

  const current = topics.find((t) => t.id === topic);
  const Icon = search ? Search : (current?.icon ?? Sparkles);
  const heading = search ? `Results for "${search}"` : (current?.title ?? "Popular questions");
  const intro = search
    ? `${results.length} ${results.length === 1 ? "answer" : "answers"}`
    : (current?.text ?? "The questions students ask most.");

  // Bring the answers into view only when they're scrolled off the top, so a click in the
  // sidebar never makes the page jump.
  const showAnswers = () => {
    requestAnimationFrame(() => {
      const el = answersRef.current;
      if (el && el.getBoundingClientRect().top < 0)
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const chooseTopic = (id: TopicId | null) => {
    setQuery("");
    setTopic(id);
    showAnswers();
  };

  // Search-as-you-type dropdown. Empty: popular searches and every topic. Typing: matching
  // questions, then matching topics.
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const options: Option[] = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const topicOptions = (items: TopicItem[]): Option[] =>
      items.map((t) => ({ kind: "topic", topic: t }));
    if (words.length === 0)
      return [
        ...suggestions.map((s): Option => ({ kind: "search", label: s.label, query: s.query })),
        ...topicOptions(sideItems),
      ];
    const inQuestion = faqs.filter((f) => words.every((w) => f.q.toLowerCase().includes(w)));
    const inAnswer = faqs.filter(
      (f) =>
        !inQuestion.includes(f) && words.every((w) => `${f.q} ${f.a}`.toLowerCase().includes(w)),
    );
    const matchingTopics = topics.filter((t) =>
      words.every((w) => `${t.title} ${t.text}`.toLowerCase().includes(w)),
    );
    return [
      ...[...inQuestion, ...inAnswer].slice(0, 6).map((faq): Option => ({ kind: "faq", faq })),
      ...topicOptions(matchingTopics.slice(0, 3)),
    ];
  }, [search]);
  const showList = open && options.length > 0;

  // Keep the highlighted row in view when arrowing through a list that scrolls.
  useEffect(() => {
    if (active >= 0)
      document.getElementById(`help-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (option: Option) => {
    setOpen(false);
    setActive(-1);
    if (option.kind === "topic") {
      inputRef.current?.blur();
      chooseTopic(option.topic.id);
      return;
    }
    if (option.kind === "search") {
      setTopic(null);
      setQuery(option.query);
      showAnswers();
      return;
    }
    // Open the question's topic and glide to its answer.
    inputRef.current?.blur();
    setQuery("");
    setTopic(option.faq.topic);
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        document
          .getElementById(option.faq.id)
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      ),
    );
  };

  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      // Cycles through the options and back to the text box (-1).
      setActive((i) => {
        const next = i + step;
        if (next >= options.length) return -1;
        if (next < -1) return options.length - 1;
        return next;
      });
    } else if (event.key === "Enter") {
      event.preventDefault();
      const chosen = showList ? options[active] : undefined;
      if (chosen) pick(chosen);
      else {
        setOpen(false);
        inputRef.current?.blur();
        showAnswers();
      }
    } else if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  };

  const chooseSuggestion = (value: string) => {
    setTopic(null);
    setQuery((currentQuery) => (currentQuery === value ? "" : value));
    showAnswers();
  };

  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main>
          <div className="border-b px-4 py-4 sm:px-6">
            <div className="mx-auto max-w-[1104px]">
              <h1 className="type-page">How can we help?</h1>
              <p className="mt-1 text-muted-foreground">Find an answer, or chat with our team.</p>

              <div className="relative z-20 mt-3 max-w-xl">
                <label className="relative block">
                  <Search
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground"
                  />
                  <span className="sr-only">Search for an answer</span>
                  {/* A text input, not type="search": the browser's own clear button would sit next to ours. */}
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    role="combobox"
                    aria-expanded={showList}
                    aria-controls="help-suggestions"
                    aria-autocomplete="list"
                    aria-activedescendant={
                      showList && active >= 0 ? `help-option-${active}` : undefined
                    }
                    autoComplete="off"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setOpen(true);
                      setActive(-1);
                      if (event.target.value) setTopic(null);
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setOpen(false)}
                    onKeyDown={onSearchKey}
                    placeholder="Search for an answer"
                    className={`${input} pl-9 pr-10`}
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setQuery("");
                        setActive(-1);
                        inputRef.current?.focus();
                      }}
                      className="absolute right-1 top-1 grid size-7 place-items-center rounded-full text-muted-foreground transition-[background-color,color,scale] duration-150 ease-out hover:bg-muted hover:text-foreground active:scale-[0.97]"
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  )}
                </label>

                {showList && (
                  <ul
                    id="help-suggestions"
                    role="listbox"
                    aria-label={
                      search ? "Matching questions and topics" : "Popular searches and topics"
                    }
                    className="absolute inset-x-0 top-full mt-1.5 max-h-[min(65svh,30rem)] overflow-y-auto overscroll-contain rounded-xl border bg-popover p-1 shadow-lg animate-in fade-in-0 zoom-in-95 duration-150"
                  >
                    {options.map((option, i) => [
                      // A small heading wherever a new group starts.
                      options[i - 1]?.kind !== option.kind && (
                        <li
                          key={`group-${option.kind}`}
                          role="presentation"
                          className={`px-2 py-1.5 text-xs text-muted-foreground ${i > 0 ? "mt-1 border-t pt-2" : ""}`}
                        >
                          {groupLabel[option.kind]}
                        </li>
                      ),
                      <li
                        key={optionKey(option)}
                        id={`help-option-${i}`}
                        role="option"
                        aria-selected={active === i}
                        // mousedown, not click: keeps focus in the box so blur doesn't close the list first.
                        onMouseDown={(event) => {
                          event.preventDefault();
                          pick(option);
                        }}
                        onMouseEnter={() => setActive(i)}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 ${active === i ? "bg-muted" : ""}`}
                      >
                        {option.kind === "topic" ? (
                          <option.topic.icon className="size-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        {option.kind === "topic" ? (
                          <span className="min-w-0 flex-1 truncate font-medium">
                            <MatchText text={option.topic.title} query={search} />
                          </span>
                        ) : option.kind === "faq" ? (
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">
                              <MatchText text={option.faq.q} query={search} />
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {topics.find((t) => t.id === option.faq.topic)?.title}
                            </span>
                          </span>
                        ) : (
                          <span className="min-w-0 flex-1 truncate font-medium">
                            {option.label}
                          </span>
                        )}
                      </li>,
                    ])}
                  </ul>
                )}
              </div>

              {/* Desktop only: below lg the topics are a chip row too, and two rows of look-alike
                  chips that do different things (search vs. switch topic) read as confusing. The
                  popular refund/payment answers are already on the "Popular questions" tab. */}
              <div className="mt-3 hidden flex-wrap gap-2 lg:flex">
                {suggestions.map((s) => {
                  const on = search === s.query;
                  return (
                    <button
                      key={s.label}
                      type="button"
                      aria-pressed={on}
                      onClick={() => chooseSuggestion(s.query)}
                      className={filterChip(on)}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start lg:gap-8">
            <aside className="lg:sticky lg:top-[calc(var(--site-header-h,0px)+1rem)]">
              <p className="hidden px-3.5 pb-1 text-xs font-medium text-muted-foreground lg:block">
                Topics
              </p>
              <nav
                aria-label="Help topics"
                className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0"
              >
                {sideItems.map(({ id, title, icon: ItemIcon }) => {
                  const on = !search && topic === id;
                  return (
                    <button
                      key={id ?? "popular"}
                      type="button"
                      aria-current={on ? "true" : undefined}
                      onClick={() => chooseTopic(id)}
                      className={`flex min-h-8 shrink-0 items-center gap-2.5 rounded-full border px-3 text-[13px] font-medium transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.97] lg:min-h-9 lg:rounded-lg lg:border-0 lg:px-3.5 lg:py-2 lg:text-left lg:text-sm lg:active:scale-[0.98] ${
                        on
                          ? "border-foreground bg-foreground text-background lg:bg-selected lg:font-semibold lg:text-primary"
                          : "bg-card hover:border-foreground/25 lg:bg-transparent lg:text-soft lg:hover:bg-muted lg:hover:text-foreground"
                      }`}
                    >
                      <ItemIcon className="hidden size-5 shrink-0 lg:block" />
                      {title}
                    </button>
                  );
                })}
              </nav>
            </aside>

            <section
              ref={answersRef}
              aria-labelledby="answers-h"
              className="mt-5 scroll-mt-[calc(var(--site-header-h,0px)+1rem)] lg:mt-0"
            >
              <div className="overflow-clip rounded-2xl border bg-card">
                <div className="flex min-h-12 items-center gap-3 border-b px-4 py-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-tint text-primary">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 id="answers-h" className="type-title">
                      {heading}
                    </h2>
                    <p className="text-[13px] tabular-nums text-muted-foreground">{intro}</p>
                  </div>
                </div>

                {results.length > 0 ? (
                  <div className="divide-y">
                    {results.map((faq) => (
                      <article
                        key={faq.id}
                        id={faq.id}
                        className="scroll-mt-[calc(var(--site-header-h,0px)+1rem)] px-4 py-4"
                      >
                        {search && (
                          <p className="mb-1 text-xs font-medium text-primary">
                            {topics.find((t) => t.id === faq.topic)?.title}
                          </p>
                        )}
                        <h3 className="type-subtitle max-w-2xl">{faq.q}</h3>
                        <p className="mt-1.5 max-w-[65ch] leading-6 text-muted-foreground">
                          {faq.a}
                        </p>
                        {faq.link && (
                          <Link
                            to={faq.link.to}
                            className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-md font-medium text-primary underline-offset-4 hover:underline"
                          >
                            {faq.link.label} <ArrowRight className="size-4" />
                          </Link>
                        )}
                        {faq.offerChat &&
                          teamChatLink(`Hi Instay Homes, I have a question: ${faq.q}`) && (
                            <div className="mt-3 flex flex-wrap items-center gap-3">
                              <a
                                href={
                                  teamChatLink(`Hi Instay Homes, I have a question: ${faq.q}`) ??
                                  undefined
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-9 items-center gap-2 rounded-full bg-[#128C4A] px-3.5 font-medium text-white transition-[scale,background-color] duration-150 ease-out hover:bg-[#0F7A40] active:scale-[0.97] motion-reduce:active:scale-100"
                              >
                                <WhatsAppIcon /> Chat with us
                              </a>
                              <span className="text-[13px] text-muted-foreground">
                                Usually replies {teamReplyTime}
                              </span>
                            </div>
                          )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center px-6 py-10 text-center">
                    <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
                      <Search className="size-6" aria-hidden />
                    </span>
                    <p className="mt-3 max-w-sm text-muted-foreground">
                      No answers match "{search}". Try another word, pick a topic, or chat with our
                      team.
                    </p>
                    <button
                      type="button"
                      onClick={() => chooseTopic(null)}
                      className={`${button.outline} mt-4`}
                    >
                      Popular questions
                    </button>
                  </div>
                )}
              </div>

              <ContactCard className="mt-5 max-w-md" />
              <p className="mt-3 max-w-md text-xs text-muted-foreground">
                {company.legalName} · PACRA company no. {company.registrationNumber} ·{" "}
                {company.registeredAddress} ·{" "}
                <a
                  href={company.certificateImage}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  See our certificate
                </a>
              </p>
            </section>
          </div>
        </main>
      </PagePanel>
      <SiteFooter />
    </div>
  );
}

/** "Still need help?": WhatsApp and email, with opening hours. */
function ContactCard({ className = "" }: { className?: string }) {
  const row =
    "group flex min-h-14 items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted focus-visible:-outline-offset-2! active:bg-muted";
  const chevron =
    "size-4 shrink-0 text-muted-foreground transition-[translate] duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none";
  return (
    <div className={className}>
      <p className="type-title">Still need help?</p>
      <div className="mt-2 divide-y overflow-hidden rounded-2xl border bg-card">
        {teamChatLink("Hi Instay Homes, I need some help.") && (
          <a
            href={teamChatLink("Hi Instay Homes, I need some help.") ?? undefined}
            target="_blank"
            rel="noreferrer"
            className={row}
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#128C4A]/10 text-[#128C4A]">
              <WhatsAppIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Chat on WhatsApp</span>
              <span className="block truncate text-[13px] text-muted-foreground">
                Replies {teamReplyTime}
              </span>
            </span>
            <ChevronRight aria-hidden className={chevron} />
          </a>
        )}
        <a href={`tel:${company.phone.replace(/\s/g, "")}`} className={row}>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint text-primary">
            <Phone aria-hidden className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Call us</span>
            <span className="block truncate text-[13px] text-muted-foreground">
              {company.phone}
            </span>
          </span>
          <ChevronRight aria-hidden className={chevron} />
        </a>
        <a href={`mailto:${company.email}`} className={row}>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint text-primary">
            <Mail aria-hidden className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Email us</span>
            <span className="block truncate text-[13px] text-muted-foreground">
              {company.email}
            </span>
          </span>
          <ChevronRight aria-hidden className={chevron} />
        </a>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{company.openingHours}</p>
    </div>
  );
}
