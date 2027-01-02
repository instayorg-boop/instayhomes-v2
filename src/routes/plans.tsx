import { canonical } from "@/lib/seo";
import { CheckoutPreview } from "@/components/checkout-preview";
import { PlanPicker } from "@/components/plan-picker";
import {
  canRemind,
  GoingBackSheet,
  markReminderOffered,
  OfferIntro,
  reminderOffered,
  RemindMe,
  SendToParent,
  quietLink,
  RefundNote,
  TakenPromise,
} from "@/components/home-offer";
import {
  AGENT_VIEWING_FEE,
  EXAMPLE_VIEWINGS,
  billingLine,
  checkoutBadge,
  checkoutPopularPlanId,
  featuredPlanId,
  planPitch,
} from "@/lib/plan-pitch";
import { MtnLogo, AirtelLogo, ZamtelLogo } from "@/components/payment-logos";
import { WhyPayLink } from "@/components/why-pay-link";
import { company } from "@/lib/company";
import coralHeartDoorIcon from "@/assets/coral-heart-door-icon.png";
import snoopyThankYou from "@/assets/snoopy-thank-you.webp";
import { Confetti } from "@/components/confetti";
import { TickList } from "@/components/page-bits";
import { AccessReassurance } from "@/components/access-explainer";
import { PlanCard, PlanTick } from "@/components/plan-card";
import { RentCurrencyControl } from "@/components/rent-currency";
import {
  createFileRoute,
  Link,
  useBlocker,
  useCanGoBack,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  Lock,
  Mail,
  Phone,
  Plus,
  ShieldCheck,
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
import { CardLogos, MobileMoneyLogos } from "@/components/payment-method-logos";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { cardPaymentsAvailable, cardPaymentsOpen } from "@/lib/payment-provider";
import { usePaymentsCountdown } from "@/components/launch-countdown";
import { teamChatLink, whatsappButton, whatsappLink } from "@/components/contact-landlord";
import {
  discountedPrice,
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
import {
  checkPayment,
  clearPendingPayment,
  paymentStartMayHaveReachedProvider,
  readPendingPayment,
  isSafeCheckoutUrl,
  savePendingPayment,
  startPayment,
  PaymentError,
  failureDetail,
  wasDeclined,
  type PaymentView,
  type PendingPaymentAttempt,
} from "@/lib/payments";
import { getAuthState } from "@/lib/auth";
import {
  contactMessage,
  isFullyBooked,
  formatKwacha,
  homeById,
  placeName,
  useCatalog,
  type Home,
  type Room,
} from "@/lib/homes";
import { useOnline } from "@/components/offline-status";
import {
  isMobileNumber,
  localDigits,
  networkNames,
  networkOf,
  type Network,
} from "@/lib/mobile-money";
import { contactPlan } from "@/lib/rental-clarity";
import { button, input, link as inlineLink } from "@/components/calm-ui";
import { cn } from "@/lib/utils";
import { planEventProps, tiktokTrack } from "@/lib/tiktok-pixel";

// One screen: what you're unlocking, the plan (Self-service unless changed), sign-in the first
// time, the mobile money number, Pay. Sign-in happens on this screen, and
// everything lives in the URL, so reloading lands on the same screen with the same plan.
type PlansSearch = {
  from?: string | undefined;
  home?: string | undefined;
  room?: string | undefined;
  plan?: string | undefined;
  view?: "plans" | undefined;
  preview?: "checkout" | undefined;
  promo?: string | undefined;
  /** Second step for a student asking about a home: choose the plan, sign up and pay. */
  step?: "pay" | undefined;
};

const str = (value: unknown) => (typeof value === "string" ? value : undefined);

export const Route = createFileRoute("/plans")({
  validateSearch: (search: Record<string, unknown>): PlansSearch => ({
    from: str(search["from"]),
    home: str(search["home"]),
    room: str(search["room"]),
    plan: str(search["plan"]),
    view: search["view"] === "plans" ? "plans" : undefined,
    preview: search["preview"] === "checkout" ? "checkout" : undefined,
    promo: str(search["promo"]),
    step: search["step"] === "pay" ? "pay" : undefined,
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
type Receipt = { reference: string; plan: Plan; email: string; phone: string; card?: boolean };
type NotPaid = "failed" | "declined" | "cancelled" | "unconfirmed";
// The payment's answer decides the page: success, or a page saying why it didn't happen.
type Result =
  | { kind: "paid"; receipt: Receipt }
  | {
      kind: NotPaid;
      plan: Plan;
      phone: string;
      reference?: string;
      /** Shown to the student when the server refused the payment before the provider. */
      reason?: string;
      /** What the server or provider actually said, for analytics only. */
      detail?: string;
      httpStatus?: number;
      /** The failed payment's reference, for analytics only (not shown on the page). */
      paymentRef?: string;
    };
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
  return <PlansPageData />;
}

function PlansPageData() {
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
  const authUserId = getAuthState().user?.id;
  const currentPlan = usePlus();
  const status = usePlusStatus();
  const savedPayment = readPendingPayment();
  const recoveringPayment = Boolean(
    authUserId &&
    savedPayment &&
    savedPayment.userId === authUserId &&
    planById(savedPayment.planId),
  );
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
  // A fully booked home can't be contacted, even right after paying.
  const contactHome = home && !isFullyBooked(home) ? home : null;
  const contact: Contact = contactHome
    ? { phone: contactHome.landlord.whatsapp, message: contactMessage(contactHome, room) }
    : { phone: "", message: "" };
  const [result, setResult] = useState<Result | null>(null);
  const [intlRequest, setIntlRequest] = useState<IntlRequest | null>(null);
  const posthog = usePostHog();

  // Leaving "is there space" without choosing offers a January reminder, once per visit.
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const spaceStep =
    search.step !== "pay" &&
    search.view !== "plans" &&
    basePlan.id !== "international" &&
    status.state === "none" &&
    !result &&
    !intlRequest
      ? home
      : null;
  const leaving = useRef(false);
  const exit = useBlocker({
    shouldBlockFn: ({ next, action }) => {
      const goingBack = action === "BACK" || leaving.current;
      leaving.current = false;
      if (!spaceStep || !goingBack || next.pathname === "/plans") return false;
      if (!canRemind() || reminderOffered()) return false;
      markReminderOffered();
      posthog?.capture("plans_going_back_shown", { home_id: spaceStep.id });
      return true;
    },
    enableBeforeUnload: false,
    withResolver: true,
  });
  // Real back steps, so the phone's back button never returns to a page they already left.
  const leave = () => {
    leaving.current = true;
    if (canGoBack) router.history.back();
    else router.history.replace(returnTo);
  };
  const historyIndex = () =>
    (router.history.location.state as { __TSR_index?: number }).__TSR_index ?? 0;
  const spaceIndex = useRef<number | null>(null);

  // The payment's answer: record its outcome, then show the matching screen.
  const handleResult = (next: Result) => {
    posthog?.capture(
      next.kind === "paid"
        ? "payment_succeeded"
        : next.kind === "cancelled" || next.kind === "unconfirmed"
          ? "payment_status_unconfirmed"
          : "payment_failed",
      {
        plan_id: next.kind === "paid" ? next.receipt.plan.id : next.plan.id,
        promo_applied: Boolean(promo),
        home_id: home?.id,
        ...(next.kind === "paid" || next.kind === "cancelled" || next.kind === "unconfirmed"
          ? {}
          : { failure_reason: next.kind }),
        ...(next.kind !== "paid" && next.detail
          ? {
              failure_detail: next.detail,
              ...(next.httpStatus ? { http_status: next.httpStatus } : {}),
              ...(next.paymentRef ? { payment_reference: next.paymentRef } : {}),
            }
          : {}),
      },
    );
    // TikTok: only a payment confirmed as succeeded counts, once per payment reference.
    if (next.kind === "paid") {
      tiktokTrack(
        "CompletePayment",
        planEventProps(next.receipt.plan),
        `payment-${next.receipt.reference}`,
      );
    }
    setResult(next);
  };

  // TikTok: the payment screen is showing a plan to a signed-in student (once per plan).
  const checkoutShown =
    !result &&
    !intlRequest &&
    !search.preview &&
    search.view !== "plans" &&
    Boolean(user) &&
    plan.id !== "international";
  const trackedCheckout = useRef<string | null>(null);
  const { id: planId, name: planName, price: planPrice, currency: planCurrency } = plan;
  useEffect(() => {
    if (!checkoutShown || trackedCheckout.current === planId) return;
    trackedCheckout.current = planId;
    tiktokTrack(
      "InitiateCheckout",
      planEventProps({ id: planId, name: planName, price: planPrice, currency: planCurrency }),
    );
  }, [checkoutShown, planId, planName, planPrice, planCurrency]);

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
        <Paid receipt={result.receipt} contact={contact} home={contactHome} returnTo={returnTo} />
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

  if (search.preview === "checkout") {
    return (
      <Shell returnTo={returnTo}>
        {search.view === "plans" ? (
          <ComparePlans
            current={basePlan}
            promo={search.promo}
            onChoose={(id, code) =>
              void navigate({
                search: (prev) => ({
                  ...prev,
                  preview: "checkout",
                  plan: id,
                  view: undefined,
                  promo: code,
                }),
              })
            }
          />
        ) : (
          <CheckoutPreview plan={plan} home={home} room={room} />
        )}
      </Shell>
    );
  }

  // Ending soon goes on to the payment screen, so they can renew early.
  if (currentPlan && status.state === "active" && !recoveringPayment) {
    return (
      <Shell returnTo={returnTo}>
        <AlreadySubscribed status={status} contact={contact} returnTo={returnTo} />
      </Shell>
    );
  }

  return (
    <Shell
      returnTo={returnTo}
      onBack={
        search.view === "plans"
          ? () => setView({ view: undefined })
          : search.step === "pay"
            ? () => {
                const steps = spaceIndex.current === null ? 0 : spaceIndex.current - historyIndex();
                if (steps < 0) router.history.go(steps);
                else
                  void navigate({
                    search: (prev) => ({ ...prev, step: undefined }),
                    replace: true,
                  });
              }
            : spaceStep
              ? leave
              : undefined
      }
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
          onContinue={() => {
            spaceIndex.current = historyIndex();
            void navigate({ search: (prev) => ({ ...prev, step: "pay" }) });
          }}
          onChangePlan={() => setView({ view: "plans" })}
          onSwitchPlan={(id) => setView({ plan: id })}
          onIntlRequest={setIntlRequest}
          onResult={handleResult}
        />
      )}
      {home && (
        <GoingBackSheet
          home={home}
          open={exit.status === "blocked"}
          onLeave={(choice) => {
            posthog?.capture("plans_going_back_answered", { choice, home_id: home.id });
            exit.proceed?.();
          }}
        />
      )}
    </Shell>
  );
}

function PaymentLogoSpinner() {
  return (
    <img
      src={coralHeartDoorIcon}
      alt=""
      aria-hidden="true"
      className="payment-logo-pulse mx-auto mb-4 size-11 object-contain"
    />
  );
}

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
  onContinue,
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
  /** On from "is there space" to the plan and payment. */
  onContinue: () => void;
  onChangePlan: () => void;
  onResult: (result: Result) => void;
}) {
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<"momo" | "card">("momo");
  const [card, setCard] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    address: "",
    city: "",
    zip: "",
    country: "ZM",
  });
  // Name and phone are on the account already, so the card form starts filled in. City and
  // postcode start as Lusaka's; both stay visible and editable.
  useEffect(() => {
    if (!user) return;
    const [first = "", ...rest] = user.name.trim().split(/\s+/);
    setCard((current) => ({
      ...current,
      firstName: current.firstName || first,
      lastName: current.lastName || rest.join(" "),
      phone: current.phone || localZambianNumber(user.phone),
      city: current.city || "Lusaka",
      zip: current.zip || "10101",
    }));
  }, [user]);
  const provider = import.meta.env["VITE_PAYMENT_PROVIDER"] as string | undefined;
  const cardAvailable = cardPaymentsAvailable(provider);
  // While paused, the Card tile shows greyed out as "Coming soon" and can't be picked.
  const cardOpen = cardPaymentsOpen(provider);
  const isCard = method === "card";
  const [remembered, setRemembered] = useState(false);
  // Asked only when a full number doesn't show its network (a range newer than our list).
  const [pickedNetwork, setPickedNetwork] = useState<Network | null>(null);
  const [phoneProblem, setPhoneProblem] = useState(false);
  const phoneRef = useRef<HTMLInputElement>(null);
  const [editingEmail, setEditingEmail] = useState(false);
  const [email, setEmail] = useState(user?.email ?? "");
  const [emailOpen, setEmailOpen] = useState(false);
  const [pending, setPending] = useState(false);
  // What the payment is doing right now, so the button can show real progress.
  const [phase, setPhase] = useState<"sending" | "approve" | "confirmed">("sending");
  const [waited, setWaited] = useState(0);
  const [paymentReference, setPaymentReference] = useState("");
  const [verificationIssue, setVerificationIssue] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [resumeAttempt, setResumeAttempt] = useState<PendingPaymentAttempt | null>(null);
  const [recoverySaved, setRecoverySaved] = useState(false);
  const paymentStartedAt = useRef<number | null>(null);
  const resultRef = useRef(onResult);
  resultRef.current = onResult;
  const checkPaymentRef = useRef<(() => Promise<void>) | null>(null);
  // One payment per click: the request is started once and every effect re-run reuses it, so a
  // refreshed profile or plan mid-payment can never send a second prompt to the phone.
  const payLock = useRef(false);
  const startedRef = useRef<Promise<PaymentView> | null>(null);
  const knownNetwork = networkOf(phone);
  const network = knownNetwork ?? pickedNetwork;
  const latest = useRef({ plan, user, email, phone, network, promo, isCard, card });
  latest.current = { plan, user, email, phone, network, promo, isCard, card };
  const switchPlanRef = useRef(onSwitchPlan);
  switchPlanRef.current = onSwitchPlan;
  const online = useOnline();
  // Paying for access stays paused until PAYMENTS_OPEN_AT on opening day.
  const payments = usePaymentsCountdown();
  const posthog = usePostHog();
  const authUserId = getAuthState().user?.id;

  // Keep the user on this page during the prompt; reload recovery uses this tab's session storage.
  const leavingForCard = useRef(false);
  useBlocker({
    shouldBlockFn: () => pending,
    enableBeforeUnload: () => pending && !leavingForCard.current,
  });

  // Back from Lipila's card page can restore this page frozen mid-redirect. Reload so the saved
  // attempt resumes with a real status check (and a way to cancel) instead of a stuck spinner.
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted && leavingForCard.current) window.location.reload();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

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

  // A reload or return to checkout resumes the existing provider check instead of starting again.
  useEffect(() => {
    if (!user?.email || !authUserId) return;
    const attempt = readPendingPayment();
    if (!attempt || attempt.userId !== authUserId) return;
    const attemptPlan = planById(attempt.planId);
    if (!attemptPlan) {
      clearPendingPayment(attempt.reference);
      return;
    }
    paymentStartedAt.current = attempt.startedAt;
    setResumeAttempt(attempt);
    setPaymentReference(attempt.reference);
    setWaited(Math.max(0, Math.floor((Date.now() - attempt.startedAt) / 1000)));
    setRecoverySaved(true);
    if (attempt.method === "card") setMethod("card");
    setPhone((current) => current || rememberedMomoNumber());
    if (attemptPlan.id !== plan.id) switchPlanRef.current(attemptPlan.id);
    setPending(true);
  }, [authUserId, plan.id, user?.email]);

  // Start the request server-side, then poll for the webhook-confirmed database status.
  useEffect(() => {
    if (!pending) {
      payLock.current = false;
      startedRef.current = null;
      return;
    }
    const { plan, user, email, phone, network, promo, isCard, card } = latest.current;
    if (!user || !authUserId) return;
    if (resumeAttempt && resumeAttempt.planId !== plan.id) return;
    let stop = false;
    let reference = resumeAttempt?.reference ?? null;
    setPhase(reference ? "approve" : "sending");
    if (!reference) {
      setWaited(0);
      setPaymentReference("");
    }
    setVerificationIssue(false);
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
        clearPendingPayment(view.reference);
        finish({
          kind: "paid",
          receipt: {
            reference: view.reference,
            plan,
            email: view.email ?? receiptEmail,
            phone: view.phone ?? (isCard ? "" : phone),
            ...(isCard || view.method === "card" ? { card: true } : {}),
          },
        });
      } else if (view.status === "failed") {
        clearPendingPayment(view.reference);
        finish({
          kind: wasDeclined(view.reason) ? "declined" : "failed",
          plan,
          phone: view.phone ?? (isCard ? "" : phone),
          detail: view.reason ?? "The payment failed with no reason given.",
          paymentRef: view.reference,
        });
      }
    };
    void (async () => {
      let consecutiveErrors = 0;
      let checking = false;
      const checkStatus = async (manual = false) => {
        if (stop || !reference || checking) return;
        checking = true;
        if (manual) setCheckingStatus(true);
        try {
          const current = await checkPayment(reference);
          consecutiveErrors = 0;
          setVerificationIssue(false);
          await handle(current);
        } catch (error) {
          // The server has no such payment (removed, or never ours): stop waiting on it for good
          // and go back to the form, instead of retrying a reference that can never resolve.
          if (error instanceof PaymentError && error.status === 404) {
            stop = true;
            clearPendingPayment(reference);
            setResumeAttempt(null);
            setPaymentReference("");
            setRecoverySaved(false);
            setPending(false);
            return;
          }
          consecutiveErrors++;
          if (consecutiveErrors >= 3) setVerificationIssue(true);
        } finally {
          checking = false;
          if (manual) setCheckingStatus(false);
        }
      };
      try {
        if (reference) {
          checkPaymentRef.current = () => checkStatus(true);
          await checkStatus();
        } else {
          startedRef.current ??= startPayment(
            isCard
              ? {
                  plan: plan.id,
                  method: "card",
                  customer: card,
                  email: receiptEmail,
                  promo,
                }
              : {
                  plan: plan.id,
                  phone,
                  network: network ?? undefined,
                  email: receiptEmail,
                  promo,
                },
          );
          const started = await startedRef.current;
          reference = started.reference;
          setPaymentReference(reference);
          checkPaymentRef.current = () => checkStatus(true);
          if (started.status === "pending") {
            setPhase("approve");
            const attempt = {
              reference,
              userId: authUserId,
              planId: plan.id,
              startedAt: paymentStartedAt.current ?? Date.now(),
              method: isCard ? ("card" as const) : ("mobile-money" as const),
            };
            setRecoverySaved(savePendingPayment(attempt));
            // Card details are entered on Lipila's hosted page, never here.
            if (isCard) {
              if (isSafeCheckoutUrl(started.redirectUrl)) {
                leavingForCard.current = true;
                window.location.assign(started.redirectUrl);
                return;
              }
              clearPendingPayment(reference);
              return finish({
                kind: "failed",
                plan,
                phone: "",
                detail: "No secure card page link came back.",
                paymentRef: reference,
              });
            }
          }
          await handle(started);
        }
      } catch (error) {
        if (!reference) {
          const uncertain = paymentStartMayHaveReachedProvider(error);
          return finish({
            kind: uncertain && !isCard ? "unconfirmed" : "failed",
            plan,
            phone: isCard ? "" : phone,
            // Refused before it reached the provider: say what the server said, not "low balance".
            ...(!uncertain && error instanceof PaymentError ? { reason: error.message } : {}),
            detail: failureDetail(error),
            ...(error instanceof PaymentError ? { httpStatus: error.status } : {}),
          });
        }
        setVerificationIssue(true);
      }
      while (!stop) {
        const delay = Math.min(2000 * 2 ** Math.max(0, consecutiveErrors - 1), 15000);
        await new Promise((r) => window.setTimeout(r, delay));
        if (stop || !navigator.onLine) continue; // The provider may still be processing the request.
        await checkStatus();
      }
    })();
    return () => {
      stop = true;
      window.clearInterval(clock);
      checkPaymentRef.current = null;
    };
  }, [authUserId, pending, plan.id, resumeAttempt]);

  const isIntl = plan.id === "international";
  const { step } = Route.useSearch();
  // A student asking about a home gets two short steps: is there space (offerB),
  // then the plan, signing up and paying (payStep).
  const inOffer = status.state === "none" && (!isIntl || step === "pay") ? home : null;
  const offerB = step === "pay" ? null : inOffer;
  const payStep = step === "pay" && Boolean(inOffer);
  const lowestPrice = plans.find((option) => option.id === featuredPlanId)?.price ?? plan.price;
  // Students not ready to pay can ask the team first, naming the home they came from.
  const askLink = teamChatLink(
    home
      ? `Hi Instay Homes, I'm looking at ${home.title} and have a question before I pay.`
      : "Hi Instay Homes, I have a question before I pay for access.",
  );
  const needsNetwork = isMobileNumber(phone) && !knownNetwork;
  const badNumber =
    !isMobileNumber(phone) &&
    (phoneProblem || (localDigits(phone).length > 0 && !/^[579]/.test(localDigits(phone))));
  // The plan's price before any promo code, shown struck through when a code is applied.
  const fullPrice = plans.find((option) => option.id === plan.id)?.price ?? plan.price;

  const pay = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // International never pays here (and Enter in its fields must not start a payment).
    if (isIntl) return;
    if (!user || pending || !online || payments.paused) return;
    // Caught here, so a mistyped number never becomes a "payment failed" page.
    if (!isCard && (!isMobileNumber(phone) || !network)) {
      setPhoneProblem(true);
      phoneRef.current?.focus();
      return;
    }
    if (payLock.current) return; // A second click in the same tick must not send a second prompt.
    payLock.current = true;
    if (!isCard) rememberMomoNumber(phone);
    paymentStartedAt.current = Date.now();
    posthog?.capture("payment_started", {
      plan_id: plan.id,
      promo_applied: Boolean(promo),
      home_id: home?.id,
      method: isCard ? "card" : "mobile-money",
    });
    tiktokTrack("AddPaymentInfo", planEventProps(plan));
    setPending(true);
  };

  if (pending) {
    const waitingTooLong = waited > 90;
    const providerMayTakeLonger = waited > 40;
    const heading = isCard
      ? phase === "confirmed"
        ? "Payment confirmed"
        : phase === "sending"
          ? "Opening the secure card page"
          : waitingTooLong
            ? "This is taking longer than usual"
            : "Confirming your card payment"
      : phase === "sending"
        ? "Sending request to your phone"
        : phase === "confirmed"
          ? "Payment confirmed"
          : waitingTooLong
            ? "This is taking longer than usual"
            : providerMayTakeLonger
              ? "Waiting for provider confirmation"
              : "Payment request sent";
    const message = isCard
      ? phase === "confirmed"
        ? "Activating your access…"
        : phase === "sending"
          ? `We’re taking you to Lipila’s secure page to pay ${plan.price} by card.`
          : "If you finished paying on the card page, we're waiting for your bank to confirm. Don't pay again. You can reload this page or check the status below."
      : phase === "confirmed"
        ? "Activating your access…"
        : phase === "sending"
          ? `We’re contacting ${(network && networkNames[network]) ?? "your mobile money provider"} to request ${plan.price}.`
          : waitingTooLong
            ? "We haven't received final confirmation yet. If you already approved on your phone, don't pay again. You can reload this page or check the status below."
            : providerMayTakeLonger
              ? "If you approved the prompt, we're waiting for your mobile money provider to confirm it. Don't start another payment."
              : `Check your phone for the ${(network && networkNames[network]) ?? "mobile money"} prompt and approve ${plan.price}. We'll update this page when your provider confirms.`;

    return (
      <section
        role="status"
        aria-live="polite"
        className="mx-auto max-w-md py-8 text-center animate-in fade-in duration-200 ease-out"
      >
        {phase !== "confirmed" && <PaymentLogoSpinner />}
        {phase === "confirmed" && (
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Check className="size-6 text-success" />
          </span>
        )}
        <h1
          className={cn(
            "type-page",
            phase !== "confirmed" && "payment-status-text",
            phase === "confirmed" && "mt-4",
          )}
        >
          {heading}
        </h1>
        <p className="mt-1 text-muted-foreground">{message}</p>

        <dl className="mt-6 divide-y rounded-2xl border bg-card px-4 text-left tabular-nums">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="font-medium">{plan.price}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">{isCard ? "Payment method" : "Mobile number"}</dt>
            <dd className="font-medium">{isCard ? "Card" : `+260 ${phone || "—"}`}</dd>
          </div>
          {paymentReference && (
            <div className="flex justify-between gap-4 py-3">
              <dt className="text-muted-foreground">Reference</dt>
              <dd className="break-all text-right font-medium">{paymentReference}</dd>
            </div>
          )}
        </dl>

        {verificationIssue && (
          <p className="mt-4 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-left text-[13px]">
            We can’t verify the payment yet. Don’t pay again; we’ll keep checking this request.
          </p>
        )}
        {!online && (
          <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-left text-[13px]">
            You’re offline. Your phone approval may still complete. Reconnect to check the status;
            don’t pay again.
          </p>
        )}
        {paymentReference && recoverySaved && phase !== "confirmed" && (
          <p className="mt-4 text-left text-[13px] text-muted-foreground">
            You can reload this page or return to checkout in this tab; we’ll keep checking this
            payment. Don’t pay again while it’s pending.
          </p>
        )}
        {paymentReference && !recoverySaved && phase !== "confirmed" && (
          <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-left text-[13px]">
            Keep this page open while we check the payment. This browser can’t save the check for a
            reload, so note the reference above if you need help.
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            disabled={!online || !paymentReference || checkingStatus || phase === "confirmed"}
            onClick={() => void checkPaymentRef.current?.()}
            className={mainButton}
          >
            {checkingStatus ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Checking status…
              </>
            ) : (
              "Check payment status"
            )}
          </button>
          {phase !== "confirmed" && (
            <button
              type="button"
              onClick={() => {
                setPending(false);
                onResult({ kind: "cancelled", plan, phone, reference: paymentReference });
              }}
              className={cn(button.ghost, "h-11")}
            >
              Continue without waiting
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={pay}
      className="mx-auto max-w-md animate-in fade-in duration-200 ease-out lg:max-w-5xl"
    >
      {/* Phones stack everything; on desktop the plan is on the left and paying on the right. */}
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-14">
        <div>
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
          {offerB ? (
            <>
              <OfferIntro home={offerB} room={room} />
              <TakenPromise />
            </>
          ) : payStep ? (
            <fieldset disabled={pending} className="contents">
              <h1 className="type-page mt-5">
                {isIntl ? "Choose your plan" : "Choose your plan and pay"}
              </h1>
              <p className="mt-1 text-muted-foreground">
                {isIntl
                  ? "You pay nothing today. We help you choose a home first, then send you an invoice."
                  : "One payment with mobile money for 30 days. Nothing renews."}
              </p>
              <PlanPicker local value={plan.id} onChange={onSwitchPlan} onCompare={onChangePlan} />
              {!isIntl && (
                <>
                  <p className="mt-3 rounded-xl bg-muted px-4 py-3 text-[13px] text-muted-foreground">
                    Street agents often charge K{AGENT_VIEWING_FEE} a gate. {EXAMPLE_VIEWINGS}{" "}
                    viewings is about K{AGENT_VIEWING_FEE * EXAMPLE_VIEWINGS}. You pay {plan.price}{" "}
                    once.
                  </p>
                  <PayPromo applied={promo} onApply={onPromo} planId={plan.id as PlanId} />
                  <RefundNote />
                </>
              )}
            </fieldset>
          ) : (
            <>
              <h1 className="type-page mt-5">
                {isIntl
                  ? "Talk to our team"
                  : status.state === "none"
                    ? "Get your 30-day access pass"
                    : "Renew your access pass"}
              </h1>
              <p className="mt-1 text-muted-foreground">
                {isIntl
                  ? intlPromise
                  : "Pay once with mobile money. Chat with every landlord for 30 days. Nothing renews."}
              </p>

              <fieldset disabled={pending} className="contents">
                <PlanPicker value={plan.id} onChange={onSwitchPlan} onCompare={onChangePlan} />
              </fieldset>

              <fieldset disabled={pending} className="contents">
                {/* One row: what it is and what it costs. The features are behind "Change". */}
                <div className="mt-4 overflow-hidden rounded-2xl border bg-card">
                  <div className="flex items-center justify-between gap-4 p-4">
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
                        {plan.name} · {isIntl ? intlBilling : billingLine}
                      </h2>
                    </div>
                  </div>
                  <PlanIncludes features={planPitch[plan.id].features} />
                  {plan.id === featuredPlanId && (
                    <p className="border-t bg-tint px-4 py-3 text-[13px] text-primary">
                      Street agents often charge K{AGENT_VIEWING_FEE} a gate. {EXAMPLE_VIEWINGS}{" "}
                      viewings is about K{AGENT_VIEWING_FEE * EXAMPLE_VIEWINGS}. You pay {fullPrice}{" "}
                      once.
                    </p>
                  )}
                </div>

                {!isIntl && (
                  <PayPromo applied={promo} onApply={onPromo} planId={plan.id as PlanId} />
                )}
              </fieldset>
            </>
          )}
        </div>

        <div>
          <fieldset disabled={pending} className="contents">
            {offerB ? (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => {
                    posthog?.capture("plans_pay_step_opened", { home_id: offerB.id });
                    onContinue();
                  }}
                  className={mainButton}
                >
                  Get access from {lowestPrice}
                </button>
                <p className="mt-2 text-center text-[13px] text-muted-foreground">
                  Message every landlord for 30 days. Viewings are free.
                </p>
                <RemindMe
                  home={offerB}
                  onClick={() =>
                    posthog?.capture("plans_not_ready_clicked", {
                      action: "remind",
                      home_id: offerB.id,
                    })
                  }
                />
              </div>
            ) : authLoading ? (
              <div className="mt-6 h-[116px]" aria-busy="true" aria-label="Checking your login" />
            ) : !user ? (
              <div className="mt-5">
                <button type="button" onClick={() => setEmailOpen(true)} className={mainButton}>
                  {payStep ? (
                    <>
                      {isIntl
                        ? "Continue as an international student"
                        : `Continue with ${plan.price}`}
                    </>
                  ) : (
                    <>
                      <Mail className="size-4" /> Sign up or log in
                    </>
                  )}
                </button>
                <p className="mt-3 text-center text-[13px] text-muted-foreground">
                  {payStep && isIntl
                    ? "Sign up first, then tell us your university, budget and when you arrive."
                    : payStep
                      ? "Sign up with your email first. Your receipt goes there and you stay on this page to pay."
                      : "Your pass and receipt are saved to your account. It takes under a minute, and you stay on this page to pay."}
                </p>
                {!isIntl && (
                  <p className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <MtnLogo className="size-5" />
                      <AirtelLogo className="size-5" />
                      <ZamtelLogo className="size-5" />
                    </span>
                    Next: pay {plan.price} with mobile money
                  </p>
                )}
              </div>
            ) : isIntl ? (
              <IntlRequestForm
                room={room}
                user={user}
                onSwitchToLocal={() => onSwitchPlan(recommendedPlanId)}
                onSent={onIntlRequest}
              />
            ) : (
              <div className="mt-5 animate-in fade-in slide-in-from-bottom-1 duration-250 ease-out lg:mt-0">
                {cardAvailable && (
                  <div className="mb-4">
                    <p id="pay-method-label" className="mb-2 text-sm font-medium">
                      How would you like to pay?
                    </p>
                    <div
                      role="radiogroup"
                      aria-labelledby="pay-method-label"
                      className="grid grid-cols-2 gap-3"
                    >
                      {(
                        [
                          [
                            "momo",
                            "Mobile money",
                            "MTN · Airtel · Zamtel",
                            <MobileMoneyLogos key="m" />,
                          ],
                          ["card", "Card", "Visa · Mastercard", <CardLogos key="c" />],
                        ] as const
                      ).map(([value, label, sub, logos]) => {
                        const soon = value === "card" && !cardOpen;
                        const on = method === value && !soon;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            disabled={soon}
                            aria-disabled={soon || undefined}
                            aria-label={soon ? `${label}, coming soon` : undefined}
                            onClick={() => {
                              if (!soon) setMethod(value);
                            }}
                            className={cn(
                              "relative flex h-28 flex-col items-start justify-between rounded-2xl bg-card p-3.5 text-left transition-[border-color,box-shadow,scale] duration-150 ease-out",
                              soon
                                ? "cursor-not-allowed border border-border opacity-55 grayscale"
                                : on
                                  ? "border-2 border-primary bg-muted shadow-sm active:scale-[0.98]"
                                  : "border border-border hover:border-foreground/40 active:scale-[0.98]",
                            )}
                          >
                            {logos}
                            <span className="flex flex-col gap-0.5">
                              <span className="text-[15px] font-semibold">{label}</span>
                              <span className="text-xs text-muted-foreground">{sub}</span>
                            </span>
                            {soon ? (
                              <span className="absolute right-3 top-3 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                Coming soon
                              </span>
                            ) : (
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "absolute right-3 top-3 box-border size-5 rounded-full bg-card transition-[border-width,border-color] duration-150 ease-out",
                                  on
                                    ? "border-[6px] border-primary"
                                    : "border-[1.5px] border-muted-foreground/50",
                                )}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {isCard && <CardDetailsFields value={card} onChange={setCard} />}
                <label className={cn("block font-medium", isCard && "hidden")}>
                  Mobile money number
                  <span
                    className={`mt-1.5 flex h-9 items-center overflow-hidden rounded-lg border bg-card transition-[border-color,box-shadow] duration-150 ease-out focus-within:ring-2 ${badNumber ? "border-destructive focus-within:ring-destructive/25" : "hover:border-foreground/25 focus-within:border-primary focus-within:ring-primary/25"}`}
                  >
                    <span className="flex h-full items-center border-r px-3 font-normal tabular-nums text-muted-foreground">
                      +260
                    </span>
                    <input
                      ref={phoneRef}
                      required={!isCard}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(event) => {
                        // Pasted or autofilled with the country code already in front of the box.
                        setPhone(
                          event.target.value.replace(/^\s*(\+\s*260|260(?=\s*\d{9}))\s*/, ""),
                        );
                        setRemembered(false);
                        setPickedNetwork(null);
                        setPhoneProblem(false);
                      }}
                      placeholder="97 123 4567"
                      aria-invalid={badNumber || undefined}
                      aria-describedby="momo-hint"
                      className="h-full min-w-0 flex-1 bg-transparent px-3 text-base font-normal tabular-nums outline-none! placeholder:text-muted-foreground/70 disabled:opacity-50 md:text-sm"
                    />
                  </span>
                </label>
                <p
                  id="momo-hint"
                  className={cn("mt-1.5 text-xs text-muted-foreground", isCard && "hidden")}
                >
                  <NetworkHint
                    phone={phone}
                    bad={badNumber}
                    network={network}
                    remembered={remembered}
                  />
                </p>
                {!isCard && needsNetwork && (
                  <NetworkPicker
                    value={pickedNetwork}
                    missing={phoneProblem && !pickedNetwork}
                    onChange={setPickedNetwork}
                  />
                )}
                {!isCard && !payStep && (
                  <ol className="mt-3 list-decimal space-y-0.5 rounded-lg bg-muted/60 py-2.5 pl-8 pr-3 text-[13px] leading-5 text-muted-foreground">
                    <li>Tap Pay below</li>
                    <li>Approve the prompt on your phone</li>
                    <li>Your chat opens automatically</li>
                  </ol>
                )}

                <div className="mt-3 text-[13px] text-muted-foreground">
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

          <SignInSheet
            open={emailOpen}
            onOpenChange={setEmailOpen}
            messageLandlord={payStep && !isIntl}
          />

          {user && !isIntl && !offerB && (
            <>
              <dl className="mt-4 space-y-2 rounded-xl bg-muted/60 p-3.5 text-sm tabular-nums">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">{plan.name} access · 30 days</dt>
                  <dd>
                    {fullPrice !== plan.price && (
                      <s className="mr-1.5 text-muted-foreground">{fullPrice}</s>
                    )}
                    {plan.price}
                  </dd>
                </div>
                {!payStep && (
                  <>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted-foreground">Viewing fees</dt>
                      <dd className="font-medium text-success">K0</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-muted-foreground">Agent fees</dt>
                      <dd className="font-medium text-success">K0</dd>
                    </div>
                  </>
                )}
                <div className="flex items-baseline justify-between gap-3 border-t pt-2 font-semibold">
                  <dt>Total today</dt>
                  <dd className="text-lg">{plan.price}</dd>
                </div>
              </dl>

              <div className="mt-4">
                <button type="submit" disabled={!online || payments.paused} className={mainButton}>
                  <span
                    key={!online ? "offline" : payments.paused ? "paused" : "idle"}
                    className={`relative inline-flex items-center gap-2 tabular-nums ${morph}`}
                  >
                    {!online ? (
                      <WifiOff className="size-4" />
                    ) : payments.paused ? (
                      <Clock className="size-4" />
                    ) : (
                      <Lock className="size-4" />
                    )}
                    {!online
                      ? "You're offline"
                      : payments.paused
                        ? `Opens at 17:00 · ${payments.label}`
                        : isCard
                          ? "Continue to secure card page"
                          : `Pay ${plan.price} with mobile money`}
                  </span>
                </button>
                <p aria-live="polite" className="mt-2 text-center text-xs text-muted-foreground">
                  {!online
                    ? "Connect to the internet to pay. Nothing has been charged."
                    : payments.paused
                      ? "Paying for access opens today at 17:00. You can keep browsing homes until then."
                      : // PLACEHOLDER legal wording: confirm with a lawyer that this can replace a checkbox.
                        "By paying you agree to the Instay Plus terms."}
                </p>
              </div>

              <div className="mt-4 flex gap-2.5 rounded-xl border border-success/25 bg-success/5 p-3 text-left">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
                <div className="min-w-0 text-[13px] leading-5">
                  <TenantProtectionLink className="font-medium text-foreground underline decoration-dotted underline-offset-4 hover:text-primary hover:decoration-solid">
                    Money-back Promise
                  </TenantProtectionLink>
                  <p className="text-pretty text-muted-foreground">
                    Fake, taken or not as listed? Tell us within 30 days for your money back or 30
                    free days.
                  </p>
                </div>
              </div>

              <details className="group mt-2 text-center text-xs text-muted-foreground">
                <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 font-medium hover:text-foreground">
                  Who you're paying
                  <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
                </summary>
                <p className="text-pretty leading-5">
                  You pay Instay Homes Limited (PACRA no. {company.registrationNumber}). We never
                  ask for your PIN. <WhyPayLink className="text-[13px]" />
                </p>
                <AccessReassurance className="mt-2" />
              </details>
            </>
          )}

          <div className={cn(offerB && "mt-3 flex flex-wrap items-center justify-center gap-x-4")}>
            {offerB && (
              <SendToParent
                home={offerB}
                price={lowestPrice}
                onClick={() =>
                  posthog?.capture("plans_not_ready_clicked", {
                    action: "parent",
                    home_id: offerB.id,
                  })
                }
              />
            )}
            {(!isIntl || payStep) && askLink && (
              <a
                href={askLink}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  posthog?.capture("plans_whatsapp_clicked", {
                    plan_id: plan.id,
                    home_id: home?.id,
                    signed_in: Boolean(user),
                  })
                }
                className={
                  offerB
                    ? quietLink
                    : inOffer
                      ? cn(button.ghost, "mt-2 w-full")
                      : cn(outlineButton, "mt-4")
                }
              >
                {!offerB && <WhatsAppIcon className="size-4 text-[#128C4A]" />}{" "}
                {inOffer ? "Have a question? Ask us" : "Not sure yet? Ask us on WhatsApp"}
              </a>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

/**
 * What the plan includes. Always open on desktop, where there is room; on phones it starts
 * closed so the price and the pay form stay close together.
 */
function PlanIncludes({ features }: { features: readonly string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="plan-includes"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between px-4 text-left text-[13px] font-medium lg:hidden"
      >
        What's included
        <ChevronDown
          className={cn("size-4 transition-transform duration-150 ease-out", open && "rotate-180")}
        />
      </button>
      <p className="hidden px-4 pt-3 text-[13px] font-medium lg:block">What's included</p>
      <ul
        id="plan-includes"
        className={cn("space-y-2.5 px-4 pb-4 pt-1 text-sm lg:block lg:pt-2.5", !open && "hidden")}
      >
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5">
            <PlanTick />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────── "Change" → compare plans ───────────── */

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

      <div className="mx-auto mt-4 flex max-w-md justify-end lg:max-w-none">
        <RentCurrencyControl helperText="Only ZMW plans are converted; International is priced in USD." />
      </div>

      <div className="mx-auto mt-5 grid max-w-md gap-3 lg:max-w-none lg:grid-cols-3 lg:items-stretch">
        {plans.map((option) => {
          const recommended = option.id === checkoutPopularPlanId;
          const intl = option.id === "international";
          const selected = option.id === current.id;
          const pricePercent = intl ? null : promoPercent(applied, option.id as PlanId);
          const price = discountedPrice(option, pricePercent);
          const priceAmount = pricePercent
            ? Math.round(option.amount * (1 - pricePercent / 100))
            : option.amount;
          return (
            <PlanCard
              key={option.id}
              plan={option}
              badge={recommended ? "recommended" : intl ? "international" : "standard"}
              badgeLabel={checkoutBadge(option.id)}
              highlight={recommended}
              selected={selected}
              priceAmount={priceAmount}
              price={
                <>
                  {price}
                  {percent && !intl && (
                    <s className="ml-2 align-middle font-sans text-sm font-normal text-muted-foreground">
                      {option.price}
                    </s>
                  )}
                </>
              }
              billing={intl ? intlBilling : billingLine}
              action={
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
              }
              features={
                <ul className="mt-4 flex-1 space-y-3 text-left">
                  {planPitch[option.id].features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm">
                      <PlanTick />
                      {feature}
                    </li>
                  ))}
                  {/* International is invoiced in USD after choosing, so the mobile-money refund in the Terms doesn't apply yet. */}
                  {!intl &&
                    !planPitch[option.id].features.some((f) => f.includes("Money-back")) && (
                      <li className="flex items-start gap-2.5 text-sm">
                        <PlanTick />
                        Covered by our Money-back Promise
                      </li>
                    )}
                </ul>
              }
              footer={
                intl ? (
                  "No payment until you choose"
                ) : (
                  <PromoCode applied={applied} onApply={setApplied} />
                )
              }
            />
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

/* ───────────── paid → thank-you, confetti and optional WhatsApp ───────────── */

const paidTeamChat = teamChatLink("Hi Instay Homes, I've just paid for access and need some help.");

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
  const status = usePlusStatus();
  const until = status.state === "active" || status.state === "ending" ? status.endsAt : null;

  useEffect(() => {
    if (home) recordContact(home.id);
  }, [home]);

  return (
    <div
      className="mx-auto max-w-md py-5 text-center animate-in fade-in zoom-in-95 duration-250 ease-out"
      aria-live="polite"
    >
      <Confetti id={receipt.reference} />
      <img
        src={snoopyThankYou}
        alt="Snoopy hugging a heart"
        width={120}
        height={120}
        className="mx-auto size-[120px]"
      />
      <h1 className="type-page mt-3">Thank you for choosing Instay Homes</h1>
      <p className="mt-1 text-muted-foreground">
        {until ? `Your access is active until ${shortDate(until)}.` : "Your access is active."}{" "}
        We’re glad to be part of your housing search.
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
      <Link to={returnTo} className={cn(outlineButton, onWhatsApp || home ? "mt-2" : "mt-6")}>
        Back to the listing
      </Link>
      <TickList
        className="mt-6 text-left text-[14px]"
        items={[
          onWhatsApp || !home
            ? "Message landlords directly on WhatsApp."
            : `${home.landlord.firstName} takes calls, not WhatsApp. Call to arrange a viewing.`,
          "See the room in person before you pay any rent or deposit.",
        ]}
      />
      <div className="mt-6 rounded-2xl border bg-card p-4 text-left">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">Payment receipt</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-xs font-medium text-success">
            <Check className="size-3.5" /> Verified
          </span>
        </div>
        <dl className="mt-3 divide-y text-[13px] tabular-nums">
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-muted-foreground">Plan</dt>
            <dd className="text-right font-medium">{receipt.plan.name}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-muted-foreground">Paid</dt>
            <dd className="font-medium">{receipt.plan.price}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-muted-foreground">
              {receipt.card ? "Payment method" : "Mobile money"}
            </dt>
            <dd className="font-medium">{receipt.card ? "Card" : `+260 ${receipt.phone}`}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-muted-foreground">Reference</dt>
            <dd className="break-all text-right font-medium">{receipt.reference}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-muted-foreground">Receipt sent to</dt>
            <dd className="break-all text-right font-medium">{receipt.email}</dd>
          </div>
        </dl>
      </div>
      <p className="mt-5 border-t pt-4 text-[13px] text-muted-foreground">
        We’re here if you need anything.{" "}
        {paidTeamChat ? (
          <>
            <a href={paidTeamChat} target="_blank" rel="noreferrer" className={inlineLink}>
              Chat with our team
            </a>
            , we reply {teamReplyTime}.
          </>
        ) : (
          `Our team replies ${teamReplyTime}.`
        )}
      </p>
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
  unconfirmed: {
    title: "We couldn't confirm the payment request",
    body: "Check your phone for a mobile-money prompt and check whether money was taken. Don't pay again if you see a pending request or debit. If you're unsure, contact our team before retrying.",
  },
  failed: {
    title: "Payment didn't go through",
    body: "Your mobile money provider didn't complete the payment. This usually means the balance was too low or the network timed out.",
  },
  declined: {
    title: "Payment declined",
    body: "The request was declined on your phone, so nothing was paid.",
  },
  cancelled: {
    title: "Payment status not confirmed",
    body: "You stopped waiting, but the payment may still complete. If you approved on your phone, don't pay again. Return here to check the status.",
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
      <p className="mt-1 text-muted-foreground">{result.reason ?? copy.body}</p>

      <dl className="mt-5 divide-y rounded-2xl border bg-card px-4 text-left tabular-nums">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-foreground">Amount</dt>
          <dd className="font-medium">{result.plan.price}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-foreground">From</dt>
          <dd className="font-medium">{result.phone ? `+260 ${result.phone}` : "Card"}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted-foreground">Charged</dt>
          <dd className="font-medium">
            {result.kind === "cancelled" || result.kind === "unconfirmed"
              ? "Not confirmed"
              : "Nothing"}
          </dd>
        </div>
        {result.reference && (
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">Reference</dt>
            <dd className="break-all text-right font-medium">{result.reference}</dd>
          </div>
        )}
      </dl>

      {result.kind === "cancelled" ? (
        <button type="button" onClick={onTryAgain} className={cn(mainButton, "mt-5")}>
          Check payment status again
        </button>
      ) : (
        <button type="button" onClick={onTryAgain} className={cn(mainButton, "mt-5")}>
          {result.kind === "unconfirmed" ? "Try again after checking your phone" : "Try again"}
        </button>
      )}
      {result.kind === "unconfirmed" && (
        <Link to="/contact" className={cn(outlineButton, "mt-2")}>
          Contact our team
        </Link>
      )}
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
          <button type="button" onClick={onBack} aria-label="Back" className={back}>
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
  messageLandlord = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** They tapped "Message the landlord", so the form says why it is asking them to sign up. */
  messageLandlord?: boolean;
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
          <Title className="type-subtitle">
            {messageLandlord && title === "Create your account"
              ? "Create your account to message the landlord"
              : title}
          </Title>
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

/** "971234567" → "0971234567"; anything else is left as the person saved it. */
function localZambianNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 9 && !digits.startsWith("0") ? `0${digits}` : raw.trim();
}

type CardDetails = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  zip: string;
  country: string;
};

/** Billing details Lipila requires. The card number itself is typed on Lipila's secure page. */
function CardDetailsFields({
  value,
  onChange,
}: {
  value: CardDetails;
  onChange: (next: CardDetails) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const known = Boolean(value.firstName && value.lastName && value.phone);
  const field = (
    key: keyof CardDetails,
    label: string,
    extra: {
      autoComplete?: string;
      type?: string;
      maxLength?: number;
      placeholder?: string;
      inputMode?: "text" | "tel" | "numeric";
    } = {},
  ) => (
    <label className="block text-[13px] font-medium">
      {label}
      <input
        required
        type={extra.type ?? "text"}
        inputMode={extra.inputMode}
        autoComplete={extra.autoComplete}
        placeholder={extra.placeholder}
        maxLength={extra.maxLength ?? 120}
        value={value[key]}
        onChange={(event) => onChange({ ...value, [key]: event.target.value })}
        className={`${input} mt-1 h-12 rounded-xl font-normal`}
      />
    </label>
  );
  return (
    <div className="space-y-3">
      <ol className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <li className="flex items-center gap-1.5 text-foreground">
          <span className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] text-background">
            1
          </span>
          Your details
        </li>
        <li aria-hidden="true" className="h-px flex-1 bg-border" />
        <li className="flex items-center gap-1.5">
          <span className="grid size-5 place-items-center rounded-full border border-muted-foreground/50 text-[11px]">
            2
          </span>
          Card on Lipila's secure page
        </li>
      </ol>
      <p className="text-base font-semibold">Billing details</p>

      {known && !editing ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border bg-card px-3.5 py-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Paying as</p>
            <p className="truncate font-semibold">
              {value.firstName} {value.lastName}
            </p>
            <p className="text-[13px] text-muted-foreground">{value.phone}</p>
          </div>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={`text-sm font-semibold text-primary underline underline-offset-4 ${textButton}`}
          >
            Edit
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            {field("firstName", "First name", { autoComplete: "given-name", maxLength: 60 })}
            {field("lastName", "Last name", { autoComplete: "family-name", maxLength: 60 })}
          </div>
          {field("phone", "Phone number", {
            type: "tel",
            inputMode: "tel",
            autoComplete: "tel",
            maxLength: 18,
            placeholder: "097 123 4567",
          })}
        </div>
      )}

      {field("address", "Billing address", {
        autoComplete: "street-address",
        placeholder: "House number and street",
      })}
      <div className="grid grid-cols-[3fr_2fr] gap-2.5">
        {field("city", "City", { autoComplete: "address-level2", maxLength: 60 })}
        {field("zip", "Postcode", { autoComplete: "postal-code", maxLength: 12 })}
      </div>
      {countryOpen || value.country.toUpperCase() !== "ZM" ? (
        <div className="max-w-40">
          {field("country", "Country code", { autoComplete: "country", maxLength: 2 })}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">
          Country: <span className="font-semibold text-foreground">Zambia</span>{" "}
          <button
            type="button"
            onClick={() => setCountryOpen(true)}
            className={`font-semibold text-primary underline underline-offset-4 ${textButton}`}
          >
            Change
          </button>
        </p>
      )}
      <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        Your bank asks for billing details. You type your card number on Lipila's secure page. We
        never see it.
      </p>
    </div>
  );
}

function NetworkHint({
  phone,
  bad,
  network,
  remembered,
}: {
  phone: string;
  bad: boolean;
  network: Network | null;
  remembered: boolean;
}) {
  if (bad) {
    return (
      <span className="text-destructive">
        Enter a full Airtel, MTN or Zamtel number, like 97 123 4567.
      </span>
    );
  }
  if (network && localDigits(phone).length >= 2) {
    return (
      <span className="font-medium text-success">
        ✓ {networkNames[network]}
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

/** For a number in a range we don't know yet: the student tells us the network instead of being stuck. */
function NetworkPicker({
  value,
  missing,
  onChange,
}: {
  value: Network | null;
  missing: boolean;
  onChange: (network: Network) => void;
}) {
  return (
    <fieldset className="mt-3">
      <legend className={cn("text-[13px] font-medium", missing && "text-destructive")}>
        Which network is this number on?
      </legend>
      <div className="mt-1.5 grid grid-cols-3 gap-2">
        {(["airtel", "mtn", "zamtel"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className={cn(
              button.outline,
              "h-11 w-full px-2",
              value === id && "border-primary bg-tint text-primary",
            )}
          >
            {{ airtel: "Airtel", mtn: "MTN", zamtel: "Zamtel" }[id]}
          </button>
        ))}
      </div>
    </fieldset>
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
            Switch to Assisted · {planById("assisted")?.price}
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
    `Hi Instay Homes! I'd like help finding a home. Ref ${request.reference}.`,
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
