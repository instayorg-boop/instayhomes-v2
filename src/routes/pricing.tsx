import { canonical } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarDays,
  Check,
  Lock,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Users,
} from "@/components/icons";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { AccessComparison, AccessReassurance } from "@/components/access-explainer";
import { PlanCard, PlanFeatureIcon } from "@/components/plan-card";
import { RentCurrencyControl } from "@/components/rent-currency";
import { button } from "@/components/calm-ui";
import {
  FaqList,
  FindRoomButton,
  PageHero,
  PagePanel,
  PhotoCta,
  sectionTitle,
} from "@/components/page-bits";
import { AirtelLogo, MtnLogo, ZamtelLogo } from "@/components/payment-logos";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhyPayLink } from "@/components/why-pay-link";
import { intlBilling, plans, usePlanPrices } from "@/lib/plus";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    links: [canonical("/pricing")],
    meta: [
      { title: "Pricing | Instay Homes" },
      {
        name: "description",
        content:
          "Browse student accommodation for free. Pay once from K199 with mobile money, then chat with every checked landlord and view rooms with no viewing or agent fees. Nothing renews.",
      },
      { property: "og:title", content: "Pricing | Instay Homes" },
      {
        property: "og:description",
        content:
          "Compare Self-service, Assisted and International access. Viewings and direct landlord chats cost nothing extra after access is paid.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:image",
        content:
          "https://images.unsplash.com/photo-1779896412124-9d2711feda0c?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
      },
      {
        name: "twitter:image",
        content:
          "https://images.unsplash.com/photo-1779896412124-9d2711feda0c?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
      },
    ],
  }),
  component: PricingPage,
});

// Pricing-page copy. The plan names and prices still come from `plans`, so admin price changes show.
const featuredId = "self-service";
const billing = "One payment · 30 days · never renews";

/** What a street agent typically charges per gate, used for the savings example only. */
const AGENT_VIEWING_FEE = 150;
const EXAMPLE_VIEWINGS = 4;

const cardCopy = {
  "self-service": {
    badge: "Most popular for students",
    blurb: "Search on your own and talk to landlords directly on WhatsApp.",
    cta: "Get 30-day access",
    features: [
      "Direct WhatsApp chats with every checked landlord",
      "Exact locations and directions to every home",
      "Unlimited in-person viewings, no gate fees",
      "A ready-written first message to each landlord",
      "Money-back Promise on every home you contact",
    ],
  },
  assisted: {
    badge: "Concierge support",
    blurb: "For students arriving from another city, or parents who want it handled.",
    cta: "Get Assisted search",
    features: [
      "Everything in Self-service",
      "A named Instay helper on WhatsApp, with you from first search to move-in",
      "Shortlists matched to your campus, budget and room type",
      "We contact landlords and book your viewings for you",
      "Help comparing homes and checking what's fair to pay",
      "Someone to call if a viewing falls through or you hit a dead end",
    ],
  },
  international: {
    badge: "Moving from abroad",
    blurb: "One person looking after you from your first message to your first night.",
    cta: "Talk to our team",
    features: [
      "A dedicated person helps you one-on-one",
      "We shortlist rooms and arrange viewings, with video tours before you fly",
      "Support until the room is secured and the agreement is settled",
      "Airport pick-up and a drop-off at your new home when you arrive",
      "We make sure you're safely settled in before we hand over",
      "Invoiced in USD only once you've picked a place",
    ],
  },
} as const;

const included = [
  {
    icon: WhatsAppIcon,
    title: "Direct landlord chats",
    detail: "Message every checked landlord on WhatsApp for 30 days, as often as you like.",
  },
  {
    icon: CalendarDays,
    title: "Free viewings, always",
    detail: "No K100–K200 at the gate. Inspecting a room never costs extra.",
  },
  {
    icon: MapPin,
    title: "Exact locations",
    detail: "Precise directions and walking or minibus time to your campus.",
  },
  {
    icon: MessageSquareText,
    title: "Intro written for you",
    detail: "Your move-in date and room type go to the owner in one tap.",
  },
  {
    icon: ShieldCheck,
    title: "Money-back Promise",
    detail:
      "Fake, already taken or misrepresented? Tell us within 30 days for your money back or 30 free days.",
  },
  {
    icon: Lock,
    title: "Nothing renews",
    detail: "One mobile money payment. We never charge you again unless you choose to.",
  },
];

