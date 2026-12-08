import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Loader2, LogIn, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ClaimCard } from "@/components/claim-status";
import { teamChatLink } from "@/components/contact-landlord";
import { RenewButton } from "@/components/plus-status";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TickList } from "@/components/page-bits";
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

// Money-back Promise: within the 30 days of Plus, a student whose home was fake, already taken
// or not as advertised chooses a full refund or 30 free days. Requests are saved to the
// database (server function, signed-in users only).
type ClaimSearch = { home?: string | undefined };

export const Route = createFileRoute("/claim")({
  validateSearch: (search: Record<string, unknown>): ClaimSearch => ({
    home: typeof search["home"] === "string" ? search["home"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Ask for a refund or credit | Money-back Promise | Instayhomes" },
      {
        name: "description",
        content:
          "Ask Instayhomes to review a listing and request a refund or credit under the Money-back Promise.",
      },
      {
        property: "og:title",
        content: "Ask for a refund or credit | Money-back Promise | Instayhomes",
      },
      {
        property: "og:description",
        content:
          "Ask Instayhomes to review a listing and request a refund or credit under the Money-back Promise.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClaimPage,
});

const press =
  "transition-[scale,background-color,border-color,color,opacity] duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.97]";
const heading =
  "text-[30px] font-medium leading-[1.02] tracking-[-0.05em] text-balance md:text-[44px]";
const field =
  "rounded-xl border-2 bg-background text-base outline-none transition-colors duration-150 ease-out";
const teamChat = teamChatLink("Hi Instayhomes, I need help with the Money-back Promise.");
const OTHER = "__other";

function ClaimPage() {
  const search = Route.useSearch();
  const { user, loading } = useSignedInUser();
  const status = usePlusStatus();
  const claims = useClaims();
  const [sent, setSent] = useState<Claim | null>(null);

  let content: ReactNode;
  if (loading) {
    content = <div className="min-h-[40svh]" aria-busy="true" aria-label="Loading" />;
  } else if (!user) {
    content = (
      <Gate
        title="Log in to ask for a refund or credit"
        text="The Money-back Promise is tied to your Plus payment, so we need to know it's you."
        action={
          <Link
            to="/login"
            search={{ from: `/claim${search.home ? `?home=${search.home}` : ""}` }}
            className={`inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground ${press}`}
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
            <a
              href={teamChat}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-2 rounded-full bg-[#128C4A] px-6 py-3 font-semibold text-white ${press}`}
            >
              <WhatsAppIcon className="size-5" /> Chat with our team
            </a>
          ) : null
        }
      />
    );
  } else {
    const open = claims.filter((c) => c.status === "received" || c.status === "reviewing");
    content = (
      <>
        {open.length > 0 && (
          <div className="mb-8">
            <p className="mb-3 text-sm font-semibold">
              Your open {open.length === 1 ? "request" : "requests"}
            </p>
            <div className="space-y-3">
              {open.map((c) => (
                <ClaimCard key={c.reference} claim={c} />
              ))}
            </div>
          </div>
        )}
        <ClaimForm
          initialHome={search.home}
          coverEnds={status.endsAt}
          defaultPhone={status.record.phone || rememberedMomoNumber()}
          onSent={setSent}
        />
      </>
    );
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-5 pb-10 pt-8 md:pt-14">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <ShieldCheck className="size-4" /> Money-back Promise
        </p>
        {content}
      </main>
      <SiteFooter />
    </div>
  );
}

function Gate({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <div className="mt-3">
      <h1 className={heading}>{title}</h1>
      <p className="mt-3 text-[15px] text-pretty text-muted-foreground md:text-[17px]">{text}</p>
      <div className="mt-7">{action}</div>
      {teamChat && (
        <p className="mt-10 border-t pt-5 text-sm text-muted-foreground">
          Questions?{" "}
          <a
            href={teamChat}
            target="_blank"
            rel="noreferrer"
            className="rounded-sm font-semibold text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Chat with our team
          </a>
          , we reply {teamReplyTime}.
        </p>
      )}
    </div>
  );
}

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
      className={`flex cursor-pointer gap-3 rounded-xl border-2 px-4 py-3.5 transition-[border-color,scale] duration-150 ease-out active:scale-[0.99] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 ${checked ? "border-foreground" : "hover:border-foreground/30"}`}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="mt-1 size-4 shrink-0 accent-primary"
      />
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold">{children}</span>
        {hint && <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

function ClaimForm({
  initialHome,
  coverEnds,
  defaultPhone,
  onSent,
}: {
  initialHome: string | undefined;
  coverEnds: Date;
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
        onSent(res.claim);
        window.scrollTo({ top: 0 });
      } else {
        setError(res.error);
        setBusy(false);
      }
    });
  };

  return (
    <form onSubmit={submit} className="mt-3">
      <h1 className={heading}>Ask for a refund or credit</h1>
      <p className="mt-3 text-[15px] text-pretty text-muted-foreground">
        You're covered until {shortDate(coverEnds)}. Tell us what happened and our team will usually
        check within 24 hours.
      </p>

      <fieldset className="mt-8 space-y-2">
        <legend className="mb-3 text-lg font-medium tracking-[-0.03em]">Which home?</legend>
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
            value={otherHome}
            onChange={(event) => setOtherHome(event.target.value)}
            placeholder="Name of the listing, or its area and landlord"
            className={`h-12 w-full px-4 focus:border-foreground ${field}`}
          />
        )}
      </fieldset>

      <fieldset className="mt-8 space-y-2">
        <legend className="mb-3 text-lg font-medium tracking-[-0.03em]">What happened?</legend>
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

      <label className="mt-8 block">
        <span className="text-lg font-medium tracking-[-0.03em]">Tell us more</span>
        <textarea
          required
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          rows={4}
          placeholder="What did you find when you got there, or what did the landlord say? Dates and amounts help."
          className={`mt-3 w-full px-4 py-3 focus:border-foreground ${field}`}
        />
      </label>

      <fieldset className="mt-8 space-y-2">
        <legend className="mb-3 text-lg font-medium tracking-[-0.03em]">
          What would you like?
        </legend>
        <Choice
          name="outcome"
          checked={outcome === "refund"}
          onChange={() => setOutcome("refund")}
          hint="Your full Plus payment, back to your mobile money."
        >
          Full refund
        </Choice>
        {outcome === "refund" && (
          <label className="block pl-1 text-sm font-semibold">
            Refund to
            <span className={`mt-2 flex h-12 items-center focus-within:border-foreground ${field}`}>
              <span className="border-r-2 px-4 font-normal text-muted-foreground">+260</span>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="97 123 4567"
                className="h-full min-w-0 flex-1 bg-transparent px-4 text-base font-normal tabular-nums outline-none"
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

      <button
        type="submit"
        disabled={!ready || busy}
        className={`mt-8 inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-4 text-base font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40 ${press}`}
      >
        {/* Remounts on each state, so the label morphs in with a slight blur instead of snapping. */}
        <span
          key={busy ? "busy" : "idle"}
          className="inline-flex items-center gap-2 transition-[opacity,filter] duration-200 ease-out starting:opacity-0 starting:blur-[2px]"
        >
          {busy && <Loader2 className="size-5 animate-spin" />} {busy ? "Sending…" : "Send request"}
        </span>
      </button>
      {error && (
        <p role="alert" className="mt-3 text-center text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <p className="mt-3 text-center text-xs text-muted-foreground">
        We may message you on WhatsApp for screenshots or receipts.
      </p>
    </form>
  );
}

function Received({ claim }: { claim: Claim }) {
  return (
    <div className="mt-3 animate-in fade-in zoom-in-95 duration-250 ease-out" aria-live="polite">
      <span className="flex size-14 items-center justify-center rounded-full bg-emerald-600/10 text-emerald-600">
        <Check className="size-7" />
      </span>
      <h1 className={`mt-5 ${heading}`}>We've got your request</h1>
      <p className="mt-3 text-[15px] text-pretty text-muted-foreground">
        Our team will check {claim.homeName} within 2 working days and message you on WhatsApp.
      </p>
      <div className="mt-6">
        <ClaimCard claim={claim} />
      </div>
      <TickList
        className="mt-6"
        items={[
          "Don't pay the landlord anything more while we check.",
          "Keep screenshots of your chats and any receipts.",
          "You'll see updates in your account.",
        ]}
      />
      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        <Link
          to="/account"
          className={`inline-flex flex-1 items-center justify-center rounded-full bg-foreground px-6 py-3.5 font-semibold text-background ${press}`}
        >
          Go to your account
        </Link>
        {teamChat && (
          <a
            href={teamChat}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 px-6 py-3.5 font-semibold ${press}`}
          >
            <WhatsAppIcon className="size-5 text-[#128C4A]" /> Chat with our team
          </a>
        )}
      </div>
    </div>
  );
}
