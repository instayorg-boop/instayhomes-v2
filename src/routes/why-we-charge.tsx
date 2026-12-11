import { canonical, faqLd } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ComponentType, ReactNode } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Flag,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
  Users,
} from "@/components/icons";
import { AccessComparison } from "@/components/access-explainer";
import { button } from "@/components/calm-ui";
import { teamChatLink } from "@/components/contact-landlord";
import { FaqList, PagePanel, PageHero, PhotoCta, TickList } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import ctaPhoto from "@/assets/hero-house.webp";
import { company } from "@/lib/company";
import { planById, PLUS_DAYS, teamReplyTime, usePlanPrices } from "@/lib/plus";

const TITLE = "Why you pay before you visit | Instay Homes";
const DESCRIPTION =
  "Why Instay Homes asks for one small mobile money payment before you contact landlords: what it pays for, how it compares with agents, and how the Money-back Promise protects you.";

/** The entry plan's price, kept in step with the admin-set price once it has loaded. */
const entryPrice = () => planById("self-service")?.price ?? "K199";

/** Plain-text answers, shared by the page and the FAQ structured data. */
const questions = (price: string) =>
  [
    [
      `Is the ${price} a viewing fee?`,
      `No. It is one payment for ${PLUS_DAYS} days of direct contact with every landlord on Instay Homes. Viewings are free, chats are free, and there are no agent fees.`,
    ],
    [
      "Why can't I see the landlord's number for free?",
      "The number is what your payment unlocks. It pays for the checks behind every listing, and it means landlords' numbers aren't open to anyone who wants to copy a listing and pass it off as their own.",
    ],
    [
      "What if the room is already taken when I message?",
      `Tell us within your ${PLUS_DAYS} days. If a home you contacted was fake, already taken or materially different from its listing and we confirm it, choose your payment back or ${PLUS_DAYS} free days.`,
    ],
    [
      `What if I don't find a room in ${PLUS_DAYS} days?`,
      `Your access simply ends and nothing is charged again. You can keep browsing and saving homes for free, and pay for another ${PLUS_DAYS} days only if you choose to.`,
    ],
    [
      "Can a parent or guardian pay for me?",
      "Yes. On the payment page, enter the mobile money number of the person paying. They approve the prompt on their own phone, and the access goes to your account.",
    ],
    [
      "Do I pay rent through Instay Homes?",
      "No. You pay rent and the deposit straight to the landlord, and only after you've seen the room. Instay Homes never collects rent.",
    ],
  ] as const;

