// Task windows for a report: resolve (with what was done), dismiss and reopen. Each is a
// ResponsiveModal: a wide window on desktop with the report on the left and the form on the right,
// a bottom drawer on phones. The Reports page renders one <ReportTasks> and every button opens it.
import { AlertTriangle, Check, CheckCircle2, EyeOff, RotateCcw, XCircle } from "@/components/admin-icons";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  dangerButton,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
  softField,
} from "@/components/admin-overlay";
import { Label } from "@/components/admin-users-kit";
import { RoundIcon } from "@/components/admin-reports-kit";
import { Switch } from "@/components/ui/switch";
import {
  kindLabel,
  moveError,
  moveReport,
  outcomeLabel,
  outcomesFor,
  problemOf,
  requestedLabel,
  reportById,
  useReportsDb,
  type AdminReport,
  type ReportOutcome,
} from "@/lib/admin-reports";
import { listingById, setListingStatus, useListingDb } from "@/lib/admin-listings";
import { useCan } from "@/lib/admin-team";
import { fmtDate, useAdminDb } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export type ReportTask = { to: "resolved" | "dismissed" | "open"; reportId: string };

const outcomeHint: Record<ReportOutcome, string> = {
  "listing-hidden": "Taken off the site until it's fixed",
  "landlord-warned": "Told the landlord what to fix",
  "refund-given": "Their money back",
  "credit-given": "More days of access",
  "no-action": "Checked, nothing to change",
};

/** Renders whichever task is open. Keeps the last one while the window animates closed. */
export function ReportTasks({ task, onClose }: { task: ReportTask | null; onClose: () => void }) {
  const db = useReportsDb();
  const [last, setLast] = useState<ReportTask | null>(task);
  // A fresh form each time a task opens, but the same one while it animates closed.
  const [opened, setOpened] = useState(0);
  if (task && task !== last) {
    setLast(task);
    setOpened((n) => n + 1);
  }
  const t = task ?? last;
  if (!t) return null;
  const r = reportById(db, t.reportId);
  if (!r) return null;
  return <MoveModal key={opened} report={r} to={t.to} open={task !== null} onClose={onClose} />;
}