const steps = [
  [
    "Pay once with MoMo or Airtel",
    "Approve the prompt with your PIN. Access starts straight away.",
  ],
  ["Chat with landlords on WhatsApp", "Open any home and message the owner directly."],
  ["View the room for free", "Inspect it, then agree rent and deposit with the landlord."],
] as const;

const questions = [
  [
    "How do I pay?",
    "With MTN MoMo or Airtel Money. You get a prompt on your phone, enter your PIN, and Plus starts straight away. International students are invoiced in US dollars once they've chosen a home.",
  ],
  [
    "Does it renew?",
    "No. Plus lasts 30 days from the moment you pay, then simply ends. We never charge you again unless you choose to buy another 30 days.",
  ],
  [
    "What's the difference between Self-service and Assisted?",
    "Both let you chat with every landlord. With Assisted, an Instay Homes helper also shortlists rooms and arranges viewings for you.",
  ],
  [
    "Why do students pay and not landlords?",
    "Landlords list for free, so more of them list and you get more rooms to choose from. Your payment goes to Instay Homes Limited, a company registered with PACRA, never to a person's number. It pays for the team that checks every landlord before they list, takes down homes that break our rules, and answers you on WhatsApp.",
  ],
  [
    "What if a home is fake, taken or its details are wrong?",
    "Tell us within your 30 days if a home you contacted is fake, already taken or materially different from its listing. For price differences, include the amount listed and what the landlord quoted. Routine price updates, or changes made afterwards, do not automatically qualify. We usually review within 24 hours. If we confirm a covered issue, choose your Plus payment back or 30 free days.",
  ],
  [
    "Do I pay rent through Instay Homes?",
    "No. Rent and deposit are agreed between you and the landlord. Always view the room before you pay anything.",
  ],
] as const;

