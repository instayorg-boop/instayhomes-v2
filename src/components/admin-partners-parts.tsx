// Partners, shown on the Promos & partners page: a card per partner, one partner in a drawer
// (?partner=<id>), the add/edit window and the payout window. Windows are landscape on desktop
// (two columns) and bottom drawers on phones.
import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  Banknote,
  CheckCircle2,
  Clock,
  Eye,
  Handshake,
  Pencil,
  Phone,
} from "lucide-react";
import { toast } from "sonner";
import { MoneyPair, StatusPill } from "@/components/admin-ui";
import {
  DetailDrawer,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
  softField,
} from "@/components/admin-overlay";
import {
  currencyOptions,
  DayField,
  ErrorNote,
  Fact,
  Facts,
  KeyNumbers,
  MenuItem,
  miniList,
  MoneyInput,
  onPlainClick,
  parseAmount,
  quietLink,
  ReceiptPicker,
  RoundIcon,
  RowMenu,
  Section,
  SignedMoneyPair,
  stop,
  TogglePills,
} from "@/components/admin-finance-kit";
import {
  iconPill,
  Label,
  OptionPills,
  pillSoft,
  ring,
  WhatsAppLink,
} from "@/components/admin-users-kit";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { fmtDay, money, moneyBoth, TODAY, useExpenses } from "@/lib/admin-finance";
import {
  addPartner,
  partnerBalance,
  partnerForCode,
  partnerPayments,
  partnerPayouts,
  recordPayout,
  ruleLabel,
  updatePartner,
  usePartners,
  validatePartner,
  type Partner,
  type PartnerBalance,
  type PayoutRule,
} from "@/lib/admin-partners";
import { planName, promos } from "@/lib/admin-sample";
import { useCan } from "@/lib/admin-team";
import { fmtDateTime, telUrl, useAdminDb, type Currency } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export const owesUs = (b: PartnerBalance) => b.owed.ZMW > 0 || b.owed.USD > 0;
export const ruleShort = (r: PayoutRule) =>
  r.kind === "per-signup"
    ? `K${r.amount} per subscriber`
    : r.kind === "percent"
      ? `${r.percent}% of revenue`
      : "No payout";

/* ── Drawer ── */

