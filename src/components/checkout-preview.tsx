// Redesigned payment screen, shown at /plans?preview=checkout. It never starts a payment: the real
// flow (sign-in, mobile money, status checks) stays in routes/plans.tsx until this is approved.
import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "@/components/icons";
import { button } from "@/components/calm-ui";
import { PlanTick } from "@/components/plan-card";
import { AirtelLogo, MtnLogo, ZamtelLogo } from "@/components/payment-logos";
import { VerifiedIcon } from "@/components/verified-badge";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { company } from "@/lib/company";
import { formatKwacha, placeName, type Home, type Room } from "@/lib/homes";
import { AGENT_VIEWING_FEE, EXAMPLE_VIEWINGS, planPitch } from "@/lib/plan-pitch";
import { intlBilling, intlPromise, type Plan } from "@/lib/plus";
import { cn } from "@/lib/utils";

type Step = "signed-out" | "pay" | "waiting";
const steps: [Step, string][] = [
  ["signed-out", "Signed out"],
  ["pay", "Ready to pay"],
  ["waiting", "Waiting on phone"],
];

export function CheckoutPreview({
  plan,
  home,
  room,
}: {
  plan: Plan;
  home: Home | null;
  room: Room | null;
}) {
  const [step, setStep] = useState<Step>("pay");
  const [phone, setPhone] = useState("");
  const isIntl = plan.id === "international";
  const pitch = planPitch[plan.id];
  const agentTotal = AGENT_VIEWING_FEE * EXAMPLE_VIEWINGS;
  const shownPhone = phone.trim() || "97 123 4567";

  return (
    <div className="mx-auto max-w-5xl animate-in fade-in duration-200 ease-out">
      {/* Preview-only switch: the three screens a student moves through. */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-2 text-xs">
        <span className="font-medium text-primary">
          Checkout redesign preview · no payment is made
        </span>
        <span role="tablist" aria-label="Preview state" className="flex gap-1">
          {steps.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={step === value}
              onClick={() => setStep(value)}
              className={cn(
                "rounded-full px-2.5 py-1 font-medium",
                step === value ? "bg-primary text-primary-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </span>
      </div>

      <ol
        className="mb-5 flex items-center gap-2 text-xs text-muted-foreground"
        aria-label="Progress"
      >
        <li className="flex items-center gap-1.5">
          <span className="flex size-5 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="size-3" strokeWidth={3} />
          </span>
          Plan chosen
        </li>
        <li aria-hidden className="h-px w-6 bg-border" />
        <li className="flex items-center gap-1.5 font-medium text-foreground">
          <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] text-primary-foreground">
            2
          </span>
          Pay once
        </li>
        <li aria-hidden className="h-px w-6 bg-border" />
        <li className="flex items-center gap-1.5">
          <span className="flex size-5 items-center justify-center rounded-full border text-[11px]">
            3
          </span>
          Chat with landlords
        </li>
      </ol>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8">
        {/* What you are buying: stays on screen while you pay. */}
        <section aria-label="Your pass" className="space-y-4 lg:col-start-1 lg:row-start-1">
          {home && (
            <div className="flex items-center gap-3 rounded-2xl border bg-card p-3">
              <img
                src={room?.images[0]?.src ?? home.photos[0]?.src}
                alt=""
                className="size-14 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">You're getting in touch about</p>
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
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border bg-card">
            <div className="flex items-start justify-between gap-4 p-5">
              <div>
                <p className="text-xs font-medium text-primary">{pitch.badge}</p>
                <h1 className="type-page mt-1">
                  {isIntl ? "International support" : `${plan.name} access pass`}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isIntl ? intlBilling : "One payment · 30 days · never renews"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="type-stat">{plan.price}</p>
                <p className="text-xs text-muted-foreground">{plan.currency}</p>
                <Link
                  to="/plans"
                  search={{ preview: "checkout", view: "plans", plan: plan.id }}
                  className="mt-1 inline-block text-[13px] font-medium text-primary underline-offset-4 hover:underline"
                >
                  Change plan
                </Link>
              </div>
            </div>
            <ul className="hidden space-y-2.5 border-t p-5 text-sm lg:block">
              {pitch.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <PlanTick />
                  {feature}
                </li>
              ))}
            </ul>
            <details className="group border-t lg:hidden">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-5 text-sm font-medium">
                What's included
                <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="space-y-2.5 px-5 pb-4 text-sm">
                {pitch.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <PlanTick />
                    {feature}
                  </li>
                ))}
              </ul>
            </details>
            {!isIntl && (
              <p className="border-t bg-tint px-5 py-3 text-[13px] text-primary">
                Street agents often charge K{AGENT_VIEWING_FEE} a gate. {EXAMPLE_VIEWINGS} viewings
                is about K{agentTotal}. You pay {plan.price} once.
              </p>
            )}
          </div>
        </section>

        <section
          aria-label="Money-back Promise"
          className="order-3 lg:order-none lg:col-start-1 lg:row-start-2"
        >
          <div className="flex gap-3 rounded-2xl border border-success/25 bg-success/5 p-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
            <div className="text-sm">
              <p className="font-medium">Money-back Promise</p>
              <p className="mt-0.5 text-muted-foreground">
                If a home you contacted is fake, already taken or not as listed, tell us within your
                30 days. If we confirm it, choose your payment back or 30 free days.
              </p>
            </div>
          </div>
        </section>

        {/* The action. One card, one job per state. */}
        <section
          aria-label="Payment"
          className="order-2 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-4"
        >
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            {isIntl ? (
              <IntlBlock />
            ) : step === "signed-out" ? (
              <SignedOut price={plan.price} />
            ) : step === "waiting" ? (
              <Waiting phone={shownPhone} price={plan.price} onBack={() => setStep("pay")} />
            ) : (
              <PayForm
                plan={plan}
                phone={phone}
                onPhone={setPhone}
                onPay={() => setStep("waiting")}
              />
            )}
          </div>
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-3.5" aria-hidden /> Paid to {company.legalName}
            </span>
            <span>PACRA no. {company.registrationNumber}</span>
          </p>
          <p className="mt-1 text-center text-xs text-muted-foreground">
            Rent and deposits are paid to the landlord, never through Instay Homes.
          </p>
        </section>
      </div>
    </div>
  );
}

function Networks() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <MtnLogo className="size-6" />
      <AirtelLogo className="size-6" />
      <ZamtelLogo className="size-6" />
    </span>
  );
}

