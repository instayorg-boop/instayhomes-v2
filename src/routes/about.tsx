import { createFileRoute, Link } from "@tanstack/react-router";
import { company } from "@/lib/company";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CreditCard,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import bandPhoto from "@/assets/cta-students.webp";
import ctaPhoto from "@/assets/hero-house.webp";
import {
  FindRoomButton,
  PageHero,
  PhotoBand,
  PhotoCta,
  sectionTitle,
} from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { teamReplyTime } from "@/lib/plus";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About us | Instayhomes" },
      { property: "og:title", content: "About us | Instayhomes" },
      {
        property: "og:description",
        content:
          "Instayhomes helps students in Zambia find student accommodation near campus, from verified landlords, with real people on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Instayhomes helps students in Zambia find student accommodation near campus, from verified landlords, with real people on WhatsApp.",
      },
    ],
  }),
  component: AboutPage,
});

const promises = [
  {
    icon: BadgeCheck,
    title: "Verified landlords",
    text: "We check the landlord's NRC and proof they own or manage the home before it goes up.",
  },
  {
    icon: CreditCard,
    title: "One payment, every landlord",
    text: "From K199 for 30 days of WhatsApp chats.",
  },
  {
    icon: ShieldCheck,
    title: "Money-back Promise",
    text: "Fake, taken or not as shown? Tell us within 30 days. Once we've checked, money back or 30 free days.",
  },
  {
    icon: MessageCircle,
    title: "Real people, fast",
    text: `Our team replies on WhatsApp ${teamReplyTime}.`,
  },
];

const linkCard =
  "group flex min-h-14 items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left font-semibold outline-none transition-[border-color,scale] duration-150 ease-out hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.98] motion-reduce:active:scale-100";

function AboutPage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main>
        <PageHero
          title="Real homes near campus."
          accent="Real people on WhatsApp."
          sub="Instayhomes helps students in Zambia find hostels, boarding houses and student apartments from verified landlords. Made in Lusaka."
        />

        <PhotoBand photo={bandPhoto} alt="Four friends laughing at something on a phone" />

        <section className="mx-auto mt-14 grid max-w-6xl gap-5 px-5 sm:px-12 md:mt-24 md:grid-cols-[1fr_1.3fr] md:gap-16">
          <h2 className={sectionTitle}>Why we started</h2>
          {/* PLACEHOLDER: replace with the founders' real story. */}
          <div className="max-w-[62ch] space-y-4 text-base leading-relaxed text-pretty text-foreground/85 md:text-lg">
            <p>
              Most students find a room through WhatsApp groups and Facebook posts: blurry photos,
              prices that change when you call, and deposits paid to people who don't own the room.
            </p>
            <p>
              We started Instayhomes so the search begins with homes that are real. Our team checks
              every landlord, and every listing shows its price and move-in date.
            </p>
          </div>
        </section>

        <section className="mx-auto mt-14 max-w-6xl px-5 sm:px-12 md:mt-24">
          <h2 className={sectionTitle}>What you get</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 md:mt-10 md:grid-cols-4 md:gap-5">
            {promises.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex flex-col rounded-2xl bg-muted p-4 md:p-6">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary md:size-11">
                  <Icon aria-hidden className="size-5" />
                </span>
                <p className="mt-4 text-[15px] font-semibold leading-snug tracking-[-0.02em] text-balance md:mt-6 md:text-lg">
                  {title}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground md:text-[15px]">
                  {text}
                </p>
              </li>
            ))}
          </ul>
          {/* The registration sits on its own line so students can check it for themselves. */}
          <p
            id="registration"
            className="mt-5 flex scroll-mt-6 items-start gap-2.5 rounded-2xl border px-4 py-3.5 text-sm text-muted-foreground md:px-6 md:text-[15px]"
          >
            <Building2 className="mt-0.5 size-4 shrink-0 text-foreground" />
            <span>
              <span className="font-semibold text-foreground">{company.legalName}</span> is
              registered in Zambia with PACRA, company no. {company.registrationNumber}, since{" "}
              {company.incorporated}. Registered address: {company.registeredAddress}.{" "}
              <a
                href={company.certificateImage}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-foreground underline underline-offset-4"
              >
                See our certificate
              </a>
              , scan its QR code, or search our company number on the{" "}
              <a
                href={company.registryUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-foreground underline underline-offset-4"
              >
                PACRA website
              </a>
              .
            </span>
          </p>
        </section>

        <section className="mx-auto mt-14 max-w-6xl px-5 sm:px-12 md:mt-24">
          <h2 className={sectionTitle}>More from us</h2>
          <div className="mt-6 grid gap-3 md:mt-10 md:grid-cols-3">
            <Link to="/help" className={linkCard}>
              Help &amp; contact
              <ArrowRight
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground transition-[translate,color] duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
              />
            </Link>
            <Link to="/blog" className={linkCard}>
              Student guides
              <ArrowRight
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground transition-[translate,color] duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
              />
            </Link>
            <TenantProtectionLink className={`${linkCard} w-full`}>
              Money-back Promise
              <ArrowRight
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground transition-[translate,color] duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
              />
            </TenantProtectionLink>
          </div>
        </section>

        <PhotoCta
          photo={ctaPhoto}
          alt="A student boarding house in Zambia"
          title={
            <>
              Your room is
              <br />
              out there.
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
