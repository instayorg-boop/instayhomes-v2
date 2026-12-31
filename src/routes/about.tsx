import { canonical } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { company } from "@/lib/company";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CreditCard,
  MessageCircle,
  ShieldCheck,
} from "@/components/icons";
import cultureDayPhoto from "@/assets/about/culture-day.jpg";
import flagPhoto from "@/assets/about/flag.jpg";
import flyersPhoto from "@/assets/about/flyers.jpg";
import jacksonPhoto from "@/assets/about/jackson.jpg";
import marcusPhoto from "@/assets/about/marcus.jpg";
import teamPhoto from "@/assets/about/team.jpg";
import ctaPhoto from "@/assets/hero-house.webp";
import { button, link as inlineLink } from "@/components/calm-ui";
import {
  FindRoomButton,
  PageHero,
  PagePanel,
  PhotoCta,
  sectionTitle,
} from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { planPrice, teamReplyTime } from "@/lib/plus";

export const Route = createFileRoute("/about")({
  head: () => ({
    links: [canonical("/about")],
    meta: [
      { title: "About us | Instay Homes" },
      { property: "og:title", content: "About us | Instay Homes" },
      {
        property: "og:description",
        content:
          "Instay Homes helps students in Zambia find student accommodation near campus, with real people on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Instay Homes helps students in Zambia find student accommodation near campus, with real people on WhatsApp.",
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
    get text() {
      return `From ${planPrice("self-service")} for 30 days of WhatsApp chats.`;
    },
  },
  {
    icon: ShieldCheck,
    title: "Money-back Promise",
    text: "Fake, taken or materially different from its listing? Tell us within 30 days. Routine price updates don't automatically qualify.",
  },
  {
    icon: MessageCircle,
    title: "Real people, fast",
    text: `Our team replies on WhatsApp ${teamReplyTime}.`,
  },
];

const founders = [
  {
    name: "Marcus Chongwani",
    role: "Chief Executive Officer · Software engineer",
    text: "Builds Instay Homes and leads the team.",
    photo: marcusPhoto,
  },
  {
    name: "Jackson Njovu",
    role: "Chief Strategy and Operations Officer",
    text: "Runs strategy and day-to-day operations, and works with our landlords.",
    photo: jacksonPhoto,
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
            sub="Instay Homes helps students in Zambia find hostels, boarding houses and student apartments with landlords you chat with directly. Made in Lusaka."
          />

          {/* The story, one chapter at a time: words on one side, photos on the other. */}
          <Chapter
            title="Why we started"
            photos={[
              {
                src: teamPhoto,
                alt: "Three of the team standing together in Instay Homes T-shirts",
              },
            ]}
          >
            <p>
              Most students find a room through WhatsApp groups and Facebook posts: blurry photos,
              prices that change when you call, and deposits paid to people who don't own the room.
            </p>
            <p>
              We started Instay Homes so the search begins with homes that are real. Our team checks
              every landlord, and every listing shows its price and move-in date.
            </p>
          </Chapter>

          <Chapter
            flip
            title="Out on campus"
            photos={[
              {
                src: flyersPhoto,
                alt: "An Instay Homes flyer held up over an event at Cavendish University",
                caption: "Flyers in hand at Cavendish University",
              },
              {
                src: cultureDayPhoto,
                alt: "Three people with Instay Homes flyers at a campus culture day",
                caption: "Meeting students at a culture day",
              },
            ]}
          >
            <p>
              A website alone doesn't earn anyone's trust. So we go where students are, hand out
              flyers, and listen to how they look for a place to stay.
            </p>
          </Chapter>

          <Chapter
            title="Far from home"
            photos={[
              {
                src: flagPhoto,
                alt: "Four people smiling and holding the flag of the Democratic Republic of the Congo",
              },
            ]}
          >
            <p>
              Many students come to Lusaka from other towns and other countries, and have to find a
              room in a city they don't know yet. We want that first search to feel safe.
            </p>
          </Chapter>

          <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
            <h2 className={sectionTitle}>Who's behind it</h2>
            <ul className="mt-3 grid max-w-3xl gap-3 sm:grid-cols-2">
              {founders.map((person) => (
                <li key={person.name} className="overflow-hidden rounded-2xl border bg-card">
                  <img
                    src={person.photo}
                    alt={person.name}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover"
                  />
                  <div className="p-4">
                    <p className="type-title">{person.name}</p>
                    <p className="mt-0.5 text-[13px] font-medium text-primary">{person.role}</p>
                    <p className="mt-1 text-pretty text-[13px] text-muted-foreground">
                      {person.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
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
            <Link to="/landlords" className={button.outline}>
              List your property
            </Link>
          </PhotoCta>
        </PagePanel>
      </main>
      <SiteFooter />
    </div>
  );
}

type Photo = { src: string; alt: string; caption?: string };

/** One part of the story. Phones read words then photos; `flip` swaps the sides on wider screens. */
function Chapter({
  title,
  photos,
  flip = false,
  children,
}: {
  title: string;
  photos: Photo[];
  flip?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto mt-10 grid max-w-6xl items-center gap-4 px-4 sm:px-6 md:grid-cols-2 md:gap-10">
      <div className={flip ? "md:order-2" : ""}>
        <h2 className={sectionTitle}>{title}</h2>
        <div className="mt-3 max-w-[52ch] space-y-3 text-pretty">{children}</div>
      </div>
      <div
        className={`grid gap-3 ${photos.length > 1 ? "grid-cols-2" : "w-full max-w-md justify-self-center"}`}
      >
        {photos.map((photo) => (
          <figure key={photo.src}>
            <img
              src={photo.src}
              alt={photo.alt}
              loading="lazy"
              className="aspect-[4/5] w-full rounded-2xl object-cover"
            />
            {photo.caption && (
              <figcaption className="mt-1.5 text-xs text-muted-foreground">
                {photo.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}
