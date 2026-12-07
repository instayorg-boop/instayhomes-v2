// Task windows for a user: give access (also "renew" and "they paid another way"), extend,
// end access and refund. Each is a ResponsiveModal: a centred window on desktop, a bottom
// drawer on phones. The list page renders one <UserTasks> and every button opens a task in it.
import {
  AlertTriangle,
  BadgeCheck,
  CalendarPlus,
  Search,
  UserRound,
  Undo2,
  Ban,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { StatusPill } from "@/components/admin-ui";
import {
  dangerButton,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
  softField,
} from "@/components/admin-overlay";
import { DateField, Label, OptionCards, OptionPills } from "@/components/admin-users-kit";
import { formatMoney } from "@/lib/admin-sample";
import { useCurrentAdmin } from "@/lib/admin-team";
import {
  addDays,
  endAccess,
  extendAccess,
  fmtDate,
  giveAccess,
  manualMethods,
  methodLabel,
  refundPayment,
  statusLabel,
  todayIso,
  useAdminDb,
  userPlan,
  userStatus,
  type AdminDb,
  type PaymentMethod,
} from "@/lib/admin-users";
import { plans, PLUS_DAYS, type PlanId } from "@/lib/plus";
import { universityById } from "@/lib/universities";
import { cn } from "@/lib/utils";

export type UserTask =
  | { kind: "give"; userId: string | null }
  | { kind: "extend"; userId: string }
  | { kind: "end"; userId: string }
  | { kind: "refund"; paymentId: string };

const roundIcon = (icon: ReactNode, tone = "bg-primary/10 text-primary") => (
  <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-full", tone)}>
    {icon}
  </span>
);

/** Renders whichever task is open. Keyed so each opening starts with a fresh form. */
export function UserTasks({ task, onClose }: { task: UserTask | null; onClose: () => void }) {
  const db = useAdminDb();
  // Keep the last task while the window animates closed.
  const [last, setLast] = useState<UserTask | null>(task);
  if (task && task !== last) setLast(task);
  const t = task ?? last;
  const open = task !== null;
  const onOpenChange = (o: boolean) => {
    if (!o) onClose();
  };
  if (!t) return null;
  const key = JSON.stringify(t);

  if (t.kind === "give")
    return (
      <GiveAccessModal
        key={key}
        db={db}
        open={open}
        onOpenChange={onOpenChange}
        userId={t.userId}
      />
    );

  if (t.kind === "refund") {
    const p = db.payments.find((x) => x.id === t.paymentId);
    const u = p && db.users.find((x) => x.id === p.userId);
    if (!p || !u) return null;
    return (
      <ReasonModal
        key={key}
        open={open}
        onOpenChange={onOpenChange}
        icon={roundIcon(<Undo2 className="size-5" />, "bg-destructive/10 text-destructive")}
        title={`Refund ${formatMoney(p.amount, p.currency)}`}
        description={`Send the money back to ${u.name} first (mobile money, bank or card provider). This records the refund and ends the access it paid for.`}
        confirm="Record refund"
        destructive
        placeholder="e.g. Paid twice by mistake"
        onConfirm={(reason) => {
          refundPayment(p.id, reason);
          toast.success("Refund recorded");
        }}
      />
    );
  }

  const u = db.users.find((x) => x.id === t.userId);
  if (!u) return null;
  const status = userStatus(db, u.id);
  if (t.kind === "extend") {
    return (
      <ReasonModal
        key={key}
        open={open}
        onOpenChange={onOpenChange}
        icon={roundIcon(<CalendarPlus className="size-5" />)}
        title={`Extend ${u.name.split(" ")[0]}'s access`}
        description={
          status.current
            ? `Access ends ${fmtDate(status.current.endsAt)} now.`
            : "They don't have access right now."
        }
        confirm="Add days"
        withDays={status.current?.endsAt ?? null}
        placeholder="e.g. Landlord didn't reply for a week"
        onConfirm={(reason, days) => {
          extendAccess(u.id, days, reason);
          toast.success(`Added ${days} days for ${u.name}`);
        }}
      />
    );
  }
  return (
    <ReasonModal
      key={key}
      open={open}
      onOpenChange={onOpenChange}
      icon={roundIcon(<Ban className="size-5" />, "bg-destructive/10 text-destructive")}
      title={`Revoke ${u.name}'s access`}
      description={`${u.name} won't be able to contact landlords from now on. The payment stays on record. To give the money back too, use Refund on the payment.`}
      confirm="Revoke access"
      destructive
      placeholder="e.g. Shared their account with friends"
      onConfirm={(reason) => {
        endAccess(u.id, reason);
        toast.success(`Revoked access for ${u.name}`);
      }}
    />
  );
}

/* ── Give access ── */

function GiveAccessModal({
  db,
  open,
  onOpenChange,
  userId,
}: {
  db: AdminDb;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  userId: string | null;
}) {
  const [picked, setPicked] = useState<string | null>(userId);
  const user = picked ? (db.users.find((x) => x.id === picked) ?? null) : null;
  const formId = "give-access-form";

  if (!user) {
    return (
      <ResponsiveModal
        open={open}
        onOpenChange={onOpenChange}
        icon={roundIcon(<BadgeCheck className="size-5" />)}
        title="Give access manually"
        description="For someone who paid outside the site. Who is it?"
      >
        <PersonPicker db={db} onPick={setPicked} />
      </ResponsiveModal>
    );
  }
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={`Give access to ${user.name}`}
      description="For someone who paid outside the site, by mobile money, bank or cash."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} className={primaryButton}>
            Give {PLUS_DAYS} days of access
          </button>
        </>
      }
    >
      <GiveAccessForm
        db={db}
        formId={formId}
        userId={user.id}
        onDone={() => onOpenChange(false)}
        onChangePerson={userId ? null : () => setPicked(null)}
      />
    </ResponsiveModal>
  );
}