function MoveModal({
  report: r,
  to,
  open,
  onClose,
}: {
  report: AdminReport;
  to: ReportTask["to"];
  open: boolean;
  onClose: () => void;
}) {
  const can = useCan();
  const users = useAdminDb();
  const listings = useListingDb();
  const listing = r.homeId ? listingById(listings, r.homeId) : null;
  const canHide = can("listings") && listing?.status === "live";
  const suggested: ReportOutcome | null =
    r.kind === "claim" ? (r.requestedOutcome === "credit" ? "credit-given" : "refund-given") : null;
  const [outcome, setOutcome] = useState<ReportOutcome | null>(
    to === "resolved" ? suggested : null,
  );
  const [hide, setHide] = useState(true);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const formId = "report-move-form";
  const ids = useId();
  const found = users.users.find((u) => u.id === r.userId);
  const reporter = found ?? (r.userName ? { name: r.userName } : undefined);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { outcome, note };
    const err = moveError(r, to, input);
    if (err) return setError(err);
    const res = moveReport(r.id, to, input);
    if (!res.ok) return setError(res.error);
    if (to === "resolved" && outcome === "listing-hidden" && canHide && hide && listing) {
      setListingStatus(listing.id, "hidden", [], `From a report: ${note.trim()}`);
      toast.success(`Resolved, and ${listing.title} is hidden`);
    } else {
      toast.success(to === "resolved" ? "Resolved" : to === "dismissed" ? "Dismissed" : "Reopened");
    }
    onClose();
  };

  const copy = {
    resolved: {
      title: "Resolve this report",
      desc: "Say what was done. The note goes in the activity log.",
      button: "Resolve",
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    },
    dismissed: {
      title: "Dismiss this report",
      desc: "For reports that turn out not to be a problem. Say why.",
      button: "Dismiss",
      icon: XCircle,
      tone: "bg-muted text-foreground/70",
    },
    open: {
      title: "Reopen this report",
      desc: "Say why it needs another look.",
      button: "Reopen",
      icon: RotateCcw,
      tone: "bg-primary/10 text-primary",
    },
  }[to];

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      size={to === "resolved" ? "lg" : "md"}
      icon={<RoundIcon icon={copy.icon} tone={copy.tone} />}
      title={copy.title}
      description={copy.desc}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            className={to === "dismissed" ? dangerButton : primaryButton}
          >
            {copy.button}
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className="grid gap-6 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-8"
      >
        {/* Left: the report itself, so the decision is made with it in view. */}
        <aside className="space-y-4">
          <div className="rounded-3xl bg-muted/60 p-5">
            <p className="text-[13px] font-medium text-muted-foreground">
              {kindLabel[r.kind]}
              {r.reference ? ` · ${r.reference}` : ""}
            </p>
            <p className="mt-1 font-semibold">
              {problemOf(r)}: {r.homeName}
            </p>
            {r.details && (
              <p className="mt-3 text-pretty text-sm text-foreground/85">“{r.details}”</p>
            )}
            <p className="mt-3 text-[13px] text-muted-foreground">
              {reporter?.name ?? "A student"} · {fmtDate(r.createdAt)}
              {r.requestedOutcome && (
                <>
                  {" "}
                  · asked for{" "}
                  <span className="font-semibold text-foreground">
                    {requestedLabel[r.requestedOutcome].toLowerCase()}
                  </span>
                </>
              )}
            </p>
          </div>
          {to === "resolved" && (outcome === "refund-given" || outcome === "credit-given") && (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-pretty text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              This only records the decision. Do the{" "}
              {outcome === "refund-given" ? "refund (Payments, then Refund)" : "extension (Extend)"}{" "}
              on {reporter ? `${reporter.name.split(" ")[0]}'s` : "their"} page in Users, so the
              money and access are updated.
            </p>
          )}
        </aside>

        {/* Right: the decision. */}
        <div className="space-y-6">
          {to === "resolved" && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">What was done</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {outcomesFor(r.kind).map((o) => {
                  const on = o === outcome;
                  return (
                    <label
                      key={o}
                      className={cn(
                        "relative flex min-h-14 cursor-pointer flex-col justify-center rounded-2xl border px-4 py-3 pr-10 transition-[scale,background-color,border-color,box-shadow] duration-150 ease-out active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                        on
                          ? "border-foreground bg-foreground/[0.03] shadow-[inset_0_0_0_1px_var(--color-foreground)]"
                          : "hover:border-foreground/40",
                      )}
                    >
                      <input
                        type="radio"
                        name={`${ids}-outcome`}
                        value={o}
                        checked={on}
                        onChange={() => {
                          setOutcome(o);
                          setError("");
                        }}
                        className="sr-only"
                      />
                      <span className="text-sm font-semibold">{outcomeLabel[o]}</span>
                      <span className="text-[13px] text-muted-foreground">
                        {o === suggested ? "What they asked for" : outcomeHint[o]}
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "absolute right-3 top-3 flex size-5 items-center justify-center rounded-full transition-opacity duration-150",
                          on ? "bg-foreground text-background opacity-100" : "opacity-0",
                        )}
                      >
                        <Check className="size-3" />
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {to === "resolved" && outcome === "listing-hidden" && canHide && listing && (
            <div className="flex items-center gap-4 rounded-2xl border px-4 py-3">
              <EyeOff className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <label htmlFor={`${ids}-hide`} className="min-w-0 flex-1 cursor-pointer text-sm">
                <span className="block font-semibold">Hide {listing.title} now</span>
                <span className="block text-[13px] text-muted-foreground">
                  Students stop seeing it straight away. Put it back live from Listings.
                </span>
              </label>
              <Switch
                id={`${ids}-hide`}
                checked={hide}
                onCheckedChange={setHide}
                className="h-6 w-11 data-[state=checked]:bg-foreground [&>span]:size-5 [&>span]:data-[state=checked]:translate-x-5"
              />
            </div>
          )}

          <div>
            <Label htmlFor={`${ids}-note`} hint="Goes in the log">
              {to === "resolved"
                ? "What you found and did"
                : to === "dismissed"
                  ? "Why it's not a problem"
                  : "Why it needs another look"}
            </Label>
            <textarea
              id={`${ids}-note`}
              rows={4}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setError("");
              }}
              placeholder={
                to === "resolved"
                  ? "e.g. Called the landlord, he's fixed the price on the listing"
                  : to === "dismissed"
                    ? "e.g. Visited with the landlord. The rooms match the photos."
                    : "e.g. She says the landlord is asking for more again"
              }
              className={cn(softField, "resize-none")}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${ids}-error` : undefined}
            />
          </div>
          {error && (
            <p
              id={`${ids}-error`}
              role="alert"
              className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
            </p>
          )}
        </div>
      </form>
    </ResponsiveModal>
  );
}
