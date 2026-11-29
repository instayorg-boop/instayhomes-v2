import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Banknote, Handshake, History, Pencil, Ticket, Users } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, BackLink, DefinitionList, DetailLayout, EmptyState, Feed, FeedItem, Field, fieldSelectCls, focusRing,
  KpiCard, KpiGrid, MoneyPair, mutedLink, Notice, PageHeader, Panel, Row, StatusPill, Td, textLink, Th, THead, Toolbar, Tr,
} from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtDateTime, useAdminDb, type Currency } from "@/lib/admin-users";
import { fmtDay, money, moneyBoth, readFileAsDataUrl, RECEIPT_WARN_BYTES, TODAY, useExpenses, type PerCurrency } from "@/lib/admin-finance";
import {
  partnerBalance, partnerForCode, partnerPayments, partnerPayouts, recordPayout, ruleLabel, updatePartner, usePartners, validatePartner,
  type Partner, type PartnerBalance, type PayoutRule,
} from "@/lib/admin-partners";
import { promos } from "@/lib/admin-sample";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { useCan } from "@/lib/admin-team";
import { plans } from "@/lib/plus";
import { cn } from "@/lib/utils";

type Search = { edit?: boolean | undefined };
export const Route = createFileRoute("/admin/partners/$id")({
  validateSearch: (s: Record<string, unknown>): Search => ({ edit: s["edit"] === true || s["edit"] === "true" ? true : undefined }),
  head: () => adminHead("Partner", "A partner's codes, earnings, payouts and balance."),
  component: PartnerPage,
});

const sel = fieldSelectCls;