function PersonPicker({ db, onPick }: { db: AdminDb; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase().replace(/\s/g, "");
  const people = db.users
    .filter(
      (u) =>
        !needle ||
        [u.name, u.email, u.phone].some((f) => f.toLowerCase().replace(/\s/g, "").includes(needle)),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 8);
  return (
    <div>
      <label htmlFor="ga-person" className="sr-only">
        Search people
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          id="ga-person"
          type="search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name, phone or email"
          className={cn(softField, "pl-11 [&::-webkit-search-cancel-button]:hidden")}
        />
      </div>
      <ul className="mt-3 space-y-1" aria-label="People">
        {people.map((u) => {
          const s = userStatus(db, u.id);
          return (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => onPick(u.id)}
                className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{u.name}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {u.phone}
                  </span>
                </span>
                <StatusPill status={s.kind} label={statusLabel[s.kind]} />
              </button>
            </li>
          );
        })}
        {people.length === 0 && (
          <li className="px-3 py-4 text-sm text-muted-foreground">
            Nobody matches “{q}”. Check the spelling, or search by phone.
          </li>
        )}
      </ul>
    </div>
  );
}

function GiveAccessForm({
  db,
  formId,
  userId,
  onDone,
  onChangePerson,
}: {
  db: AdminDb;
  formId: string;
  userId: string;
  onDone: () => void;
  onChangePerson: (() => void) | null;
}) {
  const me = useCurrentAdmin();
  const user = db.users.find((x) => x.id === userId)!;
  const status = userStatus(db, userId);
  const recent = userPlan(db, userId, status);
  // Start from what they tried to buy (or had), at the price they saw.
  const triedPlan: PlanId = status.lastFailed?.plan ?? recent?.plan ?? "self-service";
  const triedAmount = status.lastFailed?.plan === triedPlan ? status.lastFailed.amount : null;
  const amountFor = (id: PlanId) =>
    id === triedPlan && triedAmount !== null ? triedAmount : plans.find((p) => p.id === id)!.amount;
  const triedMethod = status.lastFailed?.method;

  const [plan, setPlan] = useState<PlanId>(triedPlan);
  const [method, setMethod] = useState<PaymentMethod>(
    triedMethod && manualMethods.includes(triedMethod) ? triedMethod : "mtn-momo",
  );
  const [amount, setAmount] = useState(String(amountFor(triedPlan)));
  const [reference, setReference] = useState("");
  // If they already have access, the new days start when the current ones end.
  const [startsAt, setStartsAt] = useState(status.current ? status.current.endsAt : todayIso());
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const p = plans.find((x) => x.id === plan)!;
  const uni = universityById(user.universityId);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(amount.replace(/[,\s]/g, ""));
    if (!Number.isFinite(value) || value <= 0) return setError("Enter the amount they paid.");
    if (method !== "cash" && !reference.trim())
      return setError(
        "Add the transaction ID or bank reference, so the payment can be matched later.",
      );
    giveAccess(user.id, {
      plan,
      startsAt,
      method,
      amount: value,
      currency: p.currency,
      reference,
      note,
    });
    toast.success(`${user.name} has ${p.name} until ${fmtDate(addDays(startsAt, PLUS_DAYS))}`);
    onDone();
  };

  return (
    <form id={formId} onSubmit={submit} className="space-y-6" noValidate>
      {(onChangePerson || (status.kind === "payment-failed" && status.lastFailed)) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-muted/60 px-4 py-2.5 text-sm">
          <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0 flex-1 text-pretty">
            <span className="tabular-nums">
              {user.phone}
              {uni ? ` · ${uni.short}` : ""}
            </span>
            {status.kind === "payment-failed" && status.lastFailed && (
              <span className="text-muted-foreground">
                {" "}
                · tried to pay{" "}
                <span className="font-semibold text-foreground">
                  {formatMoney(status.lastFailed.amount, status.lastFailed.currency)}
                </span>{" "}
                for {plans.find((x) => x.id === status.lastFailed!.plan)?.name} on{" "}
                {fmtDate(status.lastFailed.createdAt)}, so that's picked
              </span>
            )}
          </span>
          {onChangePerson && (
            <button
              type="button"
              onClick={onChangePerson}
              className="min-h-10 rounded-full px-2 font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
            >
              Change person
            </button>
          )}
        </div>
      )}
      <OptionCards
        label="Plan"
        value={plan}
        onChange={(id) => {
          setPlan(id);
          setAmount(String(amountFor(id)));
        }}
        options={plans.map((x) => ({
          value: x.id,
          title: x.name,
          sub: x.id === triedPlan && status.lastFailed ? "What they tried" : `${PLUS_DAYS} days`,
          aside: x.price,
        }))}
      />
      <OptionPills
        label="How they paid"
        value={method}
        onChange={setMethod}
        options={manualMethods.map((m) => ({ value: m, label: methodLabel[m] }))}
      />
      <div className="grid gap-5 md:grid-cols-3">
        <div>
          <Label htmlFor="ga-amount" hint={p.currency === "ZMW" ? "Kwacha" : "US dollars"}>
            Amount received
          </Label>
          <div className="relative">
            <span
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground"
              aria-hidden
            >
              {p.currency === "ZMW" ? "K" : "$"}
            </span>
            <input
              id="ga-amount"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={cn(softField, "h-12 pl-9 tabular-nums")}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="ga-ref" hint={method === "cash" ? "Optional" : undefined}>
            {method === "cash" ? "Receipt number" : "Transaction reference"}
          </Label>
          <input
            id="ga-ref"
            autoComplete="off"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder={
              method === "bank-transfer"
                ? "Bank reference"
                : method === "cash"
                  ? "e.g. R-0142"
                  : "e.g. MP241129.1033.C12345"
            }
            className={cn(softField, "h-12 font-mono text-[15px]")}
          />
        </div>
        <div>
          <Label htmlFor="ga-start">Starts</Label>
          <DateField id="ga-start" value={startsAt} onChange={setStartsAt} days={PLUS_DAYS} />
          {status.current && (
            <p className="mt-1 text-[13px] text-muted-foreground">
              They already have access until {fmtDate(status.current.endsAt)}, so it starts then.
            </p>
          )}
        </div>
      </div>
      <div>
        <Label htmlFor="ga-note" hint="Optional">
          Note
        </Label>
        <textarea
          id="ga-note"
          rows={1}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Paid to the team number on WhatsApp"
          className={cn(softField, "resize-none")}
        />
      </div>
      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
        </p>
      )}
      <p className="text-[13px] text-pretty text-muted-foreground">
        This is saved as a manual payment under your name ({me.name}), so it shows in Finance with
        the others.
      </p>
    </form>
  );
}