export function PartnerDrawer({
  partnerId,
  open,
  onOpenChange,
  onEdit,
  onPayout,
}: {
  partnerId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onEdit: (p: Partner) => void;
  onPayout: (p: Partner) => void;
}) {
  const db = useAdminDb();
  const expenses = useExpenses();
  const partners = usePartners();
  const log = useAuditLog();
  const can = useCan();
  const p = partnerId ? partners.find((x) => x.id === partnerId) : undefined;
  if (!p) {
    return (
      <DetailDrawer
        open={open && Boolean(partnerId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this partner"
        icon={<RoundIcon icon={Handshake} tone="bg-muted text-foreground/70" />}
      >
        <p className="text-sm text-muted-foreground">
          They may have been removed, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  const b = partnerBalance(p, db.payments, expenses);
  const used = partnerPayments(p, db.payments).sort((a, c) =>
    c.createdAt.localeCompare(a.createdAt),
  );
  const payouts = partnerPayouts(p, expenses).sort((a, c) => c.date.localeCompare(a.date));
  const users = new Map(db.users.map((u) => [u.id, u]));
  const history = entriesFor(log, "partners", p.id);
  const owe = owesUs(b);
  const paidAhead = b.owed.ZMW < 0 || b.owed.USD < 0;
  const canPay = can("finance.expenses");

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={p.name}
      description={[p.contactName, p.phone].filter(Boolean).join(" · ") || "No contact details yet"}
    >
      <div className="space-y-7">
        <div className="space-y-4">
          <StatusPill
            status={p.rule.kind === "none" ? "neutral" : "info"}
            label={ruleLabel(p.rule)}
          />
          <div className="flex flex-wrap items-center gap-2">
            {p.phone && <WhatsAppLink phone={p.phone} className="flex-1 md:flex-none" />}
            {p.phone && (
              <a href={telUrl(p.phone)} className={cn(pillSoft, "flex-1 md:flex-none")}>
                <Phone className="size-4" aria-hidden /> Call
              </a>
            )}
            <button
              type="button"
              onClick={() => onEdit(p)}
              className={cn(pillSoft, "flex-1 md:flex-none")}
            >
              <Pencil className="size-4" aria-hidden /> Edit
            </button>
          </div>
        </div>

        {/* The balance */}
        <section
          aria-label="Balance"
          className={cn(
            "rounded-3xl p-5",
            owe ? "bg-amber-50 dark:bg-amber-500/10" : "bg-emerald-50 dark:bg-emerald-500/10",
          )}
        >
          <div className="flex items-start gap-3">
            {owe ? (
              <Clock className="mt-0.5 size-5 shrink-0 text-foreground/70" aria-hidden />
            ) : (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-foreground/70" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">
                {owe ? (
                  <>
                    We owe <SignedMoneyPair value={b.owed} />
                  </>
                ) : paidAhead ? (
                  <>
                    Paid ahead by{" "}
                    <SignedMoneyPair
                      value={{ ZMW: Math.max(0, -b.owed.ZMW), USD: Math.max(0, -b.owed.USD) }}
                    />
                  </>
                ) : (
                  "All settled"
                )}
              </h3>
              <p className="mt-1 text-pretty text-sm text-foreground/80">
                <Explain p={p} b={b} />
              </p>
            </div>
          </div>
          {canPay && owe && (
            <button
              type="button"
              onClick={() => onPayout(p)}
              className={cn(pillSoft, "mt-4 w-full bg-background hover:bg-background/70 sm:w-auto")}
            >
              <Banknote className="size-4" aria-hidden /> Record payout
            </button>
          )}
        </section>

        <KeyNumbers
          compact
          items={[
            { label: "Paying", value: b.payers, hint: "Subscribers" },
            {
              label: "Earned",
              value: <MoneyPair zmw={b.earned.ZMW} usd={b.earned.USD} empty={money(0, "ZMW")} />,
            },
            {
              label: "Paid out",
              value: <MoneyPair zmw={b.paid.ZMW} usd={b.paid.USD} empty={money(0, "ZMW")} />,
              hint: `${payouts.length} payout${payouts.length === 1 ? "" : "s"}`,
            },
          ]}
        />

        <Section title="Details">
          <Facts>
            <Fact label="Contact">
              {p.contactName || <span className="text-muted-foreground">Not given</span>}
            </Fact>
            <Fact label="Phone">
              {p.phone ? (
                <a href={telUrl(p.phone)} className={cn(quietLink, "font-normal")}>
                  {p.phone}
                </a>
              ) : (
                <span className="text-muted-foreground">Not given</span>
              )}
            </Fact>
            <Fact label="Email">
              {p.email ? (
                <a href={`mailto:${p.email}`} className={cn(quietLink, "break-all font-normal")}>
                  {p.email}
                </a>
              ) : (
                <span className="text-muted-foreground">Not given</span>
              )}
            </Fact>
            <Fact label="From their codes">
              <MoneyPair zmw={b.revenue.ZMW} usd={b.revenue.USD} empty={money(0, "ZMW")} />
            </Fact>
            {p.notes && (
              <Fact label="Notes">
                <span className="whitespace-pre-wrap">{p.notes}</span>
              </Fact>
            )}
          </Facts>
        </Section>

        <Section title="Promo codes">
          {p.promoCodes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No codes linked yet. Use Edit to link one.
            </p>
          ) : (
            <ul className={miniList}>
              {p.promoCodes.map((c) => (
                <li
                  key={c}
                  className="flex min-h-12 items-center justify-between gap-3 px-4 py-2 text-sm"
                >
                  {promos.some((x) => x.code === c) ? (
                    <Link
                      to="/admin/promos"
                      search={{ code: c }}
                      className={cn(quietLink, "font-mono")}
                    >
                      {c}
                    </Link>
                  ) : (
                    <span className="font-mono font-semibold">{c}</span>
                  )}
                  {can("finance.revenue") && (
                    <Link
                      to="/admin/finance/payments"
                      search={{ promo: c }}
                      className={cn(
                        "inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground",
                        quietLink,
                      )}
                    >
                      <ArrowDownLeft className="size-3.5" aria-hidden /> Payments
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="Payouts"
          action={
            canPay ? (
              <Link to="/admin/finance/expenses" className={cn(quietLink, "text-[13px]")}>
                Money out
              </Link>
            ) : undefined
          }
        >
          {payouts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payouts recorded yet.</p>
          ) : (
            <ul className={miniList}>
              {payouts.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block">{e.note}</span>
                    <span className="block text-[13px] text-muted-foreground">
                      {fmtDay(e.date)} · {e.createdBy}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {money(e.amount, e.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="People who paid with their codes">
          {used.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody yet.</p>
          ) : (
            <ul className={miniList}>
              {used.map((x) => (
                <li key={x.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                  <span className="min-w-0">
                    <Link to="/admin/users" search={{ user: x.userId }} className={quietLink}>
                      {users.get(x.userId)?.name ?? x.userId}
                    </Link>
                    <span className="block text-[13px] text-muted-foreground">
                      <span className="font-mono">{x.promoCode}</span> · {planName(x.plan)} ·{" "}
                      {fmtDay(x.createdAt)}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {money(x.amount, x.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="History">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Changes the team makes show here.</p>
          ) : (
            <ol className="space-y-3">
              {history.map((h) => (
                <li key={h.id} className="text-sm">
                  <p className="text-pretty">{h.summary}</p>
                  {h.reason && (
                    <p className="text-[13px] text-muted-foreground">Reason: {h.reason}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {h.by} · {fmtDateTime(h.at)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>
    </DetailDrawer>
  );
}

/* ── Card: one partner on the Promos & partners page ── */

const codeTag =
  "inline-flex h-6 items-center rounded-md bg-muted px-2 font-mono text-[11px] font-semibold tracking-wide";

export function PartnerCard({
  p,
  b,
  canPay,
  onOpen,
  onEdit,
  onPayout,
  onOpenCode,
}: {
  p: Partner;
  b: PartnerBalance;
  canPay: boolean;
  onOpen: (id: string) => void;
  onEdit: (p: Partner) => void;
  onPayout: (p: Partner) => void;
  onOpenCode: (code: string) => void;
}) {
  const owe = owesUs(b);
  const paidAhead = b.owed.ZMW < 0 || b.owed.USD < 0;
  return (
    <li className="relative flex flex-col rounded-3xl border bg-card p-5 transition-[border-color] duration-150 ease-out hover:border-foreground/25">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to="/admin/promos"
            search={{ partner: p.id }}
            onClick={onPlainClick(() => onOpen(p.id))}
            className={cn(
              "block rounded-sm text-[17px] font-semibold leading-snug tracking-[-0.02em] after:absolute after:inset-0 after:rounded-3xl",
              ring,
            )}
          >
            {p.name}
          </Link>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{ruleShort(p.rule)}</p>
        </div>
        <div className="relative z-10 -mr-2 -mt-1.5">
          <RowMenu label={`More for ${p.name}`}>
            <MenuItem icon={Eye} onSelect={() => onOpen(p.id)}>
              Open details
            </MenuItem>
            <MenuItem icon={Pencil} onSelect={() => onEdit(p)}>
              Edit
            </MenuItem>
          </RowMenu>
        </div>
      </div>

      <div className="mt-3 flex min-h-11 items-center justify-between gap-2 md:min-h-9">
        <span className="min-w-0 truncate text-sm">
          {p.contactName || <span className="text-muted-foreground">No contact yet</span>}
        </span>
        {p.phone && (
          <span className="relative z-10 -mr-2 flex shrink-0 items-center">
            <WhatsAppLink
              phone={p.phone}
              iconOnly
              label={`Message ${p.name} on WhatsApp`}
              onClick={stop}
            />
            <a
              href={telUrl(p.phone)}
              onClick={stop}
              aria-label={`Call ${p.name}`}
              className={iconPill}
            >
              <Phone className="size-4" aria-hidden />
            </a>
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {p.promoCodes.length === 0 ? (
          <span className="text-[13px] text-muted-foreground">No codes linked yet</span>
        ) : (
          p.promoCodes.map((c) => (
            <Link
              key={c}
              to="/admin/promos"
              search={{ code: c }}
              onClick={onPlainClick(() => onOpenCode(c))}
              aria-label={`Open code ${c}`}
              className={cn(
                codeTag,
                "relative z-10 transition-colors duration-150 hover:bg-foreground/10",
                ring,
              )}
            >
              {c}
            </Link>
          ))
        )}
      </div>

      <dl className="mb-auto mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[13px] text-muted-foreground">People</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{b.payers}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[13px] text-muted-foreground">Money in</dt>
          <dd className="mt-0.5 font-semibold">
            <MoneyPair zmw={b.revenue.ZMW} usd={b.revenue.USD} empty={money(0, "ZMW")} />
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex min-h-11 items-center justify-between gap-3 border-t pt-4">
        <div className="min-w-0 text-sm">
          {owe ? (
            <>
              <span className="block text-[13px] text-muted-foreground">We owe</span>
              <span className="font-semibold text-amber-800 dark:text-amber-300">
                <SignedMoneyPair
                  value={{ ZMW: Math.max(0, b.owed.ZMW), USD: Math.max(0, b.owed.USD) }}
                />
              </span>
            </>
          ) : paidAhead ? (
            <span className="text-muted-foreground">Paid ahead</span>
          ) : (
            <span className="text-muted-foreground">
              {p.rule.kind === "none" ? "No payout rule" : "All settled"}
            </span>
          )}
        </div>
        {canPay && owe && (
          <button
            type="button"
            onClick={() => onPayout(p)}
            className={cn(pillSoft, "relative z-10 shrink-0")}
          >
            <Banknote className="size-4" aria-hidden /> Record payout
          </button>
        )}
      </div>
    </li>
  );
}

function Explain({ p, b }: { p: Partner; b: PartnerBalance }) {
  const earned =
    p.rule.kind === "per-signup"
      ? `${b.payers} paying subscriber${b.payers === 1 ? "" : "s"} × K${p.rule.amount} = ${money(b.earned.ZMW, "ZMW")} earned`
      : p.rule.kind === "percent"
        ? `${p.rule.percent}% of ${moneyBoth(b.revenue)} from their codes = ${moneyBoth(b.earned)} earned`
        : "No payout rule, so they earn nothing automatically";
  return (
    <>
      {earned}, minus {moneyBoth(b.paid)} paid out. Only payments that went through and weren't
      refunded count.
    </>
  );
}

/* ── Add or edit ── */

type RuleKind = PayoutRule["kind"];

export function PartnerFormModal({
  partner,
  open,
  onOpenChange,
  onSaved,
}: {
  partner: Partner | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved?: (p: Partner) => void;
}) {
  const db = useAdminDb();
  const partners = usePartners();
  const [v, setV] = useState({
    name: partner?.name ?? "",
    contactName: partner?.contactName ?? "",
    phone: partner?.phone ?? "",
    email: partner?.email ?? "",
    notes: partner?.notes ?? "",
    promoCodes: partner?.promoCodes ?? [],
  });
  const [kind, setKind] = useState<RuleKind>(partner?.rule.kind ?? "none");
  const [value, setValue] = useState(
    partner?.rule.kind === "per-signup"
      ? String(partner.rule.amount)
      : partner?.rule.kind === "percent"
        ? String(partner.rule.percent)
        : "",
  );
  const [error, setError] = useState("");
  const codes = [
    ...new Set([
      ...promos.map((x) => x.code),
      ...db.payments.map((x) => x.promoCode).filter((c): c is string => !!c),
      ...(partner?.promoCodes ?? []),
    ]),
  ].sort();
  const set = (k: keyof typeof v, val: string) => {
    setV((x) => ({ ...x, [k]: val }));
    setError("");
  };
  const formId = "partner-form";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = parseAmount(value);
    const rule: PayoutRule =
      kind === "per-signup"
        ? { kind, amount: n }
        : kind === "percent"
          ? { kind, percent: n }
          : { kind: "none" };
    const input = { ...v, rule };
    const problem = validatePartner(input);
    if (problem) return setError(problem);
    if (partner) {
      updatePartner(partner.id, input);
      toast.success("Partner saved");
    } else {
      const p = addPartner(input);
      toast.success(`${p.name} added`);
      onSaved?.(p);
    }
    onOpenChange(false);
  };

  const text = (
    id: string,
    k: keyof typeof v,
    label: string,
    placeholder: string,
    extra?: { type?: string; inputMode?: "tel" | "email"; hint?: string },
  ) => (
    <div>
      <Label htmlFor={id} {...(extra?.hint ? { hint: extra.hint } : {})}>
        {label}
      </Label>
      <input
        id={id}
        type={extra?.type ?? "text"}
        inputMode={extra?.inputMode}
        value={v[k] as string}
        onChange={(e) => set(k, e.target.value)}
        placeholder={placeholder}
        className={cn(softField, "h-12")}
      />
    </div>
  );

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={partner ? `Edit ${partner.name}` : "Add a partner"}
      description="An influencer, a students' union or a campus rep who shares our promo codes."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} className={primaryButton}>
            {partner ? "Save changes" : "Add partner"}
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className="grid gap-x-10 gap-y-6 md:grid-cols-2"
      >
        <div className="space-y-5">
          {text("pf-name", "name", "Name", "e.g. CBU Students' Union")}
          {text("pf-contact", "contactName", "Contact person", "e.g. Natasha, welfare secretary", {
            hint: "Optional",
          })}
          <div className="grid gap-4 sm:grid-cols-2">
            {text("pf-phone", "phone", "Phone", "+260 97…", {
              type: "tel",
              inputMode: "tel",
              hint: "For WhatsApp",
            })}
            {text("pf-email", "email", "Email", "name@mail.com", {
              type: "email",
              inputMode: "email",
              hint: "Optional",
            })}
          </div>
          <div>
            <Label htmlFor="pf-notes" hint="Optional">
              Notes
            </Label>
            <textarea
              id="pf-notes"
              rows={2}
              value={v.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="e.g. How and when we pay them"
              className={cn(softField, "resize-none")}
            />
          </div>
        </div>
        <div className="space-y-6">
          <div>
            <OptionPills<RuleKind>
              label="How we pay them"
              value={kind}
              onChange={(k) => {
                setKind(k);
                setValue("");
                setError("");
              }}
              options={[
                { value: "none", label: "No payout" },
                { value: "per-signup", label: "Kwacha per subscriber" },
                { value: "percent", label: "Percent of revenue" },
              ]}
            />
            {kind !== "none" && (
              <div className="mt-3 max-w-56">
                <label htmlFor="pf-value" className="sr-only">
                  {kind === "per-signup" ? "Kwacha per paying subscriber" : "Percent of revenue"}
                </label>
                <div className="relative">
                  {kind === "per-signup" && (
                    <span
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground"
                      aria-hidden
                    >
                      K
                    </span>
                  )}
                  <input
                    id="pf-value"
                    inputMode="decimal"
                    autoComplete="off"
                    value={value}
                    onChange={(e) => {
                      setValue(e.target.value);
                      setError("");
                    }}
                    placeholder={kind === "per-signup" ? "30" : "10"}
                    className={cn(
                      softField,
                      "h-12 tabular-nums",
                      kind === "per-signup" ? "pl-9" : "pr-10",
                    )}
                  />
                  {kind === "percent" && (
                    <span
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground"
                      aria-hidden
                    >
                      %
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[13px] text-muted-foreground">
                  {kind === "per-signup"
                    ? "For each person who pays with their code."
                    : "Of what their codes bring in, in each currency."}
                </p>
              </div>
            )}
          </div>
          <TogglePills
            label="Their promo codes"
            hint="A code belongs to one partner"
            values={v.promoCodes}
            onChange={(c) => {
              setV((x) => ({ ...x, promoCodes: c }));
              setError("");
            }}
            options={codes.map((c) => {
              const other = partnerForCode(partners, c);
              return {
                value: c,
                label: <span className="font-mono">{c}</span>,
                note: other && other.id !== partner?.id ? `now ${other.name}` : undefined,
              };
            })}
          />
          {v.promoCodes.some((c) => {
            const o = partnerForCode(partners, c);
            return o && o.id !== partner?.id;
          }) && (
            <p className="text-[13px] text-muted-foreground">
              Codes that are with another partner move to this one when you save.
            </p>
          )}
        </div>
        {error && (
          <div className="md:col-span-2">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}
      </form>
    </ResponsiveModal>
  );
}

/* ── Payout ── */

export function PayoutModal({
  partner,
  open,
  onOpenChange,
}: {
  partner: Partner;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const db = useAdminDb();
  const expenses = useExpenses();
  const balance = partnerBalance(partner, db.payments, expenses);
  const startCurrency: Currency = balance.owed.ZMW <= 0 && balance.owed.USD > 0 ? "USD" : "ZMW";
  const [date, setDate] = useState(TODAY);
  const [currency, setCurrency] = useState<Currency>(startCurrency);
  const [amount, setAmount] = useState(
    balance.owed[startCurrency] > 0 ? String(balance.owed[startCurrency]) : "",
  );
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState("");
  const formId = "payout-form";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError("Pick the date you paid.");
    if (!Number.isFinite(n) || n <= 0) return setError("Enter an amount above zero.");
    if (!recordPayout(partner.id, { date, amount: n, currency, note, receipt }))
      return setError(
        "Couldn't save. The receipt photo is probably too big; remove it or pick a smaller one.",
      );
    toast.success(`Payout to ${partner.name} recorded`);
    onOpenChange(false);
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<RoundIcon icon={Banknote} />}
      title={`Pay ${partner.name}`}
      description={`We owe ${moneyBoth(balance.owed)}. Send the money first, then record it here. It's saved in Money out and lowers the balance.`}
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} className={primaryButton}>
            Record payout
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className="grid gap-x-10 gap-y-6 md:grid-cols-2"
      >
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="po-amount">Amount</Label>
              <MoneyInput
                id="po-amount"
                currency={currency}
                value={amount}
                onChange={(s) => {
                  setAmount(s);
                  setError("");
                }}
              />
            </div>
            <div>
              <Label htmlFor="po-date">Date paid</Label>
              <DayField id="po-date" value={date} onChange={setDate} />
            </div>
          </div>
          <OptionPills
            label="Currency"
            value={currency}
            onChange={(c) => {
              setCurrency(c);
              if (balance.owed[c] > 0) setAmount(String(balance.owed[c]));
            }}
            options={currencyOptions}
          />
        </div>
        <div className="space-y-6">
          <div>
            <Label htmlFor="po-note" hint="Optional">
              Note
            </Label>
            <textarea
              id="po-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Airtel Money, ref AM12345"
              className={cn(softField, "resize-none")}
            />
          </div>
          <div>
            <Label htmlFor="po-receipt" hint="Optional">
              Receipt
            </Label>
            <ReceiptPicker id="po-receipt" value={receipt} onChange={setReceipt} />
          </div>
        </div>
        {error && (
          <div className="md:col-span-2">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}
      </form>
    </ResponsiveModal>
  );
}