function PartnerPage() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const db = useAdminDb();
  const expenses = useExpenses();
  const partners = usePartners();
  const log = useAuditLog();
  const can = useCan();
  const [open, setOpen] = useState<"edit" | "payout" | null>(search.edit ? "edit" : null);
  const p = partners.find((x) => x.id === id);
  if (!p) {
    return (
      <div className="rounded-xl border bg-card shadow-xs">
        <EmptyState icon={Handshake} title="This partner doesn't exist" action={<Link to="/admin/partners" className={textLink}>All partners</Link>}>
          They may have been removed, or the link is wrong.
        </EmptyState>
      </div>
    );
  }

  const b = partnerBalance(p, db.payments, expenses);
  const used = partnerPayments(p, db.payments).sort((a, c) => c.createdAt.localeCompare(a.createdAt));
  const payouts = partnerPayouts(p, expenses).sort((a, c) => c.date.localeCompare(a.date));
  const users = new Map(db.users.map((u) => [u.id, u]));
  const history = entriesFor(log, "partners", p.id);
  const paidAhead = b.owed.ZMW < 0 || b.owed.USD < 0;

  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/partners">All partners</BackLink>}
        title={p.name}
        meta={<StatusPill status={p.rule.kind === "none" ? "neutral" : "info"} label={ruleLabel(p.rule)} />}
        sub={[p.contactName, p.phone, p.email].filter(Boolean).join(" · ") || "No contact details yet"}
        action={
          <Toolbar>
            <ActionButton variant={can("finance.expenses") ? "outline" : "default"} onClick={() => setOpen("edit")}><Pencil /> Edit</ActionButton>
            {can("finance.expenses") && <ActionButton onClick={() => setOpen("payout")}><Banknote /> Record payout</ActionButton>}
          </Toolbar>
        }
      />

      <KpiGrid>
        <KpiCard label="Paying subscribers" value={b.payers} hint="Used their code, not refunded" />
        <KpiCard label="Earned" value={<MoneyPair zmw={b.earned.ZMW} usd={b.earned.USD} empty={money(0, "ZMW")} />} hint={ruleLabel(p.rule)} />
        <KpiCard
          label="Paid out"
          value={<MoneyPair zmw={b.paid.ZMW} usd={b.paid.USD} empty={money(0, "ZMW")} />}
          hint={`${payouts.length} payout${payouts.length === 1 ? "" : "s"}`}
        />
        <KpiCard
          label="We owe"
          value={<SignedMoneyPair value={b.owed} />}
          hint={paidAhead ? "Negative: paid ahead" : undefined}
          attention={b.owed.ZMW > 0 || b.owed.USD > 0}
        />
      </KpiGrid>

      <DetailLayout
        className="mt-6"
        aside={
          <>
            <Panel title="Details">
              <DefinitionList>
                <Row label="Contact">{p.contactName || <span className="text-muted-foreground">Not given</span>}</Row>
                <Row label="Phone">
                  {p.phone ? <a href={`tel:${p.phone.replace(/\s/g, "")}`} className={`${textLink} font-normal`}>{p.phone}</a> : <span className="text-muted-foreground">Not given</span>}
                </Row>
                <Row label="Email">
                  {p.email ? <a href={`mailto:${p.email}`} className={`${textLink} break-all font-normal`}>{p.email}</a> : <span className="text-muted-foreground">Not given</span>}
                </Row>
                <Row label="Payout rule">{ruleLabel(p.rule)}</Row>
                <Row label="Revenue from their codes"><MoneyPair zmw={b.revenue.ZMW} usd={b.revenue.USD} empty={money(0, "ZMW")} /></Row>
              </DefinitionList>
              {p.notes && <p className="mt-4 whitespace-pre-wrap border-t pt-4 text-sm text-muted-foreground">{p.notes}</p>}
            </Panel>
            <Panel title="Promo codes">
              {p.promoCodes.length === 0 ? (
                <EmptyState icon={Ticket} title="No codes linked" className="px-0 py-4">Use Edit to link one.</EmptyState>
              ) : (
                <ul className="divide-y text-sm">
                  {p.promoCodes.map((c) => (
                    <li key={c} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                      {promos.some((x) => x.code === c)
                        ? <Link to="/admin/promos/$code" params={{ code: c }} className={`${textLink} font-mono font-semibold`}>{c}</Link>
                        : <span className="font-mono font-semibold text-foreground">{c}</span>}
                      <Link to="/admin/finance/payments" search={{ promo: c }} className={cn(mutedLink, "text-xs")}>Payments</Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel title="How the balance is worked out">
              <Explain p={p} b={b} />
            </Panel>
          </>
        }
      >
        <Panel
          title="Payouts"
          flush
          footer={can("finance.expenses") ? <Link to="/admin/finance/expenses" className={textLink}>Edit payouts in Money out</Link> : undefined}
        >
          {payouts.length === 0 ? (
            <EmptyState icon={Banknote} title="No payouts recorded yet">Payouts show here once they're recorded in Money out.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm" aria-label="Payouts">
                <THead><Th>Date</Th><Th align="right">Amount</Th><Th>Note</Th><Th>Added by</Th></THead>
                <tbody>
                  {payouts.map((e) => (
                    <Tr key={e.id}>
                      <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDay(e.date)}</Td>
                      <Td align="right" className="whitespace-nowrap font-medium">{money(e.amount, e.currency)}</Td>
                      <Td>{e.note}</Td>
                      <Td>{e.createdBy}</Td>
                    </Tr>
                  ))}
                </tbody>
                <tfoot className="border-t bg-muted/30">
                  <tr>
                    <Td className="font-medium">Total</Td>
                    <Td align="right" className="font-medium"><MoneyPair zmw={b.paid.ZMW} usd={b.paid.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>
                    <Td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="People who paid with their codes" flush>
          {used.length === 0 ? (
            <EmptyState icon={Users} title="Nobody yet">People who pay with one of their codes show here.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm" aria-label="People who paid with their codes">
                <THead><Th>Person</Th><Th>Code</Th><Th>Plan</Th><Th align="right">Paid</Th><Th>Date</Th></THead>
                <tbody>
                  {used.map((x) => (
                    <Tr key={x.id}>
                      <Td>
                        <Link to="/admin/users/$id" params={{ id: x.userId }} className={cn("rounded-sm font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>
                          {users.get(x.userId)?.name ?? x.userId}
                        </Link>
                      </Td>
                      <Td><span className="font-mono text-[13px]">{x.promoCode}</span></Td>
                      <Td>{plans.find((pl) => pl.id === x.plan)?.name}</Td>
                      <Td align="right" className="whitespace-nowrap">{money(x.amount, x.currency)}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDay(x.createdAt)}</Td>
                    </Tr>
                  ))}
                </tbody>
                <tfoot className="border-t bg-muted/30">
                  <tr>
                    <Td colSpan={3} className="font-medium">Total</Td>
                    <Td align="right" className="font-medium"><MoneyPair zmw={b.revenue.ZMW} usd={b.revenue.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>
                    <Td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="History">
          {history.length === 0 ? (
            <EmptyState icon={History} title="No changes yet" className="py-6">Changes the team makes to this partner show here.</EmptyState>
          ) : (
            <Feed>
              {history.map((e) => (
                <FeedItem key={e.id} meta={`${e.by} · ${fmtDateTime(e.at)}`}>
                  <p>{e.summary}</p>
                  {e.reason && <p className="text-muted-foreground">Reason: {e.reason}</p>}
                </FeedItem>
              ))}
            </Feed>
          )}
        </Panel>
      </DetailLayout>

      {open === "edit" && <EditPartner partner={p} partners={partners} onClose={() => setOpen(null)} />}
      {open === "payout" && <PayoutDialog partner={p} balance={b} onClose={() => setOpen(null)} />}
    </>
  );
}

/** MoneyPair for amounts that can go below zero (owed: negative means paid ahead). Both zero shows "K0". */
function SignedMoneyPair({ value, className }: { value: PerCurrency; className?: string }) {
  if (!value.ZMW && !value.USD) return <span className={cn("tabular-nums", className)}>{money(0, "ZMW")}</span>;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5 tabular-nums", className)}>
      {!!value.ZMW && <span>{money(value.ZMW, "ZMW")}</span>}
      {!!value.ZMW && !!value.USD && <span className="text-muted-foreground" aria-label="and">·</span>}
      {!!value.USD && <span>{money(value.USD, "USD")}</span>}
    </span>
  );
}

function Explain({ p, b }: { p: Partner; b: PartnerBalance }) {
  const lines: string[] = [];
  if (p.rule.kind === "per-signup") lines.push(`${b.payers} paying subscriber${b.payers === 1 ? "" : "s"} × K${p.rule.amount} = ${money(b.earned.ZMW, "ZMW")} earned.`);
  else if (p.rule.kind === "percent") lines.push(`${p.rule.percent}% of ${moneyBoth(b.revenue)} revenue from their codes = ${moneyBoth(b.earned)} earned.`);
  else lines.push("No payout rule, so they earn nothing automatically.");
  lines.push(`Minus ${moneyBoth(b.paid)} already paid out = ${moneyBoth(b.owed)} owed.`);
  return (
    <div className="space-y-2 text-sm text-foreground">
      {lines.map((l) => <p key={l} className="tabular-nums">{l}</p>)}
      <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">Only successful payments that were not refunded count. A person who paid twice with the code counts once for per-sign-up payouts. Kwacha and dollars are owed separately.</p>
    </div>
  );
}

function EditPartner({ partner, partners, onClose }: { partner: Partner; partners: Partner[]; onClose: () => void }) {
  const db = useAdminDb();
  const [v, setV] = useState({ name: partner.name, contactName: partner.contactName, phone: partner.phone, email: partner.email, notes: partner.notes, promoCodes: partner.promoCodes });
  const [kind, setKind] = useState<PayoutRule["kind"]>(partner.rule.kind);
  const [value, setValue] = useState(partner.rule.kind === "per-signup" ? String(partner.rule.amount) : partner.rule.kind === "percent" ? String(partner.rule.percent) : "");
  const [error, setError] = useState("");
  const codes = [...new Set([...promos.map((x) => x.code), ...db.payments.map((x) => x.promoCode).filter((c): c is string => !!c), ...partner.promoCodes])].sort();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const rule: PayoutRule = kind === "per-signup" ? { kind, amount: Number(value) } : kind === "percent" ? { kind, percent: Number(value) } : { kind: "none" };
    const input = { ...v, rule };
    const problem = validatePartner(input);
    if (problem) return setError(problem);
    updatePartner(partner.id, input);
    toast.success("Partner saved");
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>Edit {partner.name}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name" id="pe-name"><Input id="pe-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className="h-10" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contact person" id="pe-contact"><Input id="pe-contact" value={v.contactName} onChange={(e) => setV({ ...v, contactName: e.target.value })} className="h-10" /></Field>
            <Field label="Phone" id="pe-phone"><Input id="pe-phone" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} className="h-10" /></Field>
          </div>
          <Field label="Email" id="pe-email"><Input id="pe-email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className="h-10" /></Field>
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-medium text-foreground">Promo codes</legend>
            <div className="space-y-2 rounded-lg border p-3">
              {codes.map((c) => {
                const other = partnerForCode(partners, c);
                return (
                  <label key={c} className="flex flex-wrap items-center gap-2 text-sm text-foreground">
                    <Checkbox checked={v.promoCodes.includes(c)} onCheckedChange={(on) => setV({ ...v, promoCodes: on ? [...v.promoCodes, c] : v.promoCodes.filter((x) => x !== c) })} />
                    <span className="font-mono">{c}</span>
                    {other && other.id !== partner.id && <span className="text-xs text-muted-foreground">(now with {other.name}; ticking moves it here)</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Payout rule" id="pe-rule">
              <select id="pe-rule" className={sel} value={kind} onChange={(e) => { setKind(e.target.value as PayoutRule["kind"]); setValue(""); }}>
                <option value="none">No payout</option>
                <option value="per-signup">Per paying subscriber (K)</option>
                <option value="percent">Percent of revenue</option>
              </select>
            </Field>
            {kind !== "none" && (
              <Field label={kind === "per-signup" ? "Kwacha per subscriber" : "Percent"} id="pe-value">
                <Input id="pe-value" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder={kind === "per-signup" ? "30" : "10"} className="h-10" />
              </Field>
            )}
          </div>
          <Field label="Notes" id="pe-notes"><Textarea id="pe-notes" rows={2} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} placeholder="e.g. How and when we pay them" /></Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={onClose}>Cancel</ActionButton>
            <ActionButton type="submit">Save</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PayoutDialog({ partner, balance, onClose }: { partner: Partner; balance: PartnerBalance; onClose: () => void }) {
  const startCurrency: Currency = balance.owed.ZMW <= 0 && balance.owed.USD > 0 ? "USD" : "ZMW";
  const [date, setDate] = useState(TODAY);
  const [currency, setCurrency] = useState<Currency>(startCurrency);
  const [amount, setAmount] = useState(balance.owed[startCurrency] > 0 ? String(balance.owed[startCurrency]) : "");
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [warning, setWarning] = useState("");
  const [error, setError] = useState("");
  const pickFile = async (file: File | undefined) => {
    setWarning("");
    if (!file) return;
    if (!file.type.startsWith("image/")) return setWarning("Pick a photo (JPG or PNG).");
    if (file.size > RECEIPT_WARN_BYTES) setWarning(`This photo is ${(file.size / 1024 / 1024).toFixed(1)} MB and may be too big to save in this browser.`);
    try { setReceipt(await readFileAsDataUrl(file)); } catch { setWarning("Couldn't read that file."); }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError("Pick the date you paid.");
    if (!Number.isFinite(n) || n <= 0) return setError("Enter an amount above zero.");
    if (!recordPayout(partner.id, { date, amount: n, currency, note, receipt })) return setError("Couldn't save. The receipt photo is probably too big; remove it or pick a smaller one.");
    toast.success(`Payout to ${partner.name} recorded`);
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record payout to {partner.name}</DialogTitle>
          <DialogDescription>We owe {moneyBoth(balance.owed)}. This saves a partner payout in Money out and lowers the balance.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Date paid" id="po-date"><Input id="po-date" type="date" value={date} max={TODAY} onChange={(e) => setDate(e.target.value)} className="h-10" /></Field>
            <Field label="Amount" id="po-amount"><Input id="po-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10" /></Field>
            <Field label="Currency" id="po-cur">
              <select id="po-cur" className={sel} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                <option value="ZMW">Kwacha</option><option value="USD">Dollars</option>
              </select>
            </Field>
          </div>
          <Field label="Note (optional)" id="po-note"><Textarea id="po-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Airtel Money, ref AM12345" /></Field>
          <Field label="Receipt photo (optional)" id="po-receipt">
            <Input id="po-receipt" type="file" accept="image/*" onChange={(e) => void pickFile(e.target.files?.[0])} className="h-10" />
            {warning && <Notice tone="warning" icon={AlertTriangle} className="p-3">{warning}</Notice>}
            {receipt && <img src={receipt} alt="Receipt preview" className="size-16 rounded-lg border object-cover" />}
          </Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={onClose}>Cancel</ActionButton>
            <ActionButton type="submit">Record payout</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
