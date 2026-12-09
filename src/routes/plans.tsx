import { canonical } from "@/lib/seo";
import { company } from "@/lib/company";
import { AccessReassurance } from "@/components/access-explainer";
import { createFileRoute, Link, useBlocker, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CreditCard,
  Globe,
  Loader2,
  Lock,
  Mail,
  MessageSquareText,
  Phone,
  Plus,
  ShieldCheck,
  Smartphone,
  Users,
  WifiOff,
  X,
} from "@/components/icons";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { usePostHog } from "@posthog/react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { EmailSignIn } from "@/components/email-sign-in";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUniversities } from "@/lib/universities";
import { VerifiedIcon } from "@/components/verified-badge";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { teamChatLink, whatsappButton, whatsappLink } from "@/components/contact-landlord";
import {
  discountedPrice,
  accessPeriod,
  intlBilling,
  intlPromise,
  teamReplyTime,
  planById,
  plans,
  checkPromo,
  promoPercent,
  usePromoQuotes,
  recommendedPlanId,
  plusPromise,
  rememberMomoNumber,
  rememberedMomoNumber,
  setPlus,
  syncPlus,
  safeReturnPath,
  shortDate,
  usePlus,
  usePlusStatus,
  useSignedInUser,
  type PlusStatus,
  type Plan,
  type PlanId,
  type PlusUser,
  usePlanPrices,
} from "@/lib/plus";
import { recordContact } from "@/lib/activity";
import { checkPayment, startPayment, wasDeclined, type PaymentView } from "@/lib/payments";
import { getAuthState, signOut } from "@/lib/auth";
import {
  contactMessage,
  formatKwacha,
  homeById,
  placeName,
  useCatalog,
  type Home,
  type Room,
} from "@/lib/homes";
import { useOnline } from "@/components/offline-banner";
import { PaymentGuidance } from "@/components/payment-guidance";
import { contactPlan } from "@/lib/rental-clarity";
import { button, input } from "@/components/calm-ui";
import { cn } from "@/lib/utils";

// One screen: what you're unlocking, the plan (Self-service unless changed), sign-in the first
// time, the mobile money number, Pay. Sign-in happens on this screen, and
// everything lives in the URL, so reloading lands on the same screen with the same plan.
type PlansSearch = {
  from?: string | undefined;
  home?: string | undefined;
  room?: string | undefined;
  plan?: string | undefined;
  view?: "plans" | undefined;
  promo?: string | undefined;
};

const str = (value: unknown) => (typeof value === "string" ? value : undefined);

