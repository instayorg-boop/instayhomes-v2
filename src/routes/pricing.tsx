import { canonical } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck } from "@/components/icons";
import { AccessComparison, AccessReassurance } from "@/components/access-explainer";
import { PlanCard, PlanFeatureIcon } from "@/components/plan-card";
import { RentCurrencyControl } from "@/components/rent-currency";
import ctaPhoto from "@/assets/hero-house.webp";
import { button } from "@/components/calm-ui";
import {
  FaqList,
  FindRoomButton,
  PageHero,
  PagePanel,
  PhotoBand,
  PhotoCta,
  sectionTitle,
} from "@/components/page-bits";
import { AirtelLogo, MtnLogo, ZamtelLogo } from "@/components/payment-logos";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhyPayLink } from "@/components/why-pay-link";
import { accessPeriod, intlBilling, plans, recommendedPlanId, usePlanPrices } from "@/lib/plus";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    links: [canonical("/pricing")],
    meta: [
      { title: "Pricing | Instay Plus" },
      {
        name: "description",
        content:
          "Browse student accommodation for free. One mobile money payment, from K199, lets you chat with every checked landlord on WhatsApp for 30 days. Nothing renews.",
      },
      { property: "og:title", content: "Pricing | Instay Plus" },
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

const free = [
  "Searching student accommodation near campus",
  "Photos, prices and move-in dates",
  "Saving the homes you like",
  "Guides on renting safely",
];
const withPlus = [
  "Chat with every landlord on WhatsApp",
  "Book viewings directly with landlords",
  "Covered by our Money-back Promise",
];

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
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <main>
        <PagePanel className="pb-4 sm:pb-6">
          <PageHero
            title="A plan for you"
            sub="Browse for free. Pay once with mobile money to chat with every landlord for 30 days. Nothing renews."
          />

          <section aria-label="Plans" className="mx-auto max-w-6xl px-4 sm:px-6 pt-5">
            <div className="mb-3 flex justify-end">
              <RentCurrencyControl helperText="Only ZMW plans are converted; International is priced in USD." />
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {plans.map((plan) => {
                const recommended = plan.id === recommendedPlanId;
                const intl = plan.id === "international";
                return (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    badge={recommended ? "recommended" : intl ? "international" : "standard"}
                    price={plan.price}
                    billing={intl ? intlBilling : accessPeriod}
                    action={
                      <Link
                        to="/plans"
                        search={{ plan: plan.id, from: "/pricing" }}
                        className={`${recommended ? button.primary : button.outline} mt-4 w-full`}
                      >
                        {intl ? "Talk to our team" : `Choose ${plan.name}`}
                      </Link>
                    }
                    features={
                      <ul className="mt-4 flex-1 space-y-3 text-left">
                        {[
                          ...plan.features,
                          ...(intl ? [] : ["Covered by our Money-back Promise"]),
                        ].map((feature) => (
                          <li key={feature} className="flex items-start gap-3 text-sm">
                            <span className="mt-0.5 shrink-0" aria-hidden>
                              {feature.includes("Money-back") ? (
                                <ShieldCheck className="size-4 text-muted-foreground" />
                              ) : (
                                <PlanFeatureIcon feature={feature} />
                              )}
                            </span>
                            {feature}
                          </li>
                        ))}
                      </ul>
                    }
                    footer={intl ? "No payment until you choose" : undefined}
                  />
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-center gap-2 text-[13px] text-muted-foreground">
              <span>Pay with</span>
              <MtnLogo className="size-6" />
              <AirtelLogo className="size-6" />
              <ZamtelLogo className="size-6" />
            </div>
            <p className="mt-1 text-center text-xs text-muted-foreground">
              USD estimates are for comparison only. Self-service and Assisted are paid in ZMW;
              International is priced in USD.
            </p>
          </section>

          <div className="mx-auto max-w-6xl px-4 sm:px-6 mt-5">
            <AccessReassurance className="max-w-2xl text-sm" />
            <p className="mt-1 text-sm">
              <WhyPayLink label="Why you pay before you visit" />
            </p>
            <AccessComparison />
          </div>

          <PhotoBand
            photo="https://images.unsplash.com/photo-1779896412124-9d2711feda0c?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
            alt="A student smiling while chatting at a table"
          >
            <p className="type-page max-w-xl text-balance">
              You only pay when you're ready to talk to a landlord.
            </p>
            <p className="mt-1 max-w-md text-pretty">
              Searching, browsing and saving homes are always free. You only pay when you want to
              chat.
            </p>
          </PhotoBand>

          <section className="mx-auto max-w-6xl px-4 sm:px-6 mt-8">
            <h2 className={sectionTitle}>What you pay for</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <PayList heading="Always free" items={free} value="Free" valueClass="text-success" />
              <PayList
                heading="With Instay Plus"
                items={withPlus}
                value="Plus"
                valueClass="text-primary"
              />
            </div>
          </section>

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
            photo={ctaPhoto}
            alt="A student boarding house in Zambia"
            title="Ready when you are."
          >
            <FindRoomButton />
          </PhotoCta>
        </PagePanel>
      </main>
      <SiteFooter />
    </div>
  );
}

function PayList({
  heading,
  items,
  value,
  valueClass,
}: {
  heading: string;
  items: string[];
  value: string;
  valueClass: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <h3 className="type-title flex min-h-12 items-center border-b px-4 py-2">{heading}</h3>
      <ul className="divide-y">
        {items.map((item) => (
          <li key={item} className="flex justify-between gap-4 px-4 py-3">
            <span>{item}</span>
            <span className={`shrink-0 font-medium ${valueClass}`}>{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
