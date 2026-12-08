import { company } from "@/lib/company";
import { createFileRoute } from "@tanstack/react-router";
import {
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
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from "react";
import { teamChatLink } from "@/components/contact-landlord";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { teamReplyTime } from "@/lib/plus";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & contact | Instayhomes" },
      { property: "og:title", content: "Help & contact | Instayhomes" },
      {
        property: "og:description",
        content:
          "Answers about contacting landlords, plans, payments and the Money-back Promise, or chat with the Instayhomes team on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Answers about contacting landlords, plans, payments and the Money-back Promise, or chat with the Instayhomes team on WhatsApp.",
      },
    ],
  }),
  component: HelpPage,
});

// PLACEHOLDER: replace with the real support email and opening hours.
const supportEmail = "hello@instayhomes.com";
const openingHours = "Monday to Saturday, 8am to 8pm";

type TopicId = "landlords" | "payments" | "protection" | "account" | "safety" | "listing";

const topics: {
  id: TopicId;
  title: string;
  text: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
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
};

const faqs: Faq[] = [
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
    a: "Yes, and you always should. Visit in person or ask for a live video walk-through before you pay any rent or deposit. On the Assisted plan, an Instayhomes helper arranges viewings for you.",
  },
  {
    id: "refund",
    topic: "protection",
    q: "Can I get a refund?",
    a: "Yes, if a home you contacted turned out fake, already taken or not as shown. Tell us within your 30 days. We usually check within 24 hours and message you on WhatsApp. If we confirm it, you choose: your full payment back to the number you paid from, or 30 free days.",
    popular: true,
    offerChat: true,
  },
  {
    id: "protection-cover",
    topic: "protection",
    q: "What does the Money-back Promise cover?",
    a: "Your plan payment, in three cases: the home you contacted is fake, already taken, or not as shown. It doesn't cover rent or deposits you pay a landlord, which is why we say see it first. Had a problem with a landlord that isn't one of these? Report it. We look into every report and remove landlords who break our rules. It comes with the Self-service and Assisted plans.",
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
    a: "Self-service (K199) lets you message every landlord for 30 days. Assisted (K399) adds an Instayhomes helper who shortlists rooms and arranges viewings for you. International ($50) is for students moving from abroad: talk to our team first, and you're invoiced once you've chosen a home.",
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
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 pb-10 sm:px-12 lg:pb-12">
        <div className="pt-10 text-center md:pt-14">
          <h1 className="text-3xl font-normal tracking-[-0.045em] text-balance sm:text-5xl">
            How can we <span className="text-primary">help?</span>
          </h1>
          <p className="mt-3 text-[15px] text-pretty text-muted-foreground md:text-lg">
            Find an answer, or chat with our team.
          </p>

          <div className="relative z-20 mx-auto mt-6 max-w-xl text-left">
            <label className="flex items-center gap-3 rounded-full bg-muted px-5 py-3.5 transition-shadow duration-150 ease-out focus-within:ring-2 focus-within:ring-foreground">
              <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" />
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
                className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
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
                  className="-my-2 -mr-2 flex size-9 shrink-0 items-center justify-center rounded-full outline-none transition-[background-color,scale] duration-150 ease-out hover:bg-background focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.94]"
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
                className="absolute inset-x-0 top-full mt-2 max-h-[min(65svh,30rem)] overflow-y-auto overscroll-contain rounded-2xl border bg-background py-2 shadow-lg animate-in fade-in-0 slide-in-from-top-1 duration-150"
              >
                {options.map((option, i) => [
                  // A small heading wherever a new group starts.
                  options[i - 1]?.kind !== option.kind && (
                    <li
                      key={`group-${option.kind}`}
                      role="presentation"
                      className={`px-5 pb-1 pt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground ${i > 0 ? "mt-2 border-t pt-3" : ""}`}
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
                    className={`flex cursor-pointer items-center gap-3 px-5 py-2.5 ${active === i ? "bg-muted" : ""}`}
                  >
                    {option.kind === "topic" ? (
                      <option.topic.icon className="size-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    {option.kind === "topic" ? (
                      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                        <MatchText text={option.topic.title} query={search} />
                      </span>
                    ) : option.kind === "faq" ? (
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">
                          <MatchText text={option.faq.q} query={search} />
                        </span>
                        <span className="block truncate text-[13px] text-muted-foreground">
                          {topics.find((t) => t.id === option.faq.topic)?.title}
                        </span>
                      </span>
                    ) : (
                      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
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
          <div className="mt-4 hidden justify-center gap-2 lg:flex">
            {suggestions.map((s) => {
              const on = search === s.query;
              return (
                <button
                  key={s.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => chooseSuggestion(s.query)}
                  className={`min-h-10 shrink-0 rounded-full border px-4 py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.97] ${
                    on
                      ? "border-foreground bg-foreground text-background"
                      : "hover:border-foreground"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 md:mt-10 lg:mt-14 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-16">
          <aside className="lg:sticky lg:top-[calc(var(--site-header-h,0px)+2rem)] lg:transition-[top] lg:duration-300 lg:ease-out">
            <p className="hidden px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:block">
              Topics
            </p>
            <nav
              aria-label="Help topics"
              className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:-mx-12 sm:px-12 lg:mx-0 lg:mt-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {sideItems.map(({ id, title, icon: ItemIcon }) => {
                const on = !search && topic === id;
                return (
                  <button
                    key={id ?? "popular"}
                    type="button"
                    aria-current={on ? "true" : undefined}
                    onClick={() => chooseTopic(id)}
                    className={`flex min-h-10 shrink-0 items-center gap-2.5 rounded-r-full border px-4 py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.97] lg:rounded-r-lg lg:active:scale-[0.98] lg:border-0 lg:px-3 lg:py-2.5 lg:text-left lg:text-[15px] ${
                      on
                        ? "border-foreground bg-foreground text-background lg:bg-primary/10 lg:font-semibold lg:text-primary"
                        : "text-muted-foreground hover:border-foreground hover:text-foreground lg:hover:bg-muted"
                    }`}
                  >
                    <ItemIcon className="hidden size-[18px] shrink-0 lg:block" />
                    {title}
                  </button>
                );
              })}
            </nav>
          </aside>

          <section
            ref={answersRef}
            aria-labelledby="answers-h"
            className="mt-8 scroll-mt-[calc(var(--site-header-h,0px)+1.5rem)] lg:mt-0"
          >
            <div className="flex items-start gap-4 border-b pb-6">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="answers-h"
                  className="text-[24px] font-medium leading-tight tracking-[-0.04em] text-balance md:text-[32px]"
                >
                  {heading}
                </h2>
                <p className="mt-1 text-[15px] tabular-nums text-muted-foreground">{intro}</p>
              </div>
            </div>

            {results.length > 0 ? (
              <div>
                {results.map((faq) => (
                  <article
                    key={faq.id}
                    id={faq.id}
                    className="scroll-mt-[calc(var(--site-header-h,0px)+1.5rem)] border-b py-7 last:border-b-0 md:py-8"
                  >
                    {search && (
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
                        {topics.find((t) => t.id === faq.topic)?.title}
                      </p>
                    )}
                    <h3 className="max-w-2xl text-lg font-semibold leading-snug tracking-[-0.02em] text-balance md:text-xl">
                      {faq.q}
                    </h3>
                    <p className="mt-2 max-w-[65ch] text-[15px] leading-relaxed text-pretty text-muted-foreground md:text-base">
                      {faq.a}
                    </p>
                    {faq.offerChat &&
                      teamChatLink(`Hi Instayhomes, I have a question: ${faq.q}`) && (
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <a
                            href={
                              teamChatLink(`Hi Instayhomes, I have a question: ${faq.q}`) ??
                              undefined
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#128C4A] px-4 py-2.5 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-[scale,background-color] duration-150 ease-out hover:bg-[#0F7A40] active:scale-[0.97] motion-reduce:active:scale-100"
                          >
                            <WhatsAppIcon /> Chat with us
                          </a>
                          <span className="text-sm text-muted-foreground">
                            Usually replies {teamReplyTime}
                          </span>
                        </div>
                      )}
                  </article>
                ))}
              </div>
            ) : (
              <p className="max-w-[65ch] py-7 text-base text-pretty text-muted-foreground">
                No answers match "{search}". Try another word, pick a topic, or chat with our team.
              </p>
            )}

            <ContactCard className="mt-10 max-w-md" />
            <p className="mt-4 max-w-md text-pretty text-sm text-muted-foreground">
              {company.legalName} · PACRA company no. {company.registrationNumber} ·{" "}
              {company.registeredAddress} ·{" "}
              <a
                href={company.certificateImage}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-foreground underline underline-offset-4"
              >
                See our certificate
              </a>
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

/** "Still need help?": WhatsApp and email, with opening hours. */
function ContactCard({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <p className="px-1 text-sm font-semibold">Still need help?</p>
      <div className="mt-3 overflow-hidden rounded-2xl border">
        {teamChatLink("Hi Instayhomes, I need some help.") && (
          <a
            href={teamChatLink("Hi Instayhomes, I need some help.") ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="group flex min-h-14 items-center gap-3 border-b px-4 py-3.5 outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:bg-muted active:bg-muted"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#128C4A]/10 text-[#128C4A]">
              <WhatsAppIcon className="size-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Chat on WhatsApp</span>
              <span className="block truncate text-[13px] text-muted-foreground">
                Replies {teamReplyTime}
              </span>
            </span>
            <ChevronRight
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground transition-[translate,color] duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
            />
          </a>
        )}
        <a
          href={`mailto:${supportEmail}`}
          className="group flex min-h-14 items-center gap-3 px-4 py-3.5 outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:bg-muted active:bg-muted"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
            <Mail aria-hidden className="size-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold">Email us</span>
            <span className="block truncate text-[13px] text-muted-foreground">{supportEmail}</span>
          </span>
          <ChevronRight
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground transition-[translate,color] duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
          />
        </a>
      </div>
      <p className="mt-2 px-1 text-[13px] text-muted-foreground">{openingHours}</p>
    </div>
  );
}