export const Route = createFileRoute("/why-we-charge")({
  head: () => ({
    links: [canonical("/why-we-charge")],
    scripts: [faqLd(questions(entryPrice()))],
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WhyWeChargePage,
});

// Every figure on this page has a source listed under "Sources". Add none without one.
const sources = [
  {
    label: "Efficacy News, 13 May 2025: UNZA says it has 4,150 bed spaces for 28,000 students",
    href: "https://efficacynews.africa/2025/05/13/unza-students-accuse-management-of-corruption-in-bed-space-allocation/",
  },
  {
    label: "BE FORWARD Homes, 2 December 2024: common rental scams in Zambia",
    href: "https://homes.beforward.jp/blog/how-to-avoid-common-real-estate-scams-in-zambia/",
  },
];

function WhyWeChargePage() {
  usePlanPrices();
  const price = entryPrice();
  const chat = teamChatLink("Hi Instay Homes, I have a question before I pay.");

  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main>
          <PageHero
            title="Why you pay before you visit"
            sub={`Browsing is free. You pay ${price} once, from your own phone, only when you're ready to talk to landlords. Here is what that money does, and how you're protected.`}
          >
            <Link to="/search" className={button.primary}>
              Browse rooms <ArrowRight className="size-4" />
            </Link>
          </PageHero>

          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <Section id="problem" title="The problem we're solving">
              <p className="mt-2 text-muted-foreground">
                Most students have to find a room off campus. The University of Zambia, for example,
                says it has 4,150 bed spaces for about 28,000 students.
                <Cite n={1} />
              </p>
              <p className="mt-3 text-muted-foreground">
                Rooms advertised online are often fake, copied from someone else's post, already
                taken or nothing like the photos. A common trick is a "landlord" who can't show you
                the room but wants a deposit first.
                <Cite n={2} /> Every wasted trip costs transport money and time you need for your
                studies.
              </p>
            </Section>

            <Section id="what-it-pays-for" title="What your payment pays for">
              <ul className="mt-3 space-y-3">
                <Reason icon={BadgeCheck} title="Checking landlords">
                  We check landlords' NRC and proof that they own or manage the home, and we review
                  the photos. Landlords who pass get a blue tick.
                </Reason>
                <Reason icon={Flag} title="Keeping listings honest">
                  We look into every report and take down homes that break our rules, so fewer fake
                  or taken rooms reach you.
                </Reason>
                <Reason icon={MessageCircle} title={`${PLUS_DAYS} days of direct contact`}>
                  Chat with every landlord on WhatsApp as often as you like. Viewings and chats cost
                  nothing extra.
                </Reason>
                <Reason icon={Users} title="A team that answers">
                  Our team replies on WhatsApp, usually {teamReplyTime}, whenever you have a
                  question about a home, an area or a landlord.
                </Reason>
              </ul>
              <p className="mt-4 text-muted-foreground">
                Landlords list for free, so more of them list and you get more rooms to choose from.
                That is why the student pays, and why the price stays low.
              </p>
            </Section>
          </div>

          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="border-b pb-5">
              <AccessComparison className="pb-0" />
              <p className="mt-3 text-muted-foreground">
                Without a checked list, you can spend days travelling between rooms, and some agents
                charge viewing or finder's fees on top. With Instay Homes you pay once and visit as
                many rooms as you like for free.
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <Section id="protection" title="How you're protected">
              <TickList
                className="mt-3"
                items={[
                  <>
                    <span className="font-medium">You pay from your own phone.</span>{" "}
                    <span className="text-muted-foreground">
                      A mobile money prompt arrives on your phone and you approve it with your PIN.
                      You pay {company.legalName} (PACRA no. {company.registrationNumber}), never a
                      person's number, and we never ask for your PIN.
                    </span>
                  </>,
                  <>
                    <span className="font-medium">Rent and deposit go to the landlord.</span>{" "}
                    <span className="text-muted-foreground">
                      You pay them yourself, and only after you've seen the room in person or on a
                      live video call.
                    </span>
                  </>,
                  <>
                    <span className="font-medium">Money-back Promise.</span>{" "}
                    <span className="text-muted-foreground">
                      If a home you contacted is fake, already taken or materially different from
                      its listing, tell us within your {PLUS_DAYS} days. If we confirm it, choose
                      your payment back or {PLUS_DAYS} free days.{" "}
                      <Link
                        to="/money-back"
                        className="font-medium text-primary underline underline-offset-4"
                      >
                        See what's covered
                      </Link>
                    </span>
                  </>,
                  <>
                    <span className="font-medium">Nothing renews.</span>{" "}
                    <span className="text-muted-foreground">
                      Your access lasts {PLUS_DAYS} days and then ends. We never charge you again
                      unless you choose to.
                    </span>
                  </>,
                ]}
              />
            </Section>

            <Section id="with-you" title="We're with you, from search to move-in">
              <p className="mt-2 text-muted-foreground">
                You're not left on your own after you pay. Message us at any step, from your first
                search to the day you move in.
              </p>
              <ul className="mt-3 space-y-3">
                <Reason icon={Smartphone} title="While you search">
                  Ask us about an area, a home or a landlord before you decide.
                </Reason>
                <Reason icon={Users} title="When you want help with viewings">
                  On the Assisted plan, an Instay Homes helper shortlists rooms and arranges
                  viewings for you.
                </Reason>
                <Reason icon={ShieldCheck} title="If something feels wrong">
                  Report the listing and we'll look into it. If it's covered, the Money-back Promise
                  applies.
                </Reason>
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                {chat && (
                  <a
                    href={chat}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-2 rounded-full bg-[#128C4A] px-3.5 text-sm font-medium text-white transition-[scale,background-color] duration-150 ease-out hover:bg-[#0F7A40] active:scale-[0.97] motion-reduce:active:scale-100"
                  >
                    <WhatsAppIcon /> Chat with us
                  </a>
                )}
                <a href={`tel:${company.phone.replace(/\s/g, "")}`} className={button.outline}>
                  <Phone className="size-4" /> {company.phone}
                </a>
                <a href={`mailto:${company.email}`} className={button.outline}>
                  <Mail className="size-4" /> Email us
                </a>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{company.openingHours}</p>
            </Section>

            <section aria-labelledby="questions-heading" className="border-b py-5">
              <h2 id="questions-heading" className="type-heading">
                Questions
              </h2>
              <FaqList
                className="mt-3"
                items={questions(price).map(([q, a]) => ({ id: q, q, a }))}
              />
              <p className="mt-3 text-[13px] text-muted-foreground">
                More answers in the{" "}
                <Link to="/help" className="font-medium text-primary underline underline-offset-4">
                  Help Center
                </Link>
                .
              </p>
            </section>

            <section aria-labelledby="sources-heading" className="py-5">
              <h2 id="sources-heading" className="type-subtitle">
                Sources
              </h2>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-5 text-muted-foreground">
                {sources.map((source) => (
                  <li key={source.href}>
                    <a
                      href={source.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4 hover:text-primary"
                    >
                      {source.label}
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <PhotoCta
            photo={ctaPhoto}
            alt="A student boarding house in Zambia"
            title="Browse for free. Pay only when you're ready."
          >
            <Link to="/search" className={button.primary}>
              Browse rooms <ArrowRight className="size-4" />
            </Link>
          </PhotoCta>
          <div className="h-6" />
        </main>
      </PagePanel>
      <SiteFooter />
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="border-b py-5">
      <h2 id={`${id}-heading`} className="type-heading">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Reason({
  icon: Icon,
  title,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-tint text-primary">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block font-medium">{title}</span>
        <span className="block text-muted-foreground">{children}</span>
      </span>
    </li>
  );
}

/** A small superscript pointing at the Sources list. */
function Cite({ n }: { n: number }) {
  return (
    <sup className="ml-0.5 text-[10px]">
      <a href="#sources-heading" className="text-primary" aria-label={`Source ${n}`}>
        [{n}]
      </a>
    </sup>
  );
}