function SignedOut({ price }: { price: string }) {
  return (
    <>
      <h2 className="type-title">Create your account to pay</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Your pass and receipt are saved to your account, so you can find them any time. It takes
        under a minute, and you stay on this page to pay.
      </p>
      <button type="button" className={cn(button.primary, "mt-4 h-11 w-full text-[15px]")}>
        <Mail className="size-4" /> Continue with email
      </button>
      <p className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Networks /> Next: pay {price} with mobile money
      </p>
      <WhatsAppAsk />
    </>
  );
}

function PayForm({
  plan,
  phone,
  onPhone,
  onPay,
}: {
  plan: Plan;
  phone: string;
  onPhone: (value: string) => void;
  onPay: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-title">Pay with mobile money</h2>
        <Networks />
      </div>

      <label className="mt-4 block text-sm font-medium">
        Mobile money number
        <span className="mt-1.5 flex h-11 items-center overflow-hidden rounded-xl border bg-card focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25">
          <span className="flex h-full items-center border-r px-3 text-sm tabular-nums text-muted-foreground">
            +260
          </span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            value={phone}
            onChange={(event) => onPhone(event.target.value)}
            placeholder="97 123 4567"
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-base tabular-nums outline-none! placeholder:text-muted-foreground/70 md:text-sm"
          />
        </span>
        <span className="mt-1.5 block text-xs font-normal text-muted-foreground">
          We send the payment prompt to this number. MTN, Airtel and Zamtel work.
        </span>
      </label>

      <p className="mt-3 text-[13px] text-muted-foreground">
        Receipt goes to <span className="font-medium text-foreground">student@example.com</span>{" "}
        <button
          type="button"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Change
        </button>
      </p>

      {/* The full price, before the button: no surprises after tapping Pay. */}
      <dl className="mt-4 space-y-2 rounded-xl bg-muted/60 p-3.5 text-sm">
        <Row label={`${plan.name} access · 30 days`} value={plan.price} />
        <Row label="Viewing fees" value="K0" good />
        <Row label="Agent fees" value="K0" good />
        <div className="flex items-baseline justify-between border-t pt-2 font-semibold">
          <dt>Total today</dt>
          <dd className="type-stat !text-xl">{plan.price}</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={onPay}
        className={cn(button.primary, "mt-4 h-12 w-full text-base")}
      >
        <Lock className="size-4" /> Pay {plan.price} with mobile money
      </button>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        One-time payment. It never renews. By paying you agree to the Instay Plus terms.
      </p>

      <ol className="mt-4 grid grid-cols-3 gap-2 border-t pt-4 text-center text-xs text-muted-foreground">
        {["Tap Pay", "Approve on your phone", "Your WhatsApp chat opens"].map((label, index) => (
          <li key={label} className="flex flex-col items-center gap-1.5">
            <span className="flex size-6 items-center justify-center rounded-full bg-tint text-[11px] font-medium text-primary">
              {index + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>
      <WhatsAppAsk />
    </>
  );
}

function Row({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("tabular-nums", good && "font-medium text-success")}>{value}</dd>
    </div>
  );
}

/** Shown after Pay is tapped. Mobile money is a wait, so say what to do and how to get unstuck. */
function Waiting({ phone, price, onBack }: { phone: string; price: string; onBack: () => void }) {
  return (
    <div aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full bg-tint text-primary">
          <Loader2 className="size-5 animate-spin" aria-hidden />
        </span>
        <div>
          <h2 className="type-title">Check your phone</h2>
          <p className="text-sm text-muted-foreground">Waiting for your approval</p>
        </div>
      </div>
      <p className="mt-4 text-sm">
        We sent a payment prompt for <span className="font-semibold">{price}</span> to{" "}
        <span className="font-semibold tabular-nums">+260 {phone}</span>. Open it and enter your PIN
        to approve.
      </p>
      <ol className="mt-4 space-y-2 rounded-xl bg-muted/60 p-3.5 text-sm">
        <li className="flex gap-2">
          <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          Most prompts arrive within a minute.
        </li>
        <li className="flex gap-2">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          Enter your PIN only in the mobile money prompt. We never ask for it anywhere else.
        </li>
      </ol>
      <p className="mt-4 text-sm font-medium">No prompt yet?</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-muted-foreground">
        <li>Check the number above is the one on your mobile money account.</li>
        <li>Make sure you have at least {price} and a signal.</li>
      </ul>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={onBack} className={cn(button.outline, "h-11")}>
          Use another number
        </button>
        <button type="button" className={cn(button.outline, "h-11")}>
          Send it again
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Nothing is charged until you approve on your phone.
      </p>
    </div>
  );
}

function IntlBlock() {
  return (
    <>
      <h2 className="type-title">A dedicated person will help you</h2>
      <p className="mt-1 text-sm text-muted-foreground">{intlPromise}</p>
      <p className="mt-3 text-sm text-muted-foreground">
        Choose a home first. You only receive an invoice after our team confirms the next step with
        you.
      </p>
      <button type="button" className={cn(button.primary, "mt-4 h-11 w-full text-[15px]")}>
        Talk to our team <ArrowRight className="size-4" />
      </button>
    </>
  );
}

function WhatsAppAsk(): ReactNode {
  return (
    <button type="button" className={cn(button.outline, "mt-4 h-11 w-full text-[15px]")}>
      <WhatsAppIcon className="size-4 text-[#128C4A]" /> Not sure yet? Ask us on WhatsApp
    </button>
  );
}
