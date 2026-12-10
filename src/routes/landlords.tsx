import { canonical } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, MessageCircle, UsersRound } from "@/components/icons";
import ctaPhoto from "@/assets/hero-house.webp";
import { button } from "@/components/calm-ui";
import { teamChatLink } from "@/components/contact-landlord";
import {
  PageHero,
  PagePanel,
  PhotoBand,
  PhotoCta,
  pillButton,
  sectionTitle,
  TickList,
} from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { teamReplyTime } from "@/lib/plus";

export const Route = createFileRoute("/landlords")({
  head: () => ({
    links: [canonical("/landlords")],
    meta: [
      { title: "List your property | Instay Homes" },
      { property: "og:title", content: "List your property | Instay Homes" },
      {
        property: "og:description",
        content:
          "List your hostel, boarding house or student apartment on Instay Homes and students near the university message you directly on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "List your hostel, boarding house or student apartment on Instay Homes and students near the university message you directly on WhatsApp.",
      },
    ],
  }),
  component: LandlordsPage,
});

const photo =
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1600&q=80";
const chatLink = teamChatLink("Hi Instay Homes, I'd like to list my property.");

const steps = [
  { title: "Message our team", text: "Tell us about your property on WhatsApp." },
  {
    title: "We check it's yours",
    text: "We check your NRC and proof you own or manage the home, and review the photos. You get a verified badge.",
  },
  {
    title: "We put up your listing, free",
    text: "Photos, rooms, prices and move-in dates. Listing costs you nothing.",
  },
  { title: "Students message you", text: "On WhatsApp, ready to book a viewing." },
];

const reasons = [
  {
    icon: BadgeCheck,
    title: "A verified badge students trust",
    text: "Verified landlords stand out in search.",
  },
  {
    icon: UsersRound,
    title: "Students near your area",
    text: "They search by university, close to you.",
  },
  {
    icon: MessageCircle,
    title: "Free, and direct on WhatsApp",
    text: "Listing costs nothing, and students message you directly.",
  },
];

const needs = [
  "Your NRC",
  "Proof you own or manage the property",
  "To honour the rent, deposit and move-in date you list. Homes confirmed fake or not as shown come down, and dishonest landlords are removed",
  <>
    Photos of each room{" "}
    <span className="text-muted-foreground">(we can help you take good ones)</span>
  </>,
];

function TalkButton() {
  if (!chatLink) return null;
  return (
    <a
      href={chatLink}
      target="_blank"
      rel="noreferrer"
      className={`${pillButton} bg-[#128C4A]! text-white hover:bg-[#0F7A40]!`}
    >
      <WhatsAppIcon className="size-4" /> Talk to our team
    </a>
  );
}

function LandlordsPage() {
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <main>
        <PagePanel className="pb-4 sm:pb-6">
          <PageHero
            title="Rent to students"
            accent="ready to move in."
            sub="List your hostel, boarding house or student apartment. Students near the university message you directly on WhatsApp."
          >
            <TalkButton />
            <a href="#how-it-works" className={button.outline}>
              How it works
            </a>
          </PageHero>

          <PhotoBand photo={photo} alt="A bright student apartment living room" />

          <section
            id="how-it-works"
            className="mx-auto max-w-6xl px-4 sm:px-6 mt-8 scroll-mt-[calc(var(--site-header-h,0px)+1rem)]"
          >
            <h2 className={sectionTitle}>How it works</h2>
            <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, i) => (
                <li key={step.title} className="rounded-2xl border bg-card p-4">
                  <span className="grid size-9 place-items-center rounded-lg bg-tint text-[13px] font-medium tabular-nums text-primary">
                    {i + 1}
                  </span>
                  <p className="type-title mt-3">{step.title}</p>
                  <p className="mt-1 text-pretty text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="mx-auto max-w-6xl px-4 sm:px-6 mt-8 grid gap-3 md:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border bg-card">
              <h2 className="type-title flex min-h-12 items-center border-b px-4 py-2">
                Why list with us
              </h2>
              <ul className="divide-y">
                {reasons.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex items-start gap-3 px-4 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-tint text-primary">
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <span>
                      <span className="block font-medium">{title}</span>
                      <span className="block text-[13px] text-muted-foreground">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border bg-card">
              <h2 className="type-title flex min-h-12 items-center border-b px-4 py-2">
                What you'll need
              </h2>
              <TickList className="px-4 py-3" items={needs} />
            </div>
          </section>

          <PhotoCta
            photo={ctaPhoto}
            alt="A student boarding house in Zambia"
            title="Ready to list your property?"
            sub={`Our team replies on WhatsApp ${teamReplyTime}.`}
          >
            <TalkButton />
          </PhotoCta>
        </PagePanel>
      </main>
      <SiteFooter />
    </div>
  );
}