/* ── Reason windows: extend, end access, refund ── */

const dayChoices = ["3", "7", "14", "30"] as const;

function ReasonModal({
  open,
  onOpenChange,
  icon,
  title,
  description,
  confirm,
  destructive,
  withDays,
  placeholder,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  icon: ReactNode;
  title: string;
  description: string;
  confirm: string;
  destructive?: boolean;
  withDays?: string | null;
  placeholder: string;
  onConfirm: (reason: string, days: number) => void;
}) {
  const [reason, setReason] = useState("");
  const [days, setDays] = useState<(typeof dayChoices)[number]>("7");
  const [error, setError] = useState("");
  const formId = "reason-form";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError("Add a reason. It goes in the log so the team knows why.");
    onConfirm(reason.trim(), Number(days));
    onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={icon}
      title={title}
      description={description}
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            className={destructive ? dangerButton : primaryButton}
          >
            {confirm}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-6" noValidate>
        {withDays !== undefined && (
          <div>
            <OptionPills
              label="Days to add"
              value={days}
              onChange={setDays}
              options={dayChoices.map((d) => ({ value: d, label: `${d} days` }))}
            />
            {withDays && (
              <p className="mt-2 text-[13px] text-muted-foreground">
                New end date{" "}
                <span className="font-semibold text-foreground">
                  {fmtDate(addDays(withDays, Number(days)))}
                </span>
              </p>
            )}
          </div>
        )}
        <div>
          <Label htmlFor="reason-text" hint="Goes in the log">
            Reason
          </Label>
          <textarea
            id="reason-text"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError("");
            }}
            placeholder={placeholder}
            className={cn(softField, "resize-none")}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "reason-error" : undefined}
          />
          {error && (
            <p id="reason-error" role="alert" className="mt-2 text-sm font-medium text-destructive">
              {error}
            </p>
          )}
        </div>
      </form>
    </ResponsiveModal>
  );
}
