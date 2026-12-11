import { canonical } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { teamChatLink } from "@/components/contact-landlord";
import { ChevronRight, Mail, MapPin, Phone } from "@/components/icons";
import { PageHero, PagePanel } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { company, registrationLine } from "@/lib/company";
import { teamReplyTime } from "@/lib/plus";

const description = "Call, WhatsApp or email the Instay Homes team in Lusaka.";

export const Route = createFileRoute("/contact")({
  head: () => ({
    links: [canonical("/contact")],
    meta: [
      { title: "Contact us | Instay Homes" },
      { name: "description", content: description },
      { property: "og:title", content: "Contact us | Instay Homes" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContactPage,
});

const row =
  "group flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted focus-visible:-outline-offset-2! active:bg-muted";

function Details({
  icon,
  tile = "bg-tint text-primary",
  title,
  detail,
}: {
  icon: ReactNode;
  tile?: string;
  title: string;
  detail: string;
}) {
  return (
    <>
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tile}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block text-[13px] tabular-nums text-muted-foreground">{detail}</span>
      </span>
    </>
  );
}

function ContactPage() {
  const chat = teamChatLink("Hi Instay Homes, I have a question.");
  const chevron = (
    <ChevronRight
      aria-hidden
      className="size-4 shrink-0 text-muted-foreground transition-[translate] duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none"
    />
  );
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main>
          <PageHero title="Contact us" sub="Reach the team by WhatsApp, phone or email." />
          <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
            <div className="divide-y overflow-hidden rounded-2xl border bg-card">
              {chat && (
                <a href={chat} target="_blank" rel="noreferrer" className={row}>
                  <Details
                    icon={<WhatsAppIcon className="size-5" />}
                    tile="bg-[#128C4A]/10 text-[#128C4A]"
                    title="Chat on WhatsApp"
                    detail={`${company.phone} · replies ${teamReplyTime}`}
                  />
                  {chevron}
                </a>
              )}
              <a href={`tel:${company.phone.replace(/\s/g, "")}`} className={row}>
                <Details
                  icon={<Phone aria-hidden className="size-5" />}
                  title="Call us"
                  detail={company.phone}
                />
                {chevron}
              </a>
              <a href={`mailto:${company.email}`} className={row}>
                <Details
                  icon={<Mail aria-hidden className="size-5" />}
                  title="Email us"
                  detail={company.email}
                />
                {chevron}
              </a>
              <div className="flex min-h-16 items-center gap-3 px-4 py-3">
                <Details
                  icon={<MapPin aria-hidden className="size-5" />}
                  title="Registered address (not a walk-in office)"
                  detail={company.registeredAddress}
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{company.openingHours}</p>
            <p className="mt-6 text-[13px] text-muted-foreground">
              Looking for a quick answer? The{" "}
              <Link
                to="/help"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                help centre
              </Link>{" "}
              covers payments, viewings and your money-back promise.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">{registrationLine}</p>
          </div>
        </main>
      </PagePanel>
      <SiteFooter />
    </div>
  );
}
