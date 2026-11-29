import { useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Bookmark, CheckCircle2, Clock, CreditCard, Flag, History, MessageCircle, Phone, StickyNote, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, Avatar, BackLink, DefinitionList, DetailLayout, EmptyState, Feed, FeedItem, Field, fieldSelectCls,
  MoneyPair, Notice, PageHeader, Panel, Row, StatusPill, textLink, Th, THead, Td, Toolbar, Tr, type Tone,
} from "@/components/admin-ui";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  addDays, addNote, endAccess, extendAccess, fmtDate, fmtDateTime, giveAccess, hasStarted, manualMethods, methodLabel,
  refundPayment, sourceLabel, statusLabel, todayIso, useAdminDb, userStatus, userTotals,
  type AdminUser, type Payment, type PaymentMethod, type UserStatus,
} from "@/lib/admin-users";
import { formatMoney, planName } from "@/lib/admin-sample";
import { plans, PLUS_DAYS, type PlanId } from "@/lib/plus";
import { universityById } from "@/lib/universities";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { useCan } from "@/lib/admin-team";

export const Route = createFileRoute("/admin/users/$id")({
  head: () => adminHead("User", "Contact details, payments, activity and access for one person."),
  component: UserPage,
});

const sel = fieldSelectCls;
type Open = null | "give" | "extend" | "end" | { refund: Payment };

