// "Report this home": a short form in a drawer (phones) or a wide window (desktop), then a thank-you.
import { Link } from "@tanstack/react-router";
import { Check, Flag, Loader2, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { addReport } from "@/lib/activity";
import type { Home } from "@/lib/homes";
import { usePlus } from "@/lib/plus";

const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const press = `transition-[scale,background-color,border-color,color,opacity] duration-150 ease-out active:scale-[0.97] disabled:active:scale-100 ${focusRing}`;
// The window leaves a little faster than it arrives.
const dialogMotion = "ease-out data-[state=closed]:duration-150";
// The dialog's built-in close X, restyled as the round grey button used on the login page and menus.
const closeButton =
  "[&>button:last-child]:right-6 [&>button:last-child]:top-6 [&>button:last-child]:flex [&>button:last-child]:size-10 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-muted [&>button:last-child]:opacity-100 [&>button:last-child]:transition-[scale,background-color] [&>button:last-child]:duration-150 [&>button:last-child]:ease-out [&>button:last-child]:hover:bg-foreground/10 [&>button:last-child]:active:scale-95 [&>button:last-child_svg]:size-5";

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
        className={`inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 ${press} ${className}`}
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
      else setSent(true);
    });
  };

  const protectionReason = reason === reasons[0] || reason === reasons[1] || reason === reasons[2];
  const title = sent ? "Thanks for telling us" : "Report this home";
  const description = sent
    ? "Our team checks every report within 24 hours and takes homes down when they break our rules."
    : `What's wrong with ${home.title}?`;

  const body = sent ? (
    <div className="space-y-4 animate-in fade-in duration-200 ease-out">
      <span className="flex size-12 items-center justify-center rounded-full bg-emerald-600/10 text-emerald-600 animate-in zoom-in-90 duration-250 ease-out">
        <Check className="size-6" />
      </span>
      {plan && protectionReason && (
        <div className="rounded-xl bg-primary/10 p-4 text-sm">
          <p className="font-semibold">Paid for Plus because of this home?</p>
          <p className="mt-1 text-pretty text-muted-foreground">
            If we confirm it, you can get your money back or 30 free days.
          </p>
          <Link
            to="/claim"
            search={{ home: home.id }}
            className={`mt-2 inline-flex min-h-10 items-center rounded-sm font-semibold text-primary underline underline-offset-4 ${focusRing}`}
          >
            Ask for a refund or credit
          </Link>
        </div>
      )}
      <button
        type="button"
        onClick={() => onOpenChange(false)}
        className={`inline-flex h-12 w-full items-center justify-center rounded-full bg-foreground px-5 font-semibold text-background hover:bg-foreground/90 ${press}`}
      >
        Done
      </button>
    </div>
  ) : (
    <form onSubmit={submit} className="space-y-7">
      {/* Reasons as pills: the picked one fills dark with a tick, like the filters elsewhere. */}
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Reason</legend>
        {reasons.map((option) => {
          const on = reason === option;
          return (
            <label
              key={option}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${
                on ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10"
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
              {on && (
                <Check className="-ml-0.5 size-4 animate-in fade-in zoom-in-75 duration-150 ease-out" />
              )}
              {option}
            </label>
          );
        })}
      </fieldset>
      <label className="block">
        <span className="text-sm font-semibold">
          Tell us more <span className="font-normal text-muted-foreground">(optional)</span>
        </span>
        <textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          rows={4}
          placeholder="What happened? Dates, amounts and names help."
          className="mt-2 block w-full resize-none rounded-2xl border border-transparent bg-muted px-4 py-3 text-base outline-none transition-[background-color,border-color,box-shadow] duration-150 ease-out placeholder:text-muted-foreground/80 focus:border-foreground/20 focus:bg-background focus:shadow-[0_0_0_4px_var(--color-muted)]"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className={isMobile ? "flex flex-col gap-3" : "flex items-center justify-between gap-4"}>
        <p
          className={`flex items-center gap-1.5 text-[13px] text-muted-foreground ${isMobile ? "order-2 justify-center" : ""}`}
        >
          <Lock className="size-3.5" /> The landlord isn't told who reported.
        </p>
        <button
          type="submit"
          disabled={!reason || busy}
          className={`inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary ${isMobile ? "w-full" : ""} ${press}`}
        >
          {busy && <Loader2 className="size-5 animate-spin" />} {busy ? "Sending…" : "Send report"}
        </button>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[92svh]">
          <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <DrawerTitle className="text-[22px] font-medium tracking-[-0.045em]">
              {title}
            </DrawerTitle>
            <DrawerDescription className="mb-5 mt-1 text-pretty text-sm text-muted-foreground">
              {description}
            </DrawerDescription>
            {body}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[90svh] gap-6 overflow-y-auto rounded-3xl border-0 p-9 shadow-soft ${closeButton} ${dialogMotion} ${sent ? "max-w-md" : "max-w-190"}`}
      >
        <div className="flex items-center gap-4 pr-6">
          {!sent && (
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Flag className="size-5" />
            </span>
          )}
          <div className="min-w-0">
            <DialogTitle className="text-balance text-[24px] font-medium leading-tight tracking-[-0.045em]">
              {title}
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-pretty text-[15px] text-muted-foreground">
              {description}
            </DialogDescription>
          </div>
        </div>
        {body}
      </DialogContent>
    </Dialog>
  );
}
