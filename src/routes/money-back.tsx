import { canonical } from "@/lib/seo";
import { ArrowRight, ShieldCheck } from "@/components/icons";
import { createFileRoute, Link } from "@tanstack/react-router";
import { button } from "@/components/calm-ui";
import { PageHero, PagePanel } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhyPayLink } from "@/components/why-pay-link";

const description =
  "What Instay Homes' Money-back Promise covers, how price changes are handled, and how to ask us to review a claim.";

export const Route = createFileRoute("/money-back")({
  head: () => ({
    links: [canonical("/money-back")],
    meta: [
      { title: "Money-back Promise | Instay Homes" },
      { name: "description", content: description },
      { property: "og:title", content: "Money-back Promise | Instay Homes" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MoneyBackPage,
});

function MoneyBackPage() {
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main>
          <PageHero
            title="Money-back Promise"
            sub="Full details about what is covered, how we assess price differences, and how to ask for a review."
          >
            <Link to="/claim" className={button.primary}>
              Ask us to review a claim <ArrowRight className="size-4" />
            </Link>
          </PageHero>

          <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
            <div className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
              <div>
                <p className="font-semibold">Included with Self-service and Assisted</p>
                <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                  The promise applies to your Instay Plus payment. It does not cover rent or
                  deposits you pay directly to a landlord.
                </p>
              </div>
            </div>

            <section aria-labelledby="covered-heading" className="border-b py-5">
              <h2 id="covered-heading" className="type-heading">
                What may qualify
              </h2>
              <p className="mt-2 text-muted-foreground">
                Tell us within your 30 days of Plus if a home you contacted:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-muted-foreground">
                <li>was fake or a scam;</li>
                <li>was already taken when you contacted the landlord; or</li>
                <li>was materially different from its listing when you contacted the landlord.</li>
              </ul>
              <p className="mt-3 text-muted-foreground">
                We review each request. A report does not automatically mean a refund is due.
              </p>
            </section>

            <section aria-labelledby="price-heading" className="border-b py-5">
              <h2 id="price-heading" className="type-heading">
                How we handle rent and deposit changes
              </h2>
              <p className="mt-2 text-muted-foreground">
                Landlords set rent and deposits, and may update them over time. A routine price
                update, or a change made after you contacted the landlord, does not automatically
                qualify for a Plus refund.
              </p>
              <p className="mt-3 text-muted-foreground">
                If the rent or deposit quoted when you first contacted the landlord materially
                differed from the listing, report it for review. Include the amount shown, the
                amount quoted, and when you contacted the landlord. We assess whether the listing
                was materially misleading at that time; not every price difference qualifies.
              </p>
              <p className="mt-3 text-muted-foreground">
                Confirm the current rent and deposit with the landlord before paying. Always see the
                room before paying rent or a deposit.
              </p>
            </section>

            <section aria-labelledby="claim-heading" className="border-b py-5">
              <h2 id="claim-heading" className="type-heading">
                How to ask us to review it
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 marker:font-medium">
                <li>
                  Submit a request from the{" "}
                  <Link to="/claim" className="font-medium text-primary underline">
                    claim page
                  </Link>{" "}
                  while your Plus access is active. Sign in with the account used to pay.
                </li>
                <li>
                  Choose the home and explain what happened. For a price difference, include the
                  listed and quoted amounts and when you spoke with the landlord.
                </li>
                <li>Our team usually reviews requests within 24 hours and may contact you.</li>
              </ol>
              <p className="mt-3 text-muted-foreground">
                If your Plus period has ended but the issue happened during it, contact our team
                through the{" "}
                <Link to="/contact" className="font-medium text-primary underline">
                  Contact us
                </Link>{" "}
                page so we can still look into it.
              </p>
            </section>

            <section aria-labelledby="outcome-heading" className="py-5">
              <h2 id="outcome-heading" className="type-heading">
                If we confirm a covered issue
              </h2>
              <p className="mt-2 text-muted-foreground">
                Choose either a refund of your Plus payment to the mobile money number you paid
                from, or 30 free days of Plus access. Rent and deposits are paid to the landlord,
                not Instay Homes, so they are not refunded through this promise.
              </p>
              <Link to="/claim" className={`${button.primary} mt-4`}>
                Ask us to review a claim <ArrowRight className="size-4" />
              </Link>
              <p className="mt-4 text-[13px] text-muted-foreground">
                Wondering why access is paid before a visit?{" "}
                <WhyPayLink label="Why you pay before you visit" />
              </p>
            </section>
          </div>
        </main>
      </PagePanel>
      <SiteFooter />
    </div>
  );
}
