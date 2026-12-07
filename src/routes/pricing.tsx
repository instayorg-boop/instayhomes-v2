import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { AccessComparison, AccessReassurance } from "@/components/access-explainer";
import bandPhoto from "@/assets/protection-student.webp";
import ctaPhoto from "@/assets/hero-house.webp";
import { FaqList, FindRoomButton, PhotoCta, sectionTitle } from "@/components/page-bits";
import { AirtelLogo, MtnLogo } from "@/components/payment-logos";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { accessPeriod, intlBilling, plans, recommendedPlanId } from "@/lib/plus";

export const Route = createFileRoute("/pricing")({
  head: () => ({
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
  "Chat with every verified landlord on WhatsApp",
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
    "Both let you chat with every landlord. With Assisted, an Instayhomes helper also shortlists rooms and arranges viewings for you.",
  ],
  [
    "Why do students pay and not landlords?",
    "Landlords list for free, so more of them list and you get more rooms to choose from. Your payment goes to Instay Homes Limited, a company registered with PACRA, never to a person's number. It pays for the team that checks every landlord before they list, takes down homes that break our rules, and answers you on WhatsApp.",
  ],
  [
    "What if a listing is fake or not as shown?",
    "Tell us within your 30 days. We usually check within 24 hours. If we confirm it, you choose: your money back or 30 free days.",
  ],
  [
    "Do I pay rent through Instayhomes?",
    "No. Rent and deposit are agreed between you and the landlord. Always view the room before you pay anything.",
  ],
] as const;

function PricingPage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-3xl px-5 pb-10 pt-12 text-center md:pb-16 ">
          <h1 className="mt-4 text-center text-3xl font-medium tracking-tight text-balance sm:text-6xl">
            A plan for you
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[15px] text-pretty text-muted-foreground md:mt-6 md:text-lg">
            Browse for free. Pay once with mobile money to chat with every verified landlord for 30
            days. Nothing renews.
          </p>
        </section>

        <section aria-label="Plans" className="mx-auto max-w-6xl px-5 sm:px-12">
          <div className="grid gap-4 md:grid-cols-3 md:gap-5">
            {plans.map((plan) => {
              const recommended = plan.id === recommendedPlanId;
              const intl = plan.id === "international";
              return (
                <article
                  key={plan.id}
                  className={`flex flex-col rounded-3xl p-6 md:p-8 ${
                    recommended ? "border-2 border-primary bg-primary/[0.04] md:p-[31px]" : "border"
                  }`}
                >
                  <p
                    className={`text-xs font-semibold uppercase tracking-[0.08em] ${
                      recommended
                        ? "text-primary"
                        : intl
                          ? "text-blue-700"
                          : "text-muted-foreground"
                    }`}
                  >
                    {recommended ? "Recommended" : intl ? "Moving from abroad" : "Do it yourself"}
                  </p>
                  <h2 className="mt-4 text-lg font-semibold">{plan.name}</h2>
                  <p
                    className={`mt-1 text-[56px] font-medium leading-none tracking-[-0.05em] tabular-nums md:text-[64px] ${
                      recommended ? "text-primary" : ""
                    }`}
                  >
                    {plan.price}
                    <span className="ml-1.5 align-middle text-xs font-semibold tracking-normal text-muted-foreground">
                      {plan.currency}
                    </span>
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {intl ? intlBilling : accessPeriod}
                  </p>
                  <Link
                    to="/plans"
                    search={{ plan: plan.id, from: "/pricing" }}
                    className={`mt-6 inline-flex min-h-12 items-center justify-center rounded-full px-5 py-3.5 text-[15px] font-semibold transition-[scale,background-color] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.97] ${
                      recommended
                        ? "bg-primary text-primary-foreground hover:bg-primary/90"
                        : intl
                          ? "bg-blue-600 text-white hover:bg-blue-700"
                          : "border border-foreground hover:bg-muted"
                    }`}
                  >
                    {intl ? "Talk to our team" : `Choose ${plan.name}`}
                  </Link>
                  <div aria-hidden className="my-6 h-px bg-border" />
                  <ul className="flex flex-col gap-3.5">
                    {[...plan.features, ...(intl ? [] : ["Covered by our Money-back Promise"])].map(
                      (feature) => (
                        <li key={feature} className="flex gap-3 text-[15px] leading-snug">
                          <Check
                            className="mt-0.5 size-[18px] shrink-0 text-primary"
                            strokeWidth={2.4}
                          />
                          {feature}
                        </li>
                      ),
                    )}
                  </ul>
                </article>
              );
            })}
          </div>
          <div className="mt-6 flex items-center justify-center gap-3 text-sm text-muted-foreground">
            <span>Pay with</span>
            <MtnLogo className="h-[26px] w-[40px]" />
            <AirtelLogo className="h-[26px] w-[40px]" />
          </div>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Prices in Zambian kwacha. International in US dollars.
          </p>
        </section>

        <div className="mx-auto mt-8 max-w-6xl px-5 sm:px-12">
          <AccessReassurance className="max-w-2xl text-sm" />
          <AccessComparison />
        </div>

        <section className="mx-auto mt-14 max-w-7xl sm:px-12 md:mt-28">
          <div className="relative flex min-h-[420px] items-end overflow-hidden text-white md:min-h-[520px] md:rounded-[28px]">
            <img
              src="https://images.unsplash.com/photo-1779896412124-9d2711feda0c?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
              alt="A student smiling while chatting at a table"
              loading="lazy"
              className="absolute inset-0 size-full object-cover object-[center_35%]"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.05)_25%,rgba(0,0,0,0.78)_100%)]"
            />
            <div className="relative flex w-full flex-wrap items-end justify-between gap-4 p-6 md:gap-8 md:p-14">
              <p className="max-w-2xl text-[30px] font-medium leading-[1.02] tracking-[-0.05em] text-balance md:text-[56px]">
                You only pay when you're ready to talk to a landlord.
              </p>
              <p className="max-w-sm text-[15px] font-medium text-pretty text-white/90 md:text-lg">
                Searching, browsing and saving homes are always free. You only pay when you want to
                chat.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto mt-14 max-w-5xl px-5 sm:px-12 md:mt-28">
          <h2 className={`text-center ${sectionTitle}`}>What you pay for</h2>
          <div className="mt-8 grid gap-10 md:mt-12 md:grid-cols-2 md:gap-16">
            <PayList heading="Always free" items={free} value="Free" valueClass="text-[#0F6B3A]" />
            <PayList
              heading="With Instay Plus"
              items={withPlus}
              value="Plus"
              valueClass="text-primary"
            />
          </div>
        </section>

        <section className="mx-auto mt-14 max-w-3xl px-5 sm:px-12 md:mt-28">
          <h2 className={sectionTitle}>Questions about pricing</h2>
          <FaqList className="mt-6 md:mt-10" items={questions.map(([q, a]) => ({ id: q, q, a }))} />
        </section>

        <PhotoCta
          photo={ctaPhoto}
          alt="A student boarding house in Zambia"
          title={
            <>
              Ready when
              <br />
              you are.
            </>
          }
        >
          <FindRoomButton />
        </PhotoCta>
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
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {heading}
      </p>
      <ul className="border-b">
        {items.map((item) => (
          <li
            key={item}
            className="flex justify-between gap-6 border-t py-4 text-[15px] md:py-[18px] md:text-[17px]"
          >
            <span>{item}</span>
            <span className={`shrink-0 font-semibold ${valueClass}`}>{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