export const Route = createFileRoute("/plans")({
  validateSearch: (search: Record<string, unknown>): PlansSearch => ({
    from: str(search["from"]),
    home: str(search["home"]),
    room: str(search["room"]),
    plan: str(search["plan"]),
    view: search["view"] === "plans" ? "plans" : undefined,
    promo: str(search["promo"]),
  }),
  head: () => ({
    links: [canonical("/plans")],
    meta: [
      { title: "Instay Plus | Chat with landlords on WhatsApp" },
      {
        name: "description",
        content: "Pay with mobile money to contact landlords directly on WhatsApp.",
      },
      { property: "og:title", content: "Choose your access | Instay Plus" },
      {
        property: "og:description",
        content:
          "Choose your access plan. Direct landlord chats and in-person viewings have no extra agent or viewing fees.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PlansPage,
});

// Button labels that change state (idle → loading → done) remount with a key and morph in with a slight blur.
const morph =
  "transition-[opacity,filter] duration-200 ease-out starting:opacity-0 starting:blur-[2px]";
// Text-sized links and buttons: a taller hit area without moving the layout.
const textButton = "-my-2 rounded-md py-2";
// The one full-width action at the foot of a step: 44px, 15px text.
const submit = "h-11 w-full text-[15px]";
const mainButton = cn(button.primary, submit);
const outlineButton = cn(button.outline, submit);

type Contact = { phone: string; message: string };
type Receipt = { reference: string; plan: Plan; email: string; phone: string };
type NotPaid = "failed" | "declined" | "cancelled";
// The payment's answer decides the page: success, or a page saying why it didn't happen.
type Result = { kind: "paid"; receipt: Receipt } | { kind: NotPaid; plan: Plan; phone: string };
type IntlRequest = {
  reference: string;
  whatsapp: string;
  university: string;
  arriving: string;
  budget: string;
  roomName: string | null;
};

/** Waits for the homes (and the landlord's number) before the page reads a contact from them. */
function PlansPage() {
  usePlanPrices();
  const { home } = Route.useSearch();
  const catalog = useCatalog(home ? [home] : []);
  if (catalog.loading) {
    return <div className="min-h-svh bg-page" aria-busy="true" aria-label="Loading" />;
  }
  return <PlansContent />;
}

function PlansContent() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/plans" });
  const { user, loading: authLoading } = useSignedInUser();
  const currentPlan = usePlus();
  const status = usePlusStatus();
  const returnTo = safeReturnPath(search.from);
  useCatalog();
  // The home they're paying to contact. None when they came straight to the plans.
  const home = homeById(search.home);
  const room = home?.rooms.find((item) => item.id === search.room) ?? null;
  const basePlan = contactPlan(search.plan);
  // An applied promo code lowers the price everywhere on the payment screen.
  usePromoQuotes();
  useEffect(() => {
    if (search.promo) void checkPromo(search.promo);
  }, [search.promo]);
  const promo = promoPercent(search.promo, basePlan.id);
  const plan = {
    ...basePlan,
    price: discountedPrice(basePlan, basePlan.id === "international" ? null : promo),
  } as Plan;
  const contact: Contact = home
    ? { phone: home.landlord.whatsapp, message: contactMessage(home, room) }
    : { phone: "", message: "" };
  const [result, setResult] = useState<Result | null>(null);
  const [intlRequest, setIntlRequest] = useState<IntlRequest | null>(null);
  const posthog = usePostHog();

  // The payment's answer: record how it ended, then show the matching screen.
  const handleResult = (next: Result) => {
    posthog?.capture(next.kind === "paid" ? "payment_succeeded" : "payment_failed", {
      plan_id: next.kind === "paid" ? next.receipt.plan.id : next.plan.id,
      promo_applied: Boolean(promo),
      home_id: home?.id,
      ...(next.kind === "paid" ? {} : { failure_reason: next.kind }),
    });
    setResult(next);
  };

  const setView = (next: {
    plan?: string;
    view?: "plans" | undefined;
    promo?: string | undefined;
  }) =>
    void navigate({
      search: (prev) => ({
        ...prev,
        plan: next.plan ?? prev.plan,
        view: next.view,
        promo: "promo" in next ? next.promo : prev.promo,
      }),
    });

  if (intlRequest) {
    return (
      <Shell returnTo={returnTo}>
        <IntlRequestReceived request={intlRequest} user={user} returnTo={returnTo} />
      </Shell>
    );
  }

  if (result?.kind === "paid") {
    return (
      <Shell returnTo={returnTo}>
        <Paid receipt={result.receipt} contact={contact} home={home} returnTo={returnTo} />
      </Shell>
    );
  }

  if (result) {
    return (
      <Shell returnTo={returnTo}>
        <NotCompleted result={result} returnTo={returnTo} onTryAgain={() => setResult(null)} />
      </Shell>
    );
  }

  // Ending soon goes on to the payment screen, so they can renew early.
  if (currentPlan && status.state === "active") {
    return (
      <Shell returnTo={returnTo}>
        <AlreadySubscribed status={status} contact={contact} returnTo={returnTo} />
      </Shell>
    );
  }

  return (
    <Shell
      returnTo={returnTo}
      onBack={search.view === "plans" ? () => setView({ view: undefined }) : undefined}
    >
      {search.view === "plans" ? (
        <ComparePlans
          current={basePlan}
          promo={search.promo}
          onChoose={(id, code) => setView({ plan: id, view: undefined, promo: code })}
        />
      ) : (
        <PayScreen
          plan={plan}
          home={home}
          room={room}
          status={status}
          user={user}
          authLoading={authLoading}
          returnTo={returnTo}
          promo={promo ? search.promo?.toUpperCase() : undefined}
          onPromo={(code) => setView({ promo: code })}
          onChangePlan={() => setView({ view: "plans" })}
          onSwitchPlan={(id) => setView({ plan: id })}
          onIntlRequest={setIntlRequest}
          onResult={handleResult}
        />
      )}
    </Shell>
  );
}

/* ───────────── the one screen ───────────── */

function PayScreen({
  plan,
  home,
  room,
  status,
  user,
  authLoading,
  returnTo,
  promo,
  onPromo,
  onChangePlan,
  onSwitchPlan,
  onIntlRequest,
  onResult,
}: {
  onSwitchPlan: (id: Plan["id"]) => void;
  onIntlRequest: (request: IntlRequest) => void;
  returnTo: string;
  plan: Plan;
  home: Home | null;
  room: Room | null;
  status: PlusStatus;
  user: PlusUser | null;
  authLoading: boolean;
  promo: string | undefined;
  onPromo: (code: string | undefined) => void;
  onChangePlan: () => void;
  onResult: (result: Result) => void;
}) {
  const [phone, setPhone] = useState("");
  const [remembered, setRemembered] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);
  const [email, setEmail] = useState(user?.email ?? "");
  const [emailOpen, setEmailOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // What the payment is doing right now, so the button can show real progress.
  const [phase, setPhase] = useState<"sending" | "approve" | "confirmed">("sending");
  const [waited, setWaited] = useState(0);
  const resultRef = useRef(onResult);
  resultRef.current = onResult;
  const online = useOnline();
  const posthog = usePostHog();

  // While the phone prompt is open, keep them on this page: in-app links and the back button
  // do nothing, and closing or reloading the tab asks first.
  useBlocker({ shouldBlockFn: () => pending, enableBeforeUnload: () => pending });

  // Fill in what we already know: the last number they paid with, and their account email.
  useEffect(() => {
    const saved = rememberedMomoNumber();
    if (saved) {
      setPhone(saved);
      setRemembered(true);
    }
  }, []);
  useEffect(() => {
    if (user) setEmail((current) => current || user.email);
  }, [user]);

  // Real payment: start it on the server (Lenco sends the prompt to the phone), then watch it.
  // The webhook confirms it and grants access; we also poll, so the page updates within ~2s.
  useEffect(() => {
    if (!pending || !user) return;
    let stop = false;
    setPhase("sending");
    setWaited(0);
    const clock = window.setInterval(() => setWaited((n) => n + 1), 1000);
    const receiptEmail = email || user.email;
    const finish = (result: Result) => {
      if (stop) return;
      stop = true;
      setPending(false);
      resultRef.current(result);
    };
    const handle = async (view: PaymentView) => {
      if (view.status === "succeeded") {
        setPhase("confirmed");
        // Load the access first, so the next screen already has it; then let them see "confirmed".
        await Promise.all([
          syncPlus(getAuthState().user?.id ?? ""),
          new Promise((r) => window.setTimeout(r, 1100)),
        ]);
        finish({
          kind: "paid",
          receipt: { reference: view.reference, plan, email: receiptEmail, phone },
        });
      } else if (view.status === "failed") {
        finish({ kind: wasDeclined(view.reason) ? "declined" : "failed", plan, phone });
      }
    };
    void (async () => {
      let reference: string | null = null;
      try {
        const started = await startPayment({
          plan: plan.id,
          phone,
          email: receiptEmail,
          promo,
        });
        reference = started.reference;
        if (started.status === "pending") setPhase("approve");
        await handle(started);
      } catch {
        return finish({ kind: "failed", plan, phone });
      }
      while (!stop) {
        await new Promise((r) => window.setTimeout(r, 2000));
        if (stop || !navigator.onLine) continue; // offline: keep waiting, Lenco still has the request
        try {
          await handle(await checkPayment(reference));
        } catch {
          // A blip: try again on the next tick.
        }
      }
    })();
    return () => {
      stop = true;
      window.clearInterval(clock);
    };
  }, [pending, attempt, plan, user, email, phone, promo]);

  const isIntl = plan.id === "international";
  const badNumber = networkFor(phone) === "unknown";
  // The plan's price before any promo code, shown struck through when a code is applied.
  const fullPrice = plans.find((option) => option.id === plan.id)?.price ?? plan.price;

  const pay = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // International never pays here (and Enter in its fields must not start a payment).
    if (isIntl) return;
    if (!user || pending || !online) return;
    rememberMomoNumber(phone);
    posthog?.capture("payment_started", {
      plan_id: plan.id,
      promo_applied: Boolean(promo),
      home_id: home?.id,
    });
    setPending(true);
  };

  return (
    <form onSubmit={pay} className="mx-auto max-w-md animate-in fade-in duration-200 ease-out">
      {/* The home they're asking about stays in view, so paying reads as the last step of contacting. */}
      {/* Light grey card, with the same padding and type as "Your plan" below. */}
      {home && (
        <div className="flex items-center gap-3 rounded-2xl border bg-card p-4">
          {/* The room's photo, or the property's main photo when they're asking about the whole home. */}
          <img
            src={room?.images[0]?.src ?? home.photos[0]?.src}
            alt=""
            className="size-14 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">
              {isIntl ? "You're asking about" : "You're getting in touch about"}
            </p>
            <p className="flex min-w-0 items-center gap-1 font-medium">
              <span className="truncate">
                {room ? `${room.shortName} · ${formatKwacha(room.price)}` : home.title}
              </span>
              {home.landlordVerified && <VerifiedIcon className="size-4 shrink-0" />}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {room ? `Per month · ${placeName(home)}` : placeName(home)}
            </p>
          </div>
          <Link to={returnTo} className={cn(button.ghost, "text-primary hover:text-primary")}>
            View
          </Link>
        </div>
      )}

      {!isIntl && <RenewNote status={status} />}
      <h1 className="type-page mt-5">
        {isIntl
          ? "Talk to our team"
          : status.state === "none"
            ? "Get Instay Plus"
            : "Renew Instay Plus"}
      </h1>
      <p className="mt-1 text-muted-foreground">{isIntl ? intlPromise : plusPromise}</p>

      <fieldset disabled={pending} className="contents">
        {/* One row: what it is and what it costs. The features are behind "Change". */}
        <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border bg-card p-4">
          <div className="min-w-0">
            <p className="type-stat">
              {plan.price}
              {fullPrice !== plan.price && (
                <s className="ml-2 align-middle font-sans text-sm font-normal text-muted-foreground">
                  {fullPrice}
                </s>
              )}
              <span className="ml-1 align-middle font-sans text-xs font-medium text-muted-foreground">
                {plan.currency}
              </span>
            </p>
            <h2 className="mt-1 text-[13px] text-muted-foreground">
              {plan.name} · {isIntl ? intlBilling : accessPeriod}
            </h2>
          </div>
          <button
            type="button"
            onClick={onChangePlan}
            className={cn(button.outline, "h-8 px-2.5 text-[13px]")}
          >
            Change
          </button>
        </div>

        {!isIntl && <PayPromo applied={promo} onApply={onPromo} planId={plan.id as PlanId} />}

        {authLoading ? (
          <div className="mt-6 h-[116px]" aria-busy="true" aria-label="Checking your login" />
        ) : !user ? (
          <div className="mt-6">
            <button type="button" onClick={() => setEmailOpen(true)} className={mainButton}>
              <Mail className="size-4" /> Sign up or log in
            </button>
            <p className="mt-3 text-center text-[13px] text-muted-foreground">
              Your plan is saved to your account. You'll stay on this page to pay.
            </p>
          </div>
        ) : isIntl ? (
          <IntlRequestForm
            room={room}
            user={user}
            onSwitchToLocal={() => onSwitchPlan(recommendedPlanId)}
            onSent={onIntlRequest}
          />
        ) : (
          <div className="mt-6 animate-in fade-in slide-in-from-bottom-1 duration-250 ease-out">
            <label className="block font-medium">
              Mobile money number
              <span
                className={`mt-1.5 flex h-9 items-center overflow-hidden rounded-lg border bg-card transition-[border-color,box-shadow] duration-150 ease-out focus-within:ring-2 ${badNumber ? "border-destructive focus-within:ring-destructive/25" : "hover:border-foreground/25 focus-within:border-primary focus-within:ring-primary/25"}`}
              >
                <span className="flex h-full items-center border-r px-3 font-normal tabular-nums text-muted-foreground">
                  +260
                </span>
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  pattern="0?[0-9 ]{9,11}"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setRemembered(false);
                  }}
                  placeholder="97 123 4567"
                  aria-invalid={badNumber || undefined}
                  aria-describedby="momo-hint"
                  className="h-full min-w-0 flex-1 bg-transparent px-3 text-base font-normal tabular-nums outline-none! placeholder:text-muted-foreground/70 disabled:opacity-50 md:text-sm"
                />
              </span>
            </label>
            <p id="momo-hint" className="mt-1.5 text-xs text-muted-foreground">
              <NetworkHint phone={phone} remembered={remembered} />
            </p>

            <div className="mt-4 text-[13px] text-muted-foreground">
              {editingEmail ? (
                <label className="block text-sm font-medium text-foreground">
                  Email for your receipt
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={`${input} mt-1.5 font-normal`}
                  />
                </label>
              ) : (
                <p>
                  Receipt goes to <span className="font-medium text-foreground">{email}</span>{" "}
                  <button
                    type="button"
                    onClick={() => setEditingEmail(true)}
                    className={`font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50 ${textButton}`}
                  >
                    Change
                  </button>
                </p>
              )}
            </div>
          </div>
        )}
      </fieldset>

      <SignInSheet open={emailOpen} onOpenChange={setEmailOpen} />

      {user && !isIntl && (
        <>
          <div className="mt-5">
            {/* The button is the waiting state: no separate "check your phone" page. */}
            <button
              type="submit"
              aria-busy={pending}
              disabled={!online && !pending}
              className={cn(
                mainButton,
                "relative overflow-hidden disabled:pointer-events-auto disabled:cursor-not-allowed",
                pending && "cursor-progress bg-primary-strong",
              )}
            >
              {pending && online && (
                <span
                  className="absolute inset-y-0 left-0 w-1/3 animate-[pay-sweep_1.4s_ease-in-out_infinite] bg-white/15"
                  aria-hidden
                />
              )}
              <span
                key={!online ? "offline" : pending ? "pending" : "idle"}
                className={`relative inline-flex items-center gap-2 tabular-nums ${morph}`}
              >
                {!online ? (
                  <WifiOff className="size-4" />
                ) : pending && phase === "confirmed" ? (
                  <Check className="size-4" />
                ) : pending ? (
                  <Smartphone className="size-4 animate-pulse" />
                ) : (
                  <Lock className="size-4" />
                )}
                {!online
                  ? pending
                    ? "Connection lost"
                    : "You're offline"
                  : pending
                    ? phase === "sending"
                      ? "Sending the request…"
                      : phase === "confirmed"
                        ? "Payment confirmed"
                        : `Check your phone to approve ${plan.price}`
                    : `Pay ${plan.price}`}
              </span>
            </button>
            {pending && online && <PayProgress phase={phase} waited={waited} />}
            {pending && !online && (
              <div
                role="status"
                className="mt-3 rounded-lg bg-warning/10 px-3 py-2 text-left text-[13px] animate-in fade-in duration-200"
              >
                <p className="font-medium text-foreground">Your connection dropped</p>
                <p className="mt-0.5 text-muted-foreground">
                  If you approve on your phone, the payment still goes through. Keep this page open:
                  we'll confirm as soon as you're back online. You won't be charged twice.
                </p>
              </div>
            )}
            <p aria-live="polite" className="mt-2 text-center text-xs text-muted-foreground">
              {!online && !pending ? (
                "Connect to the internet to pay. Nothing has been charged."
              ) : pending ? (
                <>
                  Stay on this page until you've approved.{" "}
                  <button
                    type="button"
                    onClick={() => setAttempt((count) => count + 1)}
                    className={`font-medium text-primary underline-offset-4 hover:underline ${textButton}`}
                  >
                    Send prompt again
                  </button>
                  {" · "}
                  <button
                    type="button"
                    onClick={() => {
                      setPending(false);
                      onResult({ kind: "cancelled", plan, phone });
                    }}
                    className={`font-medium text-primary underline-offset-4 hover:underline ${textButton}`}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                // PLACEHOLDER legal wording: confirm with a lawyer that this can replace a checkbox.
                "By paying you agree to the Instay Plus terms."
              )}
            </p>
          </div>

          {pending && <PaymentGuidance price={plan.price} phone={phone} />}

          <div className="mt-5 border-t pt-4 text-center text-xs text-muted-foreground">
            <TenantProtectionLink className="inline-flex min-h-9 items-center gap-1.5 rounded-md text-[13px] font-medium text-foreground underline decoration-dotted underline-offset-4 hover:text-primary hover:decoration-solid">
              <ShieldCheck className="size-4 text-success" /> Money-back Promise
            </TenantProtectionLink>
            <p className="text-pretty leading-5">
              You pay Instay Homes Limited (PACRA no. {company.registrationNumber}). We never ask
              for your PIN.
            </p>
            <AccessReassurance className="mt-2" />
          </div>
        </>
      )}
    </form>
  );
}

