import { canonical } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { Check } from "@/components/icons";
import { button } from "@/components/calm-ui";
import { teamChatLink, whatsappButton } from "@/components/contact-landlord";
import { PagePanel, sectionTitle } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppIcon } from "@/components/whatsapp-icon";

export const Route = createFileRoute("/landlords")({
  head: () => ({
    links: [canonical("/landlords")],
    meta: [
      { title: "List your property | Instay Homes" },
      { property: "og:title", content: "List your property | Instay Homes" },
      {
        property: "og:description",
        content:
          "List your hostel, boarding house or student apartment for free. Talk to the Instay Homes team on WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "List your hostel, boarding house or student apartment for free. Talk to the Instay Homes team on WhatsApp.",
      },
    ],
  }),
  component: LandlordsPage,
});

const chatLink = teamChatLink("Hi Instay Homes, I'd like to list my property.");

const steps = [
  { title: "Message us", text: "Tell us where your property is." },
  { title: "Get verified", text: "Show us you own or manage it." },
  { title: "Go live", text: "We help publish your rooms and prices." },
];

function TalkButton() {
  if (!chatLink) return null;
  return (
    <a href={chatLink} target="_blank" rel="noreferrer" className={`${whatsappButton} h-11 px-5`}>
      <WhatsAppIcon className="size-4" /> Message our team
    </a>
  );
}

function LandlordsPage() {
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <main>
        <PagePanel className="pb-4 sm:pb-6">
          <div className="mx-auto max-w-6xl md:px-6 md:pt-6">
            <section
              aria-label="List your property"
              className="relative flex min-h-[480px] flex-col justify-end overflow-hidden text-white md:min-h-[420px] md:rounded-2xl"
            >
              <img
                src="https://ailsausnebzlvikttqkh.supabase.co/storage/v1/object/public/listings/listings/9f11eb3b-9999-4a54-9ddc-3b038fce396e/89214def-5aa0-4912-b541-e5c1cd04466d.jpg"
                alt=""
                className="absolute inset-0 size-full object-cover object-[center_55%] md:rounded-2xl"
                fetchPriority="high"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.2)_0%,rgba(0,0,0,0.08)_24%,rgba(0,0,0,0.34)_52%,rgba(0,0,0,0.88)_100%)] md:rounded-2xl"
              />
              <div className="relative flex max-w-3xl flex-col gap-3 px-4 pb-6 sm:px-6 md:py-8">
                <p className="text-sm font-medium">For property owners and managers</p>
                <h1 className="type-page max-w-2xl text-balance">
                  Put your property in front of students.
                </h1>
                <p className="max-w-xl text-pretty">
                  List your hostel, boarding house or apartment for free. We’ll help you get
                  verified, then students can message you directly.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <TalkButton />
                  <a href="#how-it-works" className={`${button.outline} text-foreground`}>
                    How it works
                  </a>
                </div>
                <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
                  <li className="inline-flex items-center gap-1.5">
                    <Check className="size-4" aria-hidden /> Free to list
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <Check className="size-4" aria-hidden /> Verified landlords
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <Check className="size-4" aria-hidden /> Direct enquiries
                  </li>
                </ul>
              </div>
            </section>
          </div>

          <section
            id="how-it-works"
            className="mx-auto max-w-6xl scroll-mt-[calc(var(--site-header-h,0px)+1rem)] px-4 pt-3 sm:px-6"
          >
            <h2 className={sectionTitle}>Get listed in three steps</h2>
            <ol className="mt-3 grid gap-3 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="flex items-start gap-3 rounded-2xl border bg-card p-4"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tint text-sm font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block font-medium">{step.title}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="mx-auto mt-8 max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col gap-4 rounded-2xl bg-neutral-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <h2 className="type-subtitle">Ready to list your property?</h2>
                <p className="mt-1 text-sm text-white/75">
                  Have your NRC, proof you own or manage the property, and room photos ready.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <TalkButton />
              </div>
            </div>
          </section>
        </PagePanel>
      </main>
      <SiteFooter />
    </div>
  );
}
