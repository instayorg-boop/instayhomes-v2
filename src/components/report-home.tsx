// "Report this home": a short form in a drawer (phones) or a wide window (desktop), then a thank-you.
import { Link } from "@tanstack/react-router";
import { usePostHog } from "@posthog/react";
import { Check, Flag, Lock, X } from "@/components/icons";
import { button, input, link as inlineLink } from "@/components/calm-ui";
import { useEffect, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { addReport } from "@/lib/activity";
import type { Home } from "@/lib/homes";
import { usePlus } from "@/lib/plus";

const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
// The window leaves a little faster than it arrives.
const dialogMotion = "ease-out data-[state=closed]:duration-150";
// The dialog's built-in close X, moved to the top-left.
const closeButton =
  "[&>button:last-child]:left-3 [&>button:last-child]:right-auto [&>button:last-child]:top-3 [&>button:last-child]:rounded-full [&>button:last-child]:p-2";
const formId = "report-home-form";

const reasons = [
  "It's fake or a scam",
  "It's already taken",
  "Photos or details aren't true",
  "The price is different",
  "The landlord asked for money before a viewing",
  "Something else",
];

export function ReportHomeButton({ home, className = "" }: { home: Home; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${button.ghost} ${className}`}
      >
        <Flag className="size-4" /> Report this home
      </button>
      <ReportHome home={home} open={open} onOpenChange={setOpen} />
    </>
  );
}

function ReportHome({
  home,
  open,
  onOpenChange,
}: {
  home: Home;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const plan = usePlus();
  const posthog = usePostHog();
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) return;
    const reset = window.setTimeout(() => {
      setReason(null);
      setDetails("");
      setSent(false);
      setError(null);
      setBusy(false);
    }, 300);
    return () => window.clearTimeout(reset);
  }, [open]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reason) return;
    setBusy(true);
    setError(null);
    void addReport({ homeId: home.id, reason, details: details.trim() }).then((res) => {
      setBusy(false);
      if (res.error) setError(res.error);
      else {
        setSent(true);
        posthog?.capture("home_reported", { home_id: home.id, reason });
      }
    });
  };

  const protectionReason = reason === reasons[0] || reason === reasons[1] || reason === reasons[2];
  const title = sent ? "Thanks for telling us" : "Report this home";
  const description = sent
    ? "Our team checks every report within 24 hours and takes homes down when they break our rules."
    : `What's wrong with ${home.title}?`;

  const body = sent ? (
    <div className="space-y-4 animate-in fade-in duration-200 ease-out">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-success/10 text-success animate-in zoom-in-90 duration-250 ease-out">
        <Check className="size-6" />
      </span>
      <p className="text-pretty text-center text-muted-foreground">{description}</p>
      {plan && protectionReason && (
        <div className="rounded-xl bg-tint p-4">
          <p className="type-subtitle">Paid for Plus because of this home?</p>
          <p className="mt-1 text-pretty text-[13px] text-muted-foreground">
            If we confirm it, you can get your money back or 30 free days.
          </p>
          <Link
            to="/claim"
            search={{ home: home.id }}
            className={`mt-1 inline-flex min-h-9 items-center rounded-md ${inlineLink} ${focusRing}`}
          >
            Ask for a refund or credit
          </Link>
        </div>
      )}
    </div>
  ) : (
    <form id={formId} onSubmit={submit} className="space-y-4">
      <p className="text-pretty text-muted-foreground">{description}</p>
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="sr-only">Reason</legend>
        {reasons.map((option) => {
          const on = reason === option;
          return (
            <label
              key={option}
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 font-medium transition-[background-color,border-color,scale] duration-150 ease-out active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${
                on ? "border-primary bg-muted" : "hover:border-foreground/25"
              }`}
            >
              <input
                type="radio"
                name="reason"
                value={option}
                checked={on}
                onChange={() => setReason(option)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${on ? "border-primary" : "border-foreground/25"}`}
              >
                {on && <span className="size-2 rounded-full bg-primary" />}
              </span>
              {option}
            </label>
          );
        })}
      </fieldset>
      <label className="block">
        <span className="font-medium">
          Tell us more <span className="font-normal text-muted-foreground">(optional)</span>
        </span>
        <textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          rows={4}
          placeholder="What happened? Dates, amounts and names help."
          className={`${input} mt-1.5 block h-auto min-h-24 resize-none py-2`}
        />
      </label>
      {error && (
        <p role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      )}
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="size-3.5" /> The landlord isn't told who reported.
      </p>
    </form>
  );

  const footer = (
    <div className="flex shrink-0 items-center justify-end gap-2 border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {sent ? (
        <button type="button" onClick={() => onOpenChange(false)} className={button.primary}>
          Done
        </button>
      ) : (
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={button.outline}>
            Cancel
          </button>
          <button type="submit" form={formId} disabled={!reason || busy} className={button.primary}>
            {busy ? "Sending" : "Send report"}
          </button>
        </>
      )}
    </div>
  );
  const scroller = "min-h-0 flex-1 overflow-y-auto overscroll-contain p-5";
  const headerClass =
    "relative flex min-h-14 shrink-0 items-center justify-center border-b px-14 py-2 text-center";

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[92svh] rounded-t-2xl">
          <div className={headerClass}>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close"
              className="absolute left-3 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <DrawerTitle className="type-subtitle">{title}</DrawerTitle>
          </div>
          <DrawerDescription className="sr-only">{description}</DrawerDescription>
          <div className={scroller}>{body}</div>
          {footer}
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // A half-filled report isn't thrown away by a stray click outside.
        onInteractOutside={(event) => event.preventDefault()}
        className={`flex max-h-[min(85dvh,780px)] max-w-[568px] flex-col gap-0 overflow-hidden p-0 shadow-xl sm:rounded-2xl ${closeButton} ${dialogMotion}`}
      >
        <div className={headerClass}>
          <DialogTitle className="type-subtitle">{title}</DialogTitle>
        </div>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        <div className={scroller}>{body}</div>
        {footer}
      </DialogContent>
    </Dialog>
  );
}
