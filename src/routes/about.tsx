import { createFileRoute, Link } from "@tanstack/react-router";
import { company } from "@/lib/company";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CreditCard,
  MessageCircle,
  ShieldCheck,
} from "@/components/icons";
import bandPhoto from "@/assets/cta-students.webp";
import ctaPhoto from "@/assets/hero-house.webp";
import { link as inlineLink } from "@/components/calm-ui";
import {
  FindRoomButton,
  PageHero,
  PagePanel,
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
          "Instayhomes helps students in Zambia find student accommodation near campus, with real people on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Instayhomes helps students in Zambia find student accommodation near campus, with real people on WhatsApp.",
      },
    ],
  }),
  component: AboutPage,
});

const promises = [
  {
    icon: BadgeCheck,
    title: "Landlord checks",
    text: "We check the landlord's NRC and proof they own or manage the home. Landlords who pass get a blue tick.",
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
  "group flex min-h-14 items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3 text-left font-medium transition-[border-color,scale] duration-150 ease-out hover:border-primary active:scale-[0.98] motion-reduce:active:scale-100";

const linkArrow =
  "size-4 shrink-0 text-muted-foreground transition-[translate,color] duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none";

function AboutPage() {
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <main>
        <PagePanel className="pb-4 sm:pb-6">
          <PageHero
            title="Real homes near campus."
            accent="Real people on WhatsApp."
            sub="Instayhomes helps students in Zambia find hostels, boarding houses and student apartments with landlords you chat with directly. Made in Lusaka."
          />

          <PhotoBand photo={bandPhoto} alt="Four friends laughing at something on a phone" />

          <section className="mx-auto max-w-6xl px-4 sm:px-6 mt-8 grid gap-4 md:grid-cols-[200px_1fr] md:gap-8">
            <h2 className={sectionTitle}>Why we started</h2>
            {/* PLACEHOLDER: replace with the founders' real story. */}
            <div className="max-w-[62ch] space-y-3 text-pretty">
              <p>
                Most students find a room through WhatsApp groups and Facebook posts: blurry photos,
                prices that change when you call, and deposits paid to people who don't own the
                room.
              </p>
              <p>
                We started Instayhomes so the search begins with homes that are real. Our team
                checks every landlord, and every listing shows its price and move-in date.
              </p>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-4 sm:px-6 mt-8">
            <h2 className={sectionTitle}>What you get</h2>
            <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              {promises.map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-2xl border bg-card p-4">
                  <span className="grid size-9 place-items-center rounded-lg bg-tint text-primary">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <p className="type-title mt-3">{title}</p>
                  <p className="mt-1 text-pretty text-[13px] text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>
            {/* The registration sits on its own line so students can check it for themselves. */}
            <p
              id="registration"
              className="mt-3 flex scroll-mt-[calc(var(--site-header-h,0px)+1rem)] items-start gap-2.5 rounded-lg bg-muted px-3 py-2 text-[13px] text-muted-foreground"
            >
              <Building2 className="mt-0.5 size-4 shrink-0 text-foreground" />
              <span>
                <span className="font-medium text-foreground">{company.legalName}</span> is
                registered in Zambia with PACRA, company no. {company.registrationNumber}, since{" "}
                {company.incorporated}. Registered address: {company.registeredAddress}.{" "}
                <a
                  href={company.certificateImage}
                  target="_blank"
                  rel="noreferrer"
                  className={inlineLink}
                >
                  See our certificate
                </a>
                , scan its QR code, or search our company number on the{" "}
                <a
                  href={company.registryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={inlineLink}
                >
                  PACRA website
                </a>
                .
              </span>
            </p>
          </section>

          <section className="mx-auto max-w-6xl px-4 sm:px-6 mt-8">
            <h2 className={sectionTitle}>More from us</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <Link to="/help" className={linkCard}>
                Help &amp; contact
                <ArrowRight aria-hidden className={linkArrow} />
              </Link>
              <Link to="/blog" className={linkCard}>
                Student guides
                <ArrowRight aria-hidden className={linkArrow} />
              </Link>
              <TenantProtectionLink className={`${linkCard} w-full`}>
                Money-back Promise
                <ArrowRight aria-hidden className={linkArrow} />
              </TenantProtectionLink>
            </div>
          </section>

          <PhotoCta
            photo={ctaPhoto}
            alt="A student boarding house in Zambia"
            title="Your room is out there."
          >
            <FindRoomButton />
          </PhotoCta>
        </PagePanel>
      </main>
      <SiteFooter />
    </div>
  );
}