/* ───────────── "Change" → compare plans ───────────── */

function featureIcon(feature: string) {
  const f = feature.toLowerCase();
  if (f.includes("contact") || f.includes("whatsapp"))
    return <WhatsAppIcon className="size-4 text-[#128C4A]" />;
  if (f.includes("helper")) return <Users className="size-4 text-muted-foreground" />;
  if (f.includes("viewing")) return <CalendarDays className="size-4 text-muted-foreground" />;
  if (f.includes("abroad")) return <Globe className="size-4 text-muted-foreground" />;
  if (f.includes("dollar")) return <CreditCard className="size-4 text-muted-foreground" />;
  return <MessageSquareText className="size-4 text-muted-foreground" />;
}

/** The page behind "Change": the plans stacked on phones, side by side on desktop. */
function ComparePlans({
  current,
  promo,
  onChoose,
}: {
  current: Plan;
  promo: string | undefined;
  onChoose: (id: Plan["id"], promo: string | undefined) => void;
}) {
  // One promo code for the page: applying it on any card applies to all plans.
  usePromoQuotes();
  const [applied, setApplied] = useState<string | undefined>(undefined);
  useEffect(() => {
    // A code from the link counts once the server has confirmed it.
    if (promo && !applied && promoPercent(promo)) setApplied(promo.toUpperCase());
  }, [promo, applied]);
  const percent = promoPercent(applied);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-250 ease-out">
      <h1 className="type-page text-center">A plan for you</h1>
      <p className="mx-auto mt-1 max-w-xl text-center text-muted-foreground">{plusPromise}</p>
      {percent && (
        <p className="mx-auto mt-3 w-fit rounded-md border border-success/30 bg-success/10 px-1.5 py-0.5 text-xs font-medium text-success animate-in fade-in duration-200">
          {applied} applied: {Math.round(percent)}% off
        </p>
      )}

      <div className="mx-auto mt-5 grid max-w-md gap-3 lg:max-w-none lg:grid-cols-3 lg:items-stretch">
        {plans.map((option) => {
          const recommended = option.id === recommendedPlanId;
          const intl = option.id === "international";
          const selected = option.id === current.id;
          const price = discountedPrice(
            option,
            intl ? null : promoPercent(applied, option.id as PlanId),
          );
          return (
            <article
              key={option.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-card text-center ${
                selected ? "border-primary" : ""
              }`}
            >
              {recommended ? (
                <p className="border-b bg-tint py-1.5 text-xs font-medium text-primary">
                  Recommended
                </p>
              ) : intl ? (
                <p className="border-b bg-info/10 py-1.5 text-xs font-medium text-info">
                  For students moving from abroad
                </p>
              ) : (
                // Same height as the band, so names and prices line up across the row on desktop.
                <p className="invisible hidden border-b py-1.5 text-xs lg:block" aria-hidden>
                  Recommended
                </p>
              )}
              <div className="flex flex-1 flex-col px-4 pb-2 pt-4">
                <h2 className="type-title">{option.name}</h2>
                <p className="type-stat mt-2">
                  {price}
                  {percent && !intl && (
                    <s className="ml-2 align-middle font-sans text-sm font-normal text-muted-foreground">
                      {option.price}
                    </s>
                  )}
                  <span className="ml-1 align-middle font-sans text-xs font-medium text-muted-foreground">
                    {option.currency}
                  </span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {intl ? intlBilling : accessPeriod}
                </p>
                <button
                  type="button"
                  onClick={() => onChoose(option.id, applied)}
                  className={cn(recommended ? button.primary : button.outline, "mt-4 w-full")}
                >
                  {intl
                    ? "Talk to our team"
                    : selected
                      ? `Keep ${option.name}`
                      : `Choose ${option.name}`}
                </button>
                <ul className="mt-4 flex-1 space-y-3 text-left">
                  {option.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 shrink-0">{featureIcon(feature)}</span> {feature}
                    </li>
                  ))}
                  {/* International is invoiced in USD after choosing, so the mobile-money refund in the Terms doesn't apply yet. */}
                  {!intl && (
                    <li className="flex items-start gap-3 text-sm">
                      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{" "}
                      Covered by our Money-back Promise
                    </li>
                  )}
                </ul>
              </div>
              {intl ? (
                <div className="mt-4 border-t px-4 py-3 text-[13px] text-muted-foreground">
                  No payment until you choose
                </div>
              ) : (
                <PromoCode applied={applied} onApply={setApplied} />
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function PromoCode({
  applied,
  onApply,
}: {
  applied: string | undefined;
  onApply: (code: string | undefined) => void;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  if (applied) {
    return (
      <div className="mt-4 flex items-center justify-center gap-2 border-t px-4 py-3 text-[13px]">
        <Check className="size-4 text-success" /> <span className="font-medium">{applied}</span>
        <button
          type="button"
          onClick={() => onApply(undefined)}
          className={`text-muted-foreground underline underline-offset-4 transition-colors duration-150 hover:text-foreground ${textButton}`}
        >
          Remove
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 flex w-full items-center justify-center gap-1.5 border-t px-4 py-3 text-[13px] font-medium transition-colors duration-150 ease-out hover:bg-muted focus-visible:-outline-offset-2!"
      >
        <Plus className="size-4" /> Add promo code
      </button>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setChecking(true);
        void checkPromo(code).then((ok) => {
          setChecking(false);
          if (ok) {
            onApply(code.trim().toUpperCase());
            setError(false);
          } else setError(true);
        });
      }}
      className="mt-4 border-t px-4 py-3 text-left animate-in fade-in duration-200"
    >
      <div className="flex gap-2">
        <input
          autoFocus
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setError(false);
          }}
          aria-label="Promo code"
          aria-invalid={error}
          placeholder="Promo code"
          autoCapitalize="characters"
          className={`${input} min-w-0 flex-1 uppercase placeholder:normal-case aria-invalid:border-destructive ${error ? "animate-[shake_0.3s_ease-in-out]" : ""}`}
        />
        <button type="submit" disabled={checking} className={button.outline}>
          {checking ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && (
        <p className="mt-2 text-xs text-destructive">
          That code isn't valid. Check the spelling and try again.
        </p>
      )}
    </form>
  );
}

/* ───────────── paid → straight into WhatsApp ───────────── */

function Paid({
  receipt,
  contact,
  home,
  returnTo,
}: {
  receipt: Receipt;
  contact: Contact;
  home: Home | null;
  returnTo: string;
}) {
  const link = whatsappLink(contact);
  const onWhatsApp = Boolean(contact.phone);

  useEffect(() => {
    if (home) recordContact(home.id);
  }, [home]);

  // Open the chat in this tab (not a pop-up, so the browser allows it). The listing replaces
  // this page in history, so "back" from WhatsApp returns to the room, not to the payment.
  // A landlord without WhatsApp gets their number shown instead.
  useEffect(() => {
    if (!onWhatsApp) return;
    const timer = window.setTimeout(() => {
      window.history.replaceState(null, "", returnTo);
      window.location.assign(link);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [link, returnTo, onWhatsApp]);

  return (
    <div
      className="mx-auto max-w-md py-5 text-center animate-in fade-in zoom-in-95 duration-250 ease-out"
      aria-live="polite"
    >
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-success/10 text-success">
        <Check className="size-6" />
      </span>
      <h1 className="type-page mt-4">Payment received</h1>
      {onWhatsApp ? (
        <p className="mt-1 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Opening WhatsApp…
        </p>
      ) : home ? (
        <p className="mt-1 text-muted-foreground">
          {home.landlord.firstName} takes calls, not WhatsApp. Call to arrange a viewing.
        </p>
      ) : (
        <p className="mt-1 text-muted-foreground">
          You can now contact landlords. Open a home to get in touch.
        </p>
      )}
      <p className="mt-5 text-[13px] tabular-nums text-muted-foreground">
        {receipt.plan.price} from +260 {receipt.phone} · Ref {receipt.reference}
        <br />
        Receipt sent to {receipt.email}
      </p>
      {onWhatsApp ? (
        <a href={link} className={cn(whatsappButton, "mt-6", submit)}>
          <WhatsAppIcon className="size-4" /> Open WhatsApp
        </a>
      ) : home ? (
        <a
          href={`tel:${home.landlord.phone.replace(/\s/g, "")}`}
          className={cn(mainButton, "mt-6")}
        >
          <Phone className="size-4" /> Call {home.landlord.phone}
        </a>
      ) : null}
      <Link to={returnTo} className={cn(outlineButton, "mt-2")}>
        Back to the listing
      </Link>
    </div>
  );
}

/** Above the payment form when Plus is ending or has ended. */
function RenewNote({ status }: { status: PlusStatus }) {
  if (status.state !== "ending" && status.state !== "ended") return null;
  return (
    <p
      className={`mt-4 rounded-lg px-3 py-2 text-[13px] ${status.state === "ending" ? "bg-warning/10" : "bg-muted"}`}
    >
      <span className="font-medium">
        {status.state === "ending"
          ? `Your Plus ends on ${shortDate(status.endsAt)}.`
          : `Your Plus ended on ${shortDate(status.endsAt)}.`}
      </span>{" "}
      <span className="text-muted-foreground">
        {status.state === "ending"
          ? "Renew now and the new 30 days start when these end."
          : "Renew to chat with landlords again."}
      </span>
    </p>
  );
}

/* ───────────── didn't go through → say why, and offer the way back ───────────── */

const notPaidCopy: Record<NotPaid, { title: string; body: string }> = {
  failed: {
    title: "Payment didn't go through",
    body: "Your mobile money provider didn't complete the payment. This usually means the balance was too low or the network timed out.",
  },
  declined: {
    title: "Payment declined",
    body: "The request was declined on your phone, so nothing was paid.",
  },
  cancelled: {
    title: "Payment cancelled",
    body: "You cancelled before approving, so nothing was paid.",
  },
};

function NotCompleted({
  result,
  returnTo,
  onTryAgain,
}: {
  result: Extract<Result, { kind: NotPaid }>;
  returnTo: string;
  onTryAgain: () => void;
}) {
  const copy = notPaidCopy[result.kind];
  return (
    <div
      className="mx-auto max-w-md py-5 text-center animate-in fade-in zoom-in-95 duration-250 ease-out"
      aria-live="polite"
    >
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <X className="size-6" />
      </span>
      <h1 className="type-page mt-4">{copy.title}</h1>
      <p className="mt-1 text-muted-foreground">{copy.body}</p>

      <dl className="mt-5 divide-y rounded-2xl border bg-card px-4 text-left tabular-nums">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-foreground">Amount</dt>
          <dd className="font-medium">{result.plan.price}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-foreground">From</dt>
          <dd className="font-medium">+260 {result.phone}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-foreground">Charged</dt>
          <dd className="font-medium text-success">Nothing</dd>
        </div>
      </dl>

      <button type="button" onClick={onTryAgain} className={cn(mainButton, "mt-5")}>
        Try again
      </button>
      <Link to={returnTo} className={cn(outlineButton, "mt-2")}>
        Back to the listing
      </Link>
    </div>
  );
}

function AlreadySubscribed({
  status,
  contact,
  returnTo,
}: {
  status: Extract<PlusStatus, { plan: Plan }>;
  contact: Contact;
  returnTo: string;
}) {
  const { plan } = status;
  return (
    <div className="mx-auto max-w-md py-5 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-success/10 text-success">
        <Check className="size-6" />
      </span>
      <h1 className="type-page mt-4">You already have Plus</h1>
      <p className="mt-2 tabular-nums text-muted-foreground">
        {plan.name} · {status.daysLeft} days left, until {shortDate(status.endsAt)}
      </p>
      {contact.phone && (
        <a href={whatsappLink(contact)} className={cn(whatsappButton, "mt-6", submit)}>
          <WhatsAppIcon className="size-4" /> Open WhatsApp
        </a>
      )}
      <Link to={returnTo} className={cn(outlineButton, "mt-2")}>
        Back to the listing
      </Link>
      {import.meta.env.DEV && (
        <button
          type="button"
          onClick={() => {
            setPlus(null);
            void signOut();
          }}
          className="mt-8 text-xs text-muted-foreground underline"
        >
          Reset demo (sign out and remove plan, dev only)
        </button>
      )}
    </div>
  );
}

function Shell({
  returnTo,
  onBack,
  children,
}: {
  returnTo: string;
  onBack?: (() => void) | undefined;
  children: ReactNode;
}) {
  const back = cn(button.outline, "size-10 rounded-full p-0");
  return (
    <div className="min-h-svh bg-background text-foreground">
      <div className="px-4 pt-4 sm:px-6">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="Back to payment" className={back}>
            <ArrowLeft className="size-4" />
          </button>
        ) : (
          <Link to={returnTo} aria-label="Back" className={back}>
            <ArrowLeft className="size-4" />
          </Link>
        )}
      </div>
      <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6">{children}</main>
    </div>
  );
}

/* ───────────── email sign-in: a drawer (phones) or small window (desktop), never a new page ───────────── */

function SignInSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [Title, Description] = isMobile
    ? [DrawerTitle, DrawerDescription]
    : [DialogTitle, DialogDescription];
  const form = (
    <EmailSignIn
      onSignedIn={() => onOpenChange(false)}
      heading={(title, description) => (
        <div>
          <Title className="type-subtitle">{title}</Title>
          <Description className="mt-1 text-sm text-muted-foreground">{description}</Description>
        </div>
      )}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent className="rounded-t-2xl">
          <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            {form}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="block max-w-sm p-5 shadow-xl sm:rounded-2xl">{form}</DialogContent>
    </Dialog>
  );
}

/** Zambian mobile money networks by the number's first two digits (after 0 or +260). */
function networkFor(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^260/, "").replace(/^0/, "");
  if (digits.length < 2) return null;
  const prefix = digits.slice(0, 2);
  if (prefix === "97" || prefix === "77") return "Airtel Money";
  if (prefix === "96" || prefix === "76") return "MTN MoMo";
  if (prefix === "95" || prefix === "75") return "Zamtel Kwacha";
  return "unknown";
}

function NetworkHint({ phone, remembered }: { phone: string; remembered: boolean }) {
  const network = networkFor(phone);
  if (network === "unknown") {
    return (
      <span className="text-destructive">
        This doesn't look like an Airtel, MTN or Zamtel number.
      </span>
    );
  }
  if (network) {
    return (
      <span className="font-medium text-success">
        ✓ {network}
        {remembered && (
          <span className="font-normal text-muted-foreground">
            {" "}
            · the number you used last time
          </span>
        )}
      </span>
    );
  }
  return <>Airtel, MTN or Zamtel.</>;
}

/** Four honest steps, so the wait reads as progress: sent, approve, confirmed, unlocked. */
function PayProgress({
  phase,
  waited,
}: {
  phase: "sending" | "approve" | "confirmed";
  waited: number;
}) {
  const at = phase === "sending" ? 0 : phase === "approve" ? 1 : 3;
  const steps = ["Request sent", "Approve on your phone", "Payment confirmed", "Access unlocked"];
  const note =
    phase === "confirmed"
      ? "Unlocking your access…"
      : phase === "sending"
        ? "Contacting your mobile money provider…"
        : waited > 90
          ? "Taking longer than usual. If you've approved, your access appears on its own: you won't be charged twice."
          : waited > 40
            ? "Still waiting for your approval. The prompt can take a moment to arrive."
            : "Enter your PIN when the prompt appears.";
  return (
    <div role="status" aria-live="polite" className="mt-3 animate-in fade-in duration-200">
      <ol className="flex items-start gap-1.5">
        {steps.map((label, i) => {
          const done = i < at || (phase === "confirmed" && i <= at);
          const active = i === at && !done;
          return (
            <li key={label} className="min-w-0 flex-1">
              <span
                className={cn(
                  "block h-1 rounded-full transition-colors duration-300",
                  done ? "bg-success" : active ? "animate-pulse bg-primary" : "bg-border",
                )}
              />
              <span
                className={cn(
                  "mt-1.5 block text-[11px] leading-tight transition-colors duration-300",
                  done || active ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-[13px] text-muted-foreground">{note}</p>
    </div>
  );
}

/** "Have a promo code?" right on the payment screen. */
function PayPromo({
  applied,
  onApply,
  planId,
}: {
  applied: string | undefined;
  onApply: (code: string | undefined) => void;
  planId: PlanId;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  if (applied) {
    return (
      <p className="mt-3 flex items-center gap-2 text-[13px]">
        <Check className="size-4 text-success" />
        <span>
          <span className="font-medium">{applied}</span> applied:{" "}
          {Math.round(promoPercent(applied, planId) ?? 0)}% off
        </span>
        <button
          type="button"
          onClick={() => onApply(undefined)}
          className={`text-muted-foreground underline underline-offset-4 transition-colors duration-150 hover:text-foreground ${textButton}`}
        >
          Remove
        </button>
      </p>
    );
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`mt-3 text-[13px] font-medium text-primary underline-offset-4 hover:underline ${textButton}`}
      >
        Have a promo code?
      </button>
    );
  }
  const apply = () => {
    setChecking(true);
    void checkPromo(code).then((ok) => {
      setChecking(false);
      if (ok) onApply(code.trim().toUpperCase());
      else setError(true);
    });
  };
  return (
    <div className="mt-3 animate-in fade-in duration-200">
      <div className="flex gap-2">
        <input
          autoFocus
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setError(false);
          }}
          onKeyDown={(event) => {
            // Enter applies the code instead of submitting the payment form.
            if (event.key === "Enter") {
              event.preventDefault();
              apply();
            }
          }}
          aria-label="Promo code"
          aria-invalid={error}
          placeholder="Promo code"
          autoCapitalize="characters"
          className={`${input} min-w-0 flex-1 uppercase placeholder:normal-case aria-invalid:border-destructive ${error ? "animate-[shake_0.3s_ease-in-out]" : ""}`}
        />
        <button type="button" onClick={apply} className={button.outline}>
          {checking ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && (
        <p className="mt-2 text-xs text-destructive">
          That code isn't valid. Check the spelling and try again.
        </p>
      )}
    </div>
  );
}

/* ───────────── International: talk to our team, invoiced later ───────────── */

const countryCodes = [
  { code: "+260", name: "Zambia", flag: "🇿🇲" },
  { code: "+263", name: "Zimbabwe", flag: "🇿🇼" },
  { code: "+265", name: "Malawi", flag: "🇲🇼" },
  { code: "+27", name: "South Africa", flag: "🇿🇦" },
  { code: "+267", name: "Botswana", flag: "🇧🇼" },
  { code: "+243", name: "DR Congo", flag: "🇨🇩" },
  { code: "+255", name: "Tanzania", flag: "🇹🇿" },
  { code: "+254", name: "Kenya", flag: "🇰🇪" },
  { code: "+234", name: "Nigeria", flag: "🇳🇬" },
  { code: "+91", name: "India", flag: "🇮🇳" },
  { code: "+86", name: "China", flag: "🇨🇳" },
  { code: "+44", name: "United Kingdom", flag: "🇬🇧" },
  { code: "+1", name: "United States", flag: "🇺🇸" },
] as const;

const budgets = ["Under K1,500", "K1,500 – K2,500", "K2,500 – K4,000", "Over K4,000"];

/** The next 12 months, e.g. "Jan 2027", plus "I'm already here". */
function arrivalOptions() {
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) =>
    new Date(now.getFullYear(), now.getMonth() + i, 1).toLocaleDateString("en-GB", {
      month: "short",
      year: "numeric",
    }),
  );
  return ["I'm already here", ...months];
}

// DEMO: requests are kept in this browser only. They belong in a database table for the team.
function saveIntlRequest(request: IntlRequest) {
  try {
    const key = "instayhomes-intl-requests";
    const list = JSON.parse(window.localStorage.getItem(key) ?? "[]") as IntlRequest[];
    window.localStorage.setItem(key, JSON.stringify([...list, request]));
  } catch {
    // Storage blocked: the WhatsApp message still carries everything the team needs.
  }
}

/** One question at a time: each answer reveals the next, so the form never feels long. */
function IntlRequestForm({
  room,
  user,
  onSwitchToLocal,
  onSent,
}: {
  room: Room | null;
  user: PlusUser;
  onSwitchToLocal: () => void;
  onSent: (request: IntlRequest) => void;
}) {
  const universities = useUniversities();
  const [country, setCountry] = useState<string>("");
  const [number, setNumber] = useState("");
  const [university, setUniversity] = useState("");
  const [arriving, setArriving] = useState("");
  const [budget, setBudget] = useState("");
  const [sending, setSending] = useState(false);
  const posthog = usePostHog();

  const numberDone = country !== "" && number.replace(/\D/g, "").length >= 7;
  const local = country === "+260";
  const step = !numberDone ? 1 : !university ? 2 : !arriving ? 3 : !budget ? 4 : 5;

  const send = () => {
    setSending(true);
    const request: IntlRequest = {
      reference: `IH-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      whatsapp: `${country} ${number.trim()}`,
      university,
      arriving,
      budget,
      roomName: room?.shortName ?? null,
    };
    saveIntlRequest(request);
    posthog?.capture("international_request_submitted", {
      reference: request.reference,
      university_id: university,
      arriving,
      has_room: Boolean(room),
    });
    window.setTimeout(() => onSent(request), 500);
  };

  const rowLabel = "block font-medium";
  const trigger = "mt-1.5 h-9 w-full rounded-lg bg-card shadow-none [&>span]:truncate";

  return (
    <div className="mt-5">
      <div className="space-y-3">
        <div>
          <span className={rowLabel}>WhatsApp number</span>
          <div className="mt-1.5 flex items-center gap-2">
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger
                aria-label="Country code"
                className="h-9 w-auto shrink-0 gap-1 rounded-lg bg-card shadow-none [&_[data-name]]:hidden"
              >
                <SelectValue placeholder="Country" />
              </SelectTrigger>
              <SelectContent>
                {countryCodes.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    <span className="flex items-center gap-2">
                      {c.flag} {c.code}{" "}
                      <span className="text-muted-foreground" data-name>
                        {c.name}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              value={number}
              onChange={(event) => setNumber(event.target.value)}
              placeholder="Your number"
              aria-label="WhatsApp number"
              className={`${input} min-w-0 flex-1`}
            />
          </div>
        </div>

        {step >= 2 && (
          <div className={`animate-in fade-in slide-in-from-top-1 duration-200 ease-out`}>
            <span className={rowLabel}>University</span>
            <Select value={university} onValueChange={setUniversity}>
              <SelectTrigger aria-label="University" className={trigger}>
                <SelectValue placeholder="Where will you study?" />
              </SelectTrigger>
              <SelectContent>
                {universities.map((u) => (
                  <SelectItem key={u.id} value={u.name}>
                    {u.name}
                  </SelectItem>
                ))}
                <SelectItem value="Other">Another university</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {step >= 3 && (
          <div className={`animate-in fade-in slide-in-from-top-1 duration-200 ease-out`}>
            <span className={rowLabel}>Arriving</span>
            <Select value={arriving} onValueChange={setArriving}>
              <SelectTrigger aria-label="Arriving" className={trigger}>
                <SelectValue placeholder="When do you arrive?" />
              </SelectTrigger>
              <SelectContent>
                {arrivalOptions().map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {step >= 4 && (
          <div className={`animate-in fade-in slide-in-from-top-1 duration-200 ease-out`}>
            <span className={rowLabel}>Monthly budget</span>
            <Select value={budget} onValueChange={setBudget}>
              <SelectTrigger aria-label="Monthly budget" className={trigger}>
                <SelectValue placeholder="How much can you spend on rent?" />
              </SelectTrigger>
              <SelectContent>
                {budgets.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Already in Zambia: self-service with mobile money is quicker for them and for the team. */}
      {local && (
        <div className="mt-3 rounded-lg bg-warning/10 px-3 py-2 text-[13px] animate-in fade-in duration-200">
          <p>
            <span className="font-medium">Already in Zambia?</span> Assisted gives you instant
            access to every landlord, paid with mobile money. No waiting for our team.
          </p>
          <button
            type="button"
            onClick={onSwitchToLocal}
            className={cn(button.outline, "my-1 w-full")}
          >
            Switch to Assisted · K399
          </button>
        </div>
      )}

      {step === 5 && (
        <div className="mt-5 animate-in fade-in slide-in-from-bottom-1 duration-200 ease-out">
          <button
            type="button"
            onClick={send}
            disabled={sending}
            className={local ? outlineButton : mainButton}
          >
            {sending && <Loader2 className="size-4 animate-spin" />} Send to our team
          </button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            No payment now. Details also go to {user.email}.
          </p>
        </div>
      )}
    </div>
  );
}

function IntlRequestReceived({
  request,
  user,
  returnTo,
}: {
  request: IntlRequest;
  user: PlusUser | null;
  returnTo: string;
}) {
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "";
  const message = [
    `Hi Instayhomes! I'd like help finding a home. Ref ${request.reference}.`,
    request.roomName ? `I'm interested in ${request.roomName}.` : null,
    `University: ${request.university}. Arriving: ${request.arriving}. Budget: ${request.budget}.`,
  ]
    .filter(Boolean)
    .join(" ");
  const link = teamChatLink(message);
  const summary = [request.roomName, request.university, request.arriving]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mx-auto max-w-md py-5 text-center animate-in fade-in zoom-in-95 duration-250 ease-out">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-success/10 text-success">
        <Check className="size-6" />
      </span>
      <h1 className="type-page mt-4">{firstName ? `Thanks, ${firstName}` : "Request sent"}</h1>
      <p className="mt-1 text-muted-foreground">
        {link
          ? `Message us on WhatsApp to get started. We reply ${teamReplyTime}.`
          : "Our team will be in touch."}
      </p>
      <p className="mt-3 inline-block rounded-md bg-muted px-2 py-0.5 text-[13px] tabular-nums">
        {request.reference}
      </p>

      {link && (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(whatsappButton, "mt-5", submit)}
        >
          <WhatsAppIcon className="size-4" /> Message us now
        </a>
      )}

      <ol className="mt-5 space-y-3 text-left">
        <li className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success text-white">
            <Check className="size-3.5" />
          </span>
          <p className="text-sm">
            <span className="block font-medium">You told us about your move</span>
            <span className="text-muted-foreground">{summary}</span>
          </p>
        </li>
        <li className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium">
            2
          </span>
          <p className="text-sm">
            <span className="block font-medium">We help you choose</span>
            <span className="text-muted-foreground">
              Shortlist, viewings and questions for landlords
            </span>
          </p>
        </li>
        <li className="flex gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium">
            3
          </span>
          <p className="text-sm font-medium">You pick a home, we send the invoice</p>
        </li>
      </ol>

      <Link to={returnTo} className={cn(outlineButton, "mt-6")}>
        Back to the listing
      </Link>
    </div>
  );
}