function PricingPage() {
  usePlanPrices();
  const self = plans.find((plan) => plan.id === featuredId) ?? plans[0];
  const agentTotal = AGENT_VIEWING_FEE * EXAMPLE_VIEWINGS;
  const saved = agentTotal - self.amount;
  return (
    <div className="min-h-svh bg-page pb-16 text-foreground md:pb-0">
      <SiteHeader />
      <main>
        <PagePanel className="pb-4 sm:pb-6">
          <section className="border-b px-4 pb-6 pt-8 text-center sm:px-6 sm:pb-8 sm:pt-12">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-tint px-3 py-1 text-xs font-medium text-primary">
              <ShieldCheck className="size-3.5" aria-hidden />
              Registered with PACRA · Checked landlords
            </p>
            <h1 className="type-page mx-auto mt-3 max-w-2xl text-balance sm:text-4xl">
              One flat pass. Free viewings. Zero agent fees.
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-pretty text-muted-foreground">
              Stop paying street agents at every gate. Browse for free, pay once with mobile money,
              view as many rooms as you like, and pay rent directly to the landlord.
            </p>
          </section>

          <section
            aria-label="What a street agent costs"
            className="mx-auto max-w-6xl px-4 pt-6 sm:px-6"
          >
            <div className="grid overflow-hidden rounded-2xl border bg-card md:grid-cols-[1fr_1fr_auto]">
              <div className="p-4 sm:p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  Street agents, for example
                </p>
                <p className="type-stat mt-1 text-destructive">K{agentTotal}+</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {EXAMPLE_VIEWINGS} viewings at about K{AGENT_VIEWING_FEE} a gate, before any
                  commission.
                </p>
              </div>
              <div className="border-t bg-tint p-4 sm:p-5 md:border-l md:border-t-0">
                <p className="text-xs font-medium text-primary">Instay access pass</p>
                <p className="type-stat mt-1 text-primary">{self.price} once</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Every viewing is K0 and agent fees are K0, however many homes you visit.
                </p>
              </div>
              <div className="flex items-center border-t px-4 py-3 text-sm font-medium md:border-l md:border-t-0 md:px-6">
                {saved > 0
                  ? `You keep over K${Math.floor(saved / 100) * 100} in this example`
                  : "Viewings stay free"}
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Agent charges vary, often K100–K200 per viewing. This is an example, not a quote.
            </p>
          </section>

          <section aria-label="Plans" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
            <div className="mb-3 flex justify-end">
              <RentCurrencyControl helperText="Only ZMW plans are converted; International is priced in USD." />
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {plans.map((plan) => {
                const featured = plan.id === featuredId;
                const intl = plan.id === "international";
                const copy = cardCopy[plan.id];
                return (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    badge={featured ? "recommended" : intl ? "international" : "standard"}
                    badgeLabel={copy.badge}
                    highlight={featured}
                    price={plan.price}
                    billing={intl ? intlBilling : billing}
                    action={
                      <Link
                        to="/plans"
                        search={{ plan: plan.id, from: "/pricing" }}
                        className={`${featured ? button.primary : button.outline} mt-4 w-full`}
                      >
                        {intl ? copy.cta : `${copy.cta} (${plan.price})`}
                      </Link>
                    }
                    features={
                      <>
                        <p className="mt-3 text-pretty text-sm text-muted-foreground">
                          {copy.blurb}
                        </p>
                        <ul className="mt-4 flex-1 space-y-2.5 border-t pt-4 text-left">
                          {copy.features.map((feature) => (
                            <li key={feature} className="flex items-start gap-2.5 text-sm">
                              <span
                                className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-success/15 text-success"
                                aria-hidden
                              >
                                <Check className="size-3" strokeWidth={3} />
                              </span>
                              {feature}
                            </li>
                          ))}
                        </ul>
                      </>
                    }
                    footer={
                      intl ? "No payment until you choose" : "Covered by our Money-back Promise"
                    }
                  />
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <MtnLogo className="size-6" />
                <AirtelLogo className="size-6" />
                <ZamtelLogo className="size-6" />
              </span>
              <span>One-time prompt to your phone. No bank card. Never auto-renews.</span>
            </div>
            <p className="mt-1 text-center text-xs text-muted-foreground">
              USD estimates are for comparison only. Self-service and Assisted are paid in ZMW;
              International is priced in USD.
            </p>
          </section>

          <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
            <h2 className={sectionTitle}>From payment to viewing</h2>
            <ol className="mt-3 grid gap-3 sm:grid-cols-3">
              {steps.map(([title, detail], index) => (
                <li key={title} className="rounded-2xl border bg-card p-4">
                  <span className="flex size-7 items-center justify-center rounded-full bg-tint text-xs font-medium tabular-nums text-primary">
                    {index + 1}
                  </span>
                  <h3 className="type-title mt-3">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
            <h2 className={sectionTitle}>What your {self.price} unlocks</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {included.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex gap-3 rounded-2xl border bg-card p-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-tint text-primary">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span>
                    <span className="type-title block">{title}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">
              Always free: searching, photos and prices, saving homes and our renting guides.
            </p>
          </section>

          <div className="mx-auto max-w-6xl px-4 sm:px-6 mt-5">
            <AccessReassurance className="max-w-2xl text-sm" />
            <p className="mt-1 text-sm">
              <WhyPayLink label="Why you pay before you visit" />
            </p>
            <AccessComparison />
          </div>

          <section className="mx-auto max-w-6xl px-4 sm:px-6 mt-8">
            <h2 className={sectionTitle}>Questions about pricing</h2>
            <FaqList
              className="mt-3"
              items={questions.map(([q, a]) => ({
                id: q,
                q,
                a:
                  q === "Why do students pay and not landlords?" ? (
                    <>
                      {a} <WhyPayLink label="Read why you pay before you visit" />
                    </>
                  ) : (
                    a
                  ),
              }))}
            />
          </section>

          <PhotoCta
            photo="https://images.unsplash.com/photo-1779896412124-9d2711feda0c?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="A student smiling while chatting at a table"
            title="You only pay when you're ready to talk to a landlord."
            sub="Searching, browsing and saving homes are always free. You only pay when you want to chat."
          >
            <FindRoomButton />
          </PhotoCta>
        </PagePanel>
      </main>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 p-3 backdrop-blur md:hidden">
        <Link
          to="/plans"
          search={{ plan: featuredId, from: "/pricing" }}
          className={`${button.primary} w-full`}
        >
          Get 30-day access ({self.price})
        </Link>
      </div>
      <SiteFooter />
    </div>
  );
}
