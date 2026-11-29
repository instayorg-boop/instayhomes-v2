// "Report this home": a short form in a drawer (phones) or small window (desktop), then a thank-you.
import { Link } from "@tanstack/react-router";
import { Check, Flag, Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { addReport } from "@/lib/activity";
import type { Home } from "@/lib/homes";
import { usePlus } from "@/lib/plus";

const press = "transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]";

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
      <button type="button" onClick={() => setOpen(true)} className={`inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4 ${className}`}>
        <Flag className="size-4" /> Report this home
      </button>
      <ReportHome home={home} open={open} onOpenChange={setOpen} />
    </>
  );
}

function ReportHome({ home, open, onOpenChange }: { home: Home; open: boolean; onOpenChange: (open: boolean) => void }) {
  const isMobile = useIsMobile();
  const plan = usePlus();
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (open) return;
    const reset = window.setTimeout(() => {
      setReason(null);
      setDetails("");
      setSent(false);
      setBusy(false);
    }, 300);
    return () => window.clearTimeout(reset);
  }, [open]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reason) return;
    setBusy(true);
    window.setTimeout(() => {
      addReport({ homeId: home.id, reason, details: details.trim() });
      setBusy(false);
      setSent(true);
    }, 600);
  };

  const protectionReason = reason === reasons[0] || reason === reasons[1] || reason === reasons[2];
  const title = sent ? "Thanks for telling us" : "Report this home";
  const description = sent
    ? "Our team checks every report within 24 hours and takes homes down when they break our rules."
    : `What's wrong with ${home.title}?`;

  const body = sent ? (
    <div className="space-y-4 animate-in fade-in duration-200">
      <span className="flex size-12 items-center justify-center rounded-full bg-emerald-600/10 text-emerald-600">
        <Check className="size-6" />
      </span>
      {plan && protectionReason && (
        <div className="rounded-xl bg-primary/10 p-4 text-sm">
          <p className="font-semibold">Paid for Plus because of this home?</p>
          <p className="mt-1 text-muted-foreground">Tenant Protection gives you a full refund or free unlock credit.</p>
          <Link to="/claim" search={{ home: home.id }} className="mt-3 inline-block font-semibold text-primary underline underline-offset-4">
            Ask for a refund or credit
          </Link>
        </div>
      )}
      <button type="button" onClick={() => onOpenChange(false)} className={`inline-flex w-full items-center justify-center rounded-md bg-foreground px-5 py-3.5 font-semibold text-background ${press}`}>
        Done
      </button>
    </div>
  ) : (
    <form onSubmit={submit} className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="sr-only">Reason</legend>
        {reasons.map((option) => (
          <label key={option} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-sm font-medium ${reason === option ? "border-foreground" : "hover:border-foreground/30"}`}>
            <input type="radio" name="reason" value={option} checked={reason === option} onChange={() => setReason(option)} className="size-4 accent-primary" />
            {option}
          </label>
        ))}
      </fieldset>
      <label className="block text-sm font-semibold">
        Tell us more <span className="font-normal text-muted-foreground">(optional)</span>
        <textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          rows={3}
          placeholder="What happened? Dates, amounts and names help."
          className="mt-2 w-full rounded-xl border-2 bg-background px-4 py-3 text-base font-normal outline-none focus:border-foreground"
        />
      </label>
      <button type="submit" disabled={!reason || busy} className={`inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3.5 font-semibold text-primary-foreground disabled:opacity-40 ${press}`}>
        {busy && <Loader2 className="size-5 animate-spin" />} {busy ? "Sending…" : "Send report"}
      </button>
      <p className="text-center text-xs text-muted-foreground">The landlord isn't told who reported.</p>
    </form>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[92svh]">
          <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <DrawerTitle className="text-xl font-extrabold tracking-[-0.03em]">{title}</DrawerTitle>
            <DrawerDescription className="mb-5 mt-1 text-sm text-muted-foreground">{description}</DrawerDescription>
            {body}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <div>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.03em]">{title}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">{description}</DialogDescription>
        </div>
        {body}
      </DialogContent>
    </Dialog>
  );
}