function UserPage() {
  const { id } = Route.useParams();
  const db = useAdminDb();
  const [open, setOpen] = useState<Open>(null);
  const can = useCan();
  const auditLog = useAuditLog();
  const u = db.users.find((x) => x.id === id);
  if (!u) {
    return (
      <div className="rounded-xl border bg-card shadow-xs">
        <EmptyState icon={UserRound} title="We couldn't find this person" action={<Link to="/admin/users" className={textLink}>Back to users</Link>}>
          They may have been removed, or the link is wrong.
        </EmptyState>
      </div>
    );
  }

  const status = userStatus(db, u.id);
  const payments = db.payments.filter((p) => p.userId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const notes = db.notes.filter((x) => x.userId === u.id).sort((a, b) => b.at.localeCompare(a.at));
  const log = entriesFor(auditLog, "users", u.id);
  const activity = db.activity.filter((x) => x.userId === u.id).sort((a, b) => b.at.localeCompare(a.at));
  const uni = universityById(u.universityId);
  const close = () => setOpen(null);

  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/users">All users</BackLink>}
        leading={<Avatar name={u.name} size="lg" />}
        title={u.name}
        meta={<StatusPill status={status.kind} label={statusLabel[status.kind]} />}
        sub={`Signed up ${fmtDate(u.signedUpAt)}${uni ? ` · ${uni.name}` : ""}`}
        action={
          <Toolbar>
            {status.current && can("users.grant") && <ActionButton variant="outline" onClick={() => setOpen("extend")}>Extend</ActionButton>}
            {status.current && can("users.manage") && <ActionButton variant="outline" onClick={() => setOpen("end")}>End access</ActionButton>}
            {can("users.grant") && <ActionButton onClick={() => setOpen("give")}>Give access</ActionButton>}
          </Toolbar>
        }
      />

      <StatusBanner status={status} user={u} />

      <DetailLayout
        className="mt-6"
        aside={
          <>
            <Panel title="Contact and details">
              <DefinitionList>
                <Row label="Email"><a href={`mailto:${u.email}`} className={`${textLink} break-all font-normal`}>{u.email}</a></Row>
                <Row label="Phone">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <a href={`tel:${u.phone.replace(/\s/g, "")}`} className={`${textLink} inline-flex items-center gap-1 font-normal`}><Phone className="size-3.5" aria-hidden />{u.phone}</a>
                    <a href={`https://wa.me/${u.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className={`${textLink} inline-flex items-center gap-1 text-emerald-700! dark:text-emerald-400!`}><MessageCircle className="size-3.5" aria-hidden />WhatsApp</a>
                  </span>
                </Row>
                <Row label="University">{uni?.name ?? <span className="text-muted-foreground">Not given</span>}</Row>
                <Row label="Signed up">{fmtDateTime(u.signedUpAt)}</Row>
                <Row label="Came from">
                  {sourceLabel[u.source]}
                  {u.sourceDetail && <span className="block text-muted-foreground">{u.sourceDetail}</span>}
                  {u.promoCode && (
                    <Link to="/admin/promos/$code" params={{ code: u.promoCode }} className={`${textLink} block w-fit font-mono`}>{u.promoCode}</Link>
                  )}
                </Row>
                <Row label="Paid in total"><Totals totals={userTotals(db, u.id)} /></Row>
              </DefinitionList>
            </Panel>
            <Panel title="Notes" description="Only the team sees these.">
              {can("users.grant") && <NoteForm userId={u.id} />}
              {notes.length === 0 && !can("users.grant") && <EmptyState icon={StickyNote} title="No notes" className="py-6" />}
              {notes.length > 0 && (
                <Feed className="mt-4 border-t pt-4">
                  {notes.map((x) => (
                    <FeedItem key={x.id} meta={`${x.by} · ${fmtDateTime(x.at)}`}>
                      <p className="whitespace-pre-wrap">{x.body}</p>
                    </FeedItem>
                  ))}
                </Feed>
              )}
            </Panel>
          </>
        }
      >
        <Panel title="Payments" flush>
          <PaymentTable payments={payments} onRefund={can("users.manage") ? (p) => setOpen({ refund: p }) : null} />
        </Panel>
        <Panel title="What they've done">
          <ActivityLists activity={activity} />
        </Panel>
        <Panel title="Changes by the team">
          {log.length === 0 ? (
            <EmptyState icon={History} title="No changes yet" className="py-6">Nobody on the team has changed anything for this person yet.</EmptyState>
          ) : (
            <Feed>
              {log.map((e) => (
                <FeedItem key={e.id} meta={`${e.by} · ${fmtDateTime(e.at)}`}>
                  <p>{e.summary}</p>
                  {e.reason && <p className="text-muted-foreground">Reason: {e.reason}</p>}
                </FeedItem>
              ))}
            </Feed>
          )}
        </Panel>
      </DetailLayout>

      <GiveAccessDialog key={String(open === "give")} open={open === "give"} onClose={close} user={u} status={status} />
      <ReasonDialog
        open={open === "extend"}
        onClose={close}
        title="Extend access"
        description={status.current ? `Access currently ends ${fmtDate(status.current.endsAt)}.` : ""}
        confirm="Add days"
        withDays
        onConfirm={(reason, days) => { extendAccess(u.id, days, reason); toast.success(`Added ${days} days for ${u.name}`); }}
      />
      <ReasonDialog
        open={open === "end"}
        onClose={close}
        title="End access now"
        description={`${u.name} won't be able to contact landlords from now on. The payment stays on record. To give the money back as well, use Refund on the payment.`}
        confirm="End access"
        destructive
        onConfirm={(reason) => { endAccess(u.id, reason); toast.success(`Ended access for ${u.name}`); }}
      />
      {typeof open === "object" && open && (
        <ReasonDialog
          open
          onClose={close}
          title={`Refund ${formatMoney(open.refund.amount, open.refund.currency)}`}
          description="Send the money back first (mobile money, bank or card provider). This records the refund and ends the access the payment bought."
          confirm="Record refund"
          destructive
          onConfirm={(reason) => { refundPayment(open.refund.id, reason); toast.success("Refund recorded"); }}
        />
      )}
    </>
  );
}

function Totals({ totals }: { totals: { ZMW: number; USD: number } }) {
  return <MoneyPair zmw={totals.ZMW} usd={totals.USD} empty="Nothing yet" />;
}

function StatusBanner({ status, user }: { status: UserStatus; user: AdminUser }) {
  const s = status.current;
  let text: string;
  if (s) {
    const started = hasStarted(s);
    text = started
      ? `${planName(s.plan)} · ${status.daysLeft} day${status.daysLeft === 1 ? "" : "s"} left · ends ${fmtDate(s.endsAt)}`
      : `${planName(s.plan)} · starts ${fmtDate(s.startsAt)}, ends ${fmtDate(s.endsAt)}`;
  } else if (status.kind === "payment-failed" && status.lastFailed) {
    const f = status.lastFailed;
    text = `Tried to pay ${formatMoney(f.amount, f.currency)} on ${fmtDate(f.createdAt)}${f.failureReason ? `: ${f.failureReason.toLowerCase()}` : ""}. They wanted to pay, so it's worth a message.`;
  } else if (status.kind === "expired") {
    text = "Their access has ended. A reminder about renewing could bring them back.";
  } else {
    text = "Signed up but hasn't tried to pay yet.";
  }
  const tone: Tone = status.kind === "payment-failed" ? "danger" : status.kind === "expiring" ? "warning" : s ? "success" : "neutral";
  const icon = status.kind === "payment-failed" ? AlertTriangle : status.kind === "expiring" ? Clock : s ? CheckCircle2 : CreditCard;
  return (
    <Notice
      tone={tone}
      icon={icon}
      action={(status.kind === "payment-failed" || status.kind === "expired" || status.kind === "expiring") && (
        <a
          href={`https://wa.me/${user.phone.replace(/\D/g, "")}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium text-foreground shadow-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <MessageCircle className="size-4 text-emerald-600" aria-hidden /> Message on WhatsApp
        </a>
      )}
    >
      {text}
    </Notice>
  );
}

function PaymentTable({ payments, onRefund }: { payments: Payment[]; onRefund: ((p: Payment) => void) | null }) {
  if (payments.length === 0) {
    return <EmptyState icon={CreditCard} title="No payment attempts yet">Every attempt shows here, including failed ones.</EmptyState>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-sm" aria-label="Payments">
        <THead><Th>When</Th><Th>Plan</Th><Th align="right">Amount</Th><Th>Method</Th><Th>Result</Th><Th><span className="sr-only">Actions</span></Th></THead>
        <tbody>
          {payments.map((p) => {
            const result = p.refundedAt ? "refunded" : p.status;
            const resultLabel = { succeeded: "Paid", failed: "Failed", abandoned: "Abandoned", refunded: "Refunded" }[result];
            return (
              <Tr key={p.id} className="[&>td]:align-top">
                <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDateTime(p.createdAt)}</Td>
                <Td>{planName(p.plan)}{p.promoCode && <span className="block font-mono text-xs text-muted-foreground">{p.promoCode}</span>}</Td>
                <Td align="right" className="font-medium">{formatMoney(p.amount, p.currency)}</Td>
                <Td>
                  {methodLabel[p.method]}
                  <span className="mt-1 block"><StatusPill status={p.channel} label={p.channel === "manual" ? "Manual" : "Online"} dot={false} /></span>
                </Td>
                <Td>
                  <StatusPill status={result} label={resultLabel} />
                  <span className="mt-1 block max-w-56 text-xs text-muted-foreground">
                    {p.failureReason ?? (p.reference && `Ref ${p.reference}`)}
                    {p.recordedBy && <span className="block">Recorded by {p.recordedBy}</span>}
                    {p.refundedAt && <span className="block">Refunded {fmtDate(p.refundedAt)} by {p.refundedBy}: {p.refundReason}</span>}
                  </span>
                </Td>
                <Td align="right">
                  {onRefund && p.status === "succeeded" && !p.refundedAt && (
                    <button type="button" onClick={() => onRefund(p)} className="rounded-md px-2 py-1 text-sm font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Refund</button>
                  )}
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ActivityLists({ activity }: { activity: { id: string; kind: string; homeName: string; detail: string | null; at: string }[] }) {
  const groups = [
    { kind: "contact", label: "Landlords contacted", icon: MessageCircle },
    { kind: "save", label: "Homes saved", icon: Bookmark },
    { kind: "report", label: "Reports filed", icon: Flag },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {groups.map((g) => {
        const items = activity.filter((a) => a.kind === g.kind);
        return (
          <div key={g.kind} className="rounded-lg bg-muted/50 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><g.icon className="size-3.5" aria-hidden />{g.label}</p>
            <p className="mt-1.5 text-2xl font-medium leading-none tracking-[-0.04em] tabular-nums text-foreground">{items.length}</p>
            <ul className="mt-3 space-y-2.5">
              {items.map((a) => (
                <li key={a.id} className="text-sm">
                  <span className="font-medium text-foreground">{a.homeName}</span>
                  {a.detail && <span className="block text-muted-foreground">"{a.detail}"</span>}
                  <span className="block text-xs text-muted-foreground">{fmtDate(a.at)}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function NoteForm({ userId }: { userId: string }) {
  const [body, setBody] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    addNote(userId, body);
    setBody("");
  };
  return (
    <form onSubmit={submit} className="space-y-2">
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="e.g. Called on Monday, will pay on Friday" rows={3} aria-label="New note" />
      <div className="flex justify-end">
        <ActionButton type="submit" size="sm" variant="outline" disabled={!body.trim()}>Add note</ActionButton>
      </div>
    </form>
  );
}

function GiveAccessDialog({ open, onClose, user, status }: { open: boolean; onClose: () => void; user: AdminUser; status: UserStatus }) {
  // If they already have access, the new 30 days start when the current ones end.
  const defaultStart = status.current ? status.current.endsAt : todayIso();
  const [plan, setPlan] = useState<PlanId>("self-service");
  const [startsAt, setStartsAt] = useState(defaultStart);
  const [method, setMethod] = useState<PaymentMethod>("mtn-momo");
  const [amount, setAmount] = useState(String(plans[0].amount));
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const p = plans.find((x) => x.id === plan)!;

  const reset = () => {
    setPlan("self-service"); setStartsAt(defaultStart); setMethod("mtn-momo"); setAmount(String(plans[0].amount));
    setReference(""); setNote(""); setError("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!startsAt) return setError("Pick a start date.");
    if (!Number.isFinite(value) || value <= 0) return setError("Enter the amount they paid.");
    if (method !== "cash" && !reference.trim()) return setError("Add the transaction ID or bank reference, so the payment can be matched later.");
    giveAccess(user.id, { plan, startsAt, method, amount: value, currency: p.currency, reference, note });
    toast.success(`${user.name} has ${p.name} until ${fmtDate(addDays(startsAt, PLUS_DAYS))}`);
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { reset(); onClose(); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Give access to {user.name}</DialogTitle>
          <DialogDescription>For someone who paid outside the site. This saves a manual payment, so it shows in your finances and the {PLUS_DAYS} days count down as usual.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Plan" id="ga-plan">
              <select id="ga-plan" className={sel} value={plan} onChange={(e) => { const next = plans.find((x) => x.id === e.target.value)!; setPlan(next.id); setAmount(String(next.amount)); }}>
                {plans.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.price})</option>)}
              </select>
            </Field>
            <Field label="Starts" id="ga-start" hint={`Ends ${startsAt ? fmtDate(addDays(startsAt, PLUS_DAYS)) : "—"}`}>
              <Input id="ga-start" type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="h-10" />
            </Field>
            <Field label="How they paid" id="ga-method">
              <select id="ga-method" className={sel} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                {manualMethods.map((m) => <option key={m} value={m}>{methodLabel[m]}</option>)}
              </select>
            </Field>
            <Field label={`Amount (${p.currency === "ZMW" ? "Kwacha" : "dollars"})`} id="ga-amount">
              <Input id="ga-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10" />
            </Field>
          </div>
          <Field label={method === "cash" ? "Receipt number (optional)" : "Transaction ID or reference"} id="ga-ref">
            <Input id="ga-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder={method === "bank-transfer" ? "Bank reference" : "e.g. MP241129.1033.C12345"} className="h-10" />
          </Field>
          <Field label="Note (optional)" id="ga-note">
            <Textarea id="ga-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="e.g. Paid to the team number on WhatsApp" />
          </Field>
          {status.current && <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">They already have access until {fmtDate(status.current.endsAt)}, so the start date is set to then.</p>}
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={() => { reset(); onClose(); }}>Cancel</ActionButton>
            <ActionButton type="submit">Give access</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReasonDialog({ open, onClose, title, description, confirm, destructive, withDays, onConfirm }: {
  open: boolean; onClose: () => void; title: string; description: string; confirm: string;
  destructive?: boolean; withDays?: boolean; onConfirm: (reason: string, days: number) => void;
}) {
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("7");
  const [error, setError] = useState("");
  const done = () => { setReason(""); setDays("7"); setError(""); onClose(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const d = Number(days);
    if (withDays && (!Number.isInteger(d) || d < 1 || d > 365)) return setError("Enter a number of days from 1 to 365.");
    if (!reason.trim()) return setError("Add a reason. It goes in the log so the team knows why.");
    onConfirm(reason.trim(), d);
    done();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) done(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {withDays && (
            <Field label="Days to add" id="rd-days">
              <Input id="rd-days" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} className="h-10 w-32" />
            </Field>
          )}
          <Field label="Reason" id="rd-reason">
            <Textarea id="rd-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder={withDays ? "e.g. Landlord didn't reply for a week" : "e.g. Paid twice by mistake"} />
          </Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={done}>Cancel</ActionButton>
            <ActionButton type="submit" variant={destructive ? "destructive" : "default"}>{confirm}</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
