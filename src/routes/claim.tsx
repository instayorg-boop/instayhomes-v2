import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, LogIn, ShieldCheck } from "@/components/icons";
import { usePostHog } from "@posthog/react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { button, input, link as inlineLink } from "@/components/calm-ui";
import { ClaimCard } from "@/components/claim-status";
import { teamChatLink } from "@/components/contact-landlord";
import { RenewButton } from "@/components/plus-status";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PageHero, PagePanel, TickList } from "@/components/page-bits";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import {
  addClaim,
  problemLabel,
  useClaims,
  useContacted,
  type Claim,
  type ClaimOutcome,
  type ClaimProblem,
} from "@/lib/activity";
import { homeById, useCatalog } from "@/lib/homes";
import {
  rememberedMomoNumber,
  shortDate,
  teamReplyTime,
  usePlusStatus,
  useSignedInUser,
} from "@/lib/plus";

// Money-back Promise: within the 30 days of Plus, a student can report a fake, taken or materially
// misrepresented home. Routine price updates or changes made afterwards do not automatically
// qualify. Requests are saved to the database (server function, signed-in users only).
type ClaimSearch = { home?: string | undefined };

export const Route = createFileRoute("/claim")({
  validateSearch: (search: Record<string, unknown>): ClaimSearch => ({
    home: typeof search["home"] === "string" ? search["home"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Ask for a refund or credit | Money-back Promise | Instay Homes" },
      {
        name: "description",
        content:
          "Ask Instay Homes to review a listing and request a refund or credit under the Money-back Promise.",
      },
      {
        property: "og:title",
        content: "Ask for a refund or credit | Money-back Promise | Instay Homes",
      },
      {
        property: "og:description",
        content:
          "Ask Instay Homes to review a listing and request a refund or credit under the Money-back Promise.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClaimPage,
});

const teamChat = teamChatLink("Hi Instay Homes, I need help with the Money-back Promise.");
const OTHER = "__other";

function ClaimPage() {
  const search = Route.useSearch();
  const { user, loading } = useSignedInUser();
  const status = usePlusStatus();
  const claims = useClaims();
  const [sent, setSent] = useState<Claim | null>(null);

  let content: ReactNode;
  if (loading) {
    content = (
      // Skeletons wait 120ms so a fast load doesn't flash them.
      <div
        className="mx-auto max-w-6xl space-y-3 px-4 py-5 animate-in fade-in-0 fill-mode-backwards delay-[120ms] sm:px-6"
        aria-busy="true"
        aria-label="Loading"
      >
        <div className="h-7 w-64 animate-pulse rounded-md bg-muted" />
        <div className="h-24 max-w-[960px] animate-pulse rounded-2xl bg-muted" />
        <div className="h-24 max-w-[960px] animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  } else if (!user) {
    content = (
      <Gate
        title="Log in to ask for a refund or credit"
        text="The Money-back Promise is tied to your Plus payment, so we need to know it's you."
        action={
          <Link
            to="/login"
            search={{ from: `/claim${search.home ? `?home=${search.home}` : ""}` }}
            className={button.primary}
          >
            <LogIn className="size-4" /> Log in
          </Link>
        }
      />
    );
  } else if (sent) {
    content = <Received claim={sent} />;
  } else if (status.state === "none") {
    content = (
      <Gate
        title="The Money-back Promise comes with Plus"
        text="It covers the homes you contact during your 30 days of Plus. You haven't paid for Plus, so there's nothing to refund. If a home looks wrong, report it from its page and our team will check it."
        action={<RenewButton status={status} from="/claim" />}
      />
    );
  } else if (status.state === "ended") {
    content = (
      <Gate
        title={`Your cover ended on ${shortDate(status.endsAt)}`}
        text="The Money-back Promise covers the 30 days of your Plus. If something went wrong during that time, our team can still look at it."
        action={
          teamChat ? (
            <a href={teamChat} target="_blank" rel="noreferrer" className={button.primary}>
              <WhatsAppIcon className="size-4" /> Chat with our team
            </a>
          ) : null
        }
      />
    );
  } else {
    const open = claims.filter((c) => c.status === "received" || c.status === "reviewing");
    content = (
      <>
        <PageHero
          title="Ask for a refund or credit"
          sub={`Money-back Promise. You're covered until ${shortDate(status.endsAt)}. For a price difference, include the listed amount and what the landlord quoted. Routine updates don't automatically qualify; we review whether the listing was materially misleading when you contacted them. We usually check within 24 hours.`}
        />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-[960px]">
            {open.length > 0 && (
              <FormRow title={`Your open ${open.length === 1 ? "request" : "requests"}`}>
                <div className="space-y-3">
                  {open.map((c) => (
                    <ClaimCard key={c.reference} claim={c} />
                  ))}
                </div>
              </FormRow>
            )}
            <ClaimForm
              initialHome={search.home}
              defaultPhone={status.record.phone || rememberedMomoNumber()}
              onSent={setSent}
            />
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main className="min-h-[50svh]">{content}</main>
      </PagePanel>
      <SiteFooter />
    </div>
  );
}

/** Title and hint on the left, fields on the right; stacks on small screens. */
function FormRow({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-4 border-b py-6 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8">
      <div>
        <h2 className="type-title">{title}</h2>
        {hint && <p className="mt-1 text-[13px] text-muted-foreground">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Gate({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
        <ShieldCheck className="size-6" aria-hidden />
      </span>
      <p className="mt-3 text-xs text-muted-foreground">Money-back Promise</p>
      <h1 className="type-heading mt-1">{title}</h1>
      <p className="mt-1 max-w-sm text-muted-foreground">{text}</p>
      <div className="mt-4">{action}</div>
      {teamChat && (
        <p className="mt-6 w-full max-w-sm border-t pt-4 text-[13px] text-muted-foreground">
          Questions?{" "}
          <a href={teamChat} target="_blank" rel="noreferrer" className={inlineLink}>
            Chat with our team
          </a>
          , we reply {teamReplyTime}.
        </p>
      )}
    </div>
  );
}

/** A choice card with its own radio mark. */
function Choice({
  name,
  checked,
  onChange,
  children,
  hint,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-[border-color,background-color,scale] duration-150 ease-out active:scale-[0.98] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 ${
        checked ? "border-primary bg-muted" : "hover:border-foreground/25"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      <span
        aria-hidden
        className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${checked ? "border-primary" : "border-foreground/25"}`}
      >
        {checked && <span className="size-2 rounded-full bg-primary" />}
      </span>
      <span className="min-w-0">
        <span className="block font-medium">{children}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

function ClaimForm({
  initialHome,
  defaultPhone,
  onSent,
}: {
  initialHome: string | undefined;
  defaultPhone: string;
  onSent: (claim: Claim) => void;
}) {
  const contacted = useContacted();
  useCatalog([initialHome, ...contacted.map((c) => c.homeId)]);
  // The homes they messaged, plus the one they came from (even if they never messaged it).
  const homeIds = [
    ...new Set([...(initialHome ? [initialHome] : []), ...contacted.map((c) => c.homeId)]),
  ];
  const options = homeIds.flatMap((id) => {
    const home = homeById(id);
    return home ? [home] : [];
  });

  const [homeId, setHomeId] = useState<string | null>(initialHome ?? options[0]?.id ?? null);
  const [otherHome, setOtherHome] = useState("");
  const [problem, setProblem] = useState<ClaimProblem | null>(null);
  const [outcome, setOutcome] = useState<ClaimOutcome>("refund");
  const [phone, setPhone] = useState(defaultPhone);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const posthog = usePostHog();

  useEffect(() => {
    if (!homeId && options[0]) setHomeId(options[0].id);
    else if (!homeId) setHomeId(OTHER);
  }, [homeId, options]);

  const ready =
    Boolean(problem) &&
    (homeId !== OTHER || otherHome.trim()) &&
    details.trim().length > 0 &&
    (outcome === "credit" || phone.trim());

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ready || !problem) return;
    setBusy(true);
    setError(null);
    const home = homeId && homeId !== OTHER ? homeById(homeId) : null;
    void addClaim({
      homeId: home?.id ?? null,
      homeName: home?.title ?? otherHome.trim(),
      problem,
      outcome,
      details: details.trim(),
      phone: phone.trim(),
    }).then((res) => {
      if (res.claim) {
        posthog?.capture("money_back_claim_submitted", {
          home_id: res.claim.homeId,
          problem: res.claim.problem,
          outcome: res.claim.outcome,
          claim_reference: res.claim.reference,
        });
        onSent(res.claim);
        window.scrollTo({ top: 0 });
      } else {
        setError(res.error);
        setBusy(false);
      }
    });
  };

  return (
    <form onSubmit={submit}>
      <FormRow title="Which home?">
        <fieldset className="space-y-2">
          <legend className="sr-only">Which home?</legend>
          {options.map((home) => (
            <Choice
              key={home.id}
              name="home"
              checked={homeId === home.id}
              onChange={() => setHomeId(home.id)}
              hint={`${home.area}, ${home.city} · ${home.landlord.firstName}`}
            >
              {home.title}
            </Choice>
          ))}
          <Choice name="home" checked={homeId === OTHER} onChange={() => setHomeId(OTHER)}>
            {options.length ? "Another home" : "Name the home"}
          </Choice>
          {homeId === OTHER && (
            <input
              autoFocus
              aria-label="Name the home"
              value={otherHome}
              onChange={(event) => setOtherHome(event.target.value)}
              placeholder="Name of the listing, or its area and landlord"
              className={input}
            />
          )}
        </fieldset>
      </FormRow>

      <FormRow title="What happened?">
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">What happened?</legend>
          {(Object.keys(problemLabel) as ClaimProblem[]).map((key) => (
            <Choice
              key={key}
              name="problem"
              checked={problem === key}
              onChange={() => setProblem(key)}
            >
              {problemLabel[key]}
            </Choice>
          ))}
        </fieldset>
      </FormRow>

      <FormRow
        title="Tell us more"
        hint="For price issues, include the listed rent or deposit, the amount quoted and when you contacted the landlord."
      >
        <textarea
          required
          aria-label="Tell us more"
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="What did you find when you got there, or what did the landlord say?"
          className={`${input} h-auto min-h-24 resize-none py-2`}
        />
      </FormRow>

      <FormRow title="What would you like?">
        <fieldset className="space-y-2">
          <legend className="sr-only">What would you like?</legend>
          <Choice
            name="outcome"
            checked={outcome === "refund"}
            onChange={() => setOutcome("refund")}
            hint="Your full Plus payment, back to your mobile money."
          >
            Full refund
          </Choice>
          {outcome === "refund" && (
            <label className="block py-1 font-medium">
              Refund to
              <span className="mt-1.5 flex h-9 items-center rounded-lg border bg-card transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25">
                <span className="border-r px-3 font-normal text-muted-foreground">+260</span>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="97 123 4567"
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-base font-normal tabular-nums outline-none md:text-sm"
                />
              </span>
            </label>
          )}
          <Choice
            name="outcome"
            checked={outcome === "credit"}
            onChange={() => setOutcome("credit")}
            hint="Another 30 days of chats to keep searching, added once we approve."
          >
            30 free days
          </Choice>
        </fieldset>
      </FormRow>

      <div className="flex flex-col gap-3 py-5 sm:flex-row-reverse sm:items-center sm:justify-between">
        <button type="submit" disabled={!ready || busy} className={`${button.primary} max-sm:h-11`}>
          {busy ? "Sending" : "Send request"}
        </button>
        <p className="text-xs text-muted-foreground max-sm:text-center">
          We may message you on WhatsApp for screenshots or receipts.
        </p>
      </div>
      {error && (
        <p role="alert" className="pb-5 text-[13px] text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

function Received({ claim }: { claim: Claim }) {
  return (
    <div
      className="mx-auto flex max-w-lg flex-col items-center px-4 py-10 text-center animate-in fade-in zoom-in-95 duration-200 ease-out"
      aria-live="polite"
    >
      <span className="grid size-12 place-items-center rounded-full bg-success/10 text-success">
        <Check className="size-6" />
      </span>
      <h1 className="type-heading mt-3">We&apos;ve got your request</h1>
      <p className="mt-1 text-muted-foreground">
        Our team will check {claim.homeName} within 2 working days and message you on WhatsApp.
      </p>
      <div className="mt-5 w-full text-left">
        <ClaimCard claim={claim} />
      </div>
      <TickList
        className="mt-5 self-start text-left"
        items={[
          "Don't pay the landlord anything more while we check.",
          "Keep screenshots of your chats and any receipts.",
          "You'll see updates in your account.",
        ]}
      />
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link to="/account" className={button.primary}>
          Go to your account
        </Link>
        {teamChat && (
          <a href={teamChat} target="_blank" rel="noreferrer" className={button.outline}>
            <WhatsAppIcon className="size-4" /> Chat with our team
          </a>
        )}
      </div>
    </div>
  );
}
