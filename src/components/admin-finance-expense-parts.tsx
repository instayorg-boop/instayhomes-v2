// Money out: one expense in a drawer (?expense=<id>), and the task windows to add, edit and delete
// expenses. Windows are landscape on desktop (two columns) and bottom drawers on phones.
import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Pencil, ReceiptText, Trash2 } from "@/components/admin-icons";
import { toast } from "sonner";
import {
  DetailDrawer,
  dangerButton,
  press,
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
  MoneyInput,
  parseAmount,
  quietLink,
  ReceiptPicker,
  RoundIcon,
  Section,
} from "@/components/admin-finance-kit";
import { Label, OptionPills, pillSoft } from "@/components/admin-users-kit";
import {
  addExpense,
  categoryLabel,
  deleteExpense,
  fmtDay,
  money,
  TODAY,
  updateExpense,
  useExpenses,
  validateExpense,
  type Expense,
  type ExpenseCategory,
  type ExpenseInput,
} from "@/lib/admin-finance";
import { usePartners } from "@/lib/admin-partners";
import { sources, useCampaigns } from "@/lib/admin-traffic";
import { fmtDateTime, sourceLabel, useAdminDb, type Source } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export const categories = Object.keys(categoryLabel) as ExpenseCategory[];

/* ── Drawer ── */

export function ExpenseDrawer({
  expenseId,
  open,
  onOpenChange,
  onEdit,
  onDelete,
}: {
  expenseId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onEdit: (e: Expense) => void;
  onDelete: (e: Expense) => void;
}) {
  const expenses = useExpenses();
  const partners = usePartners();
  const e = expenseId ? expenses.find((x) => x.id === expenseId) : undefined;
  if (!e) {
    return (
      <DetailDrawer
        open={open && Boolean(expenseId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this expense"
        icon={<RoundIcon icon={ReceiptText} tone="bg-muted text-foreground/70" />}
      >
        <p className="text-sm text-muted-foreground">
          It may have been deleted, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  const partner = e.partnerId ? partners.find((p) => p.id === e.partnerId) : undefined;
  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={e.note}
      description={`${categoryLabel[e.category]} · ${fmtDay(e.date)}`}
    >
      <div className="space-y-7">
        <div className="space-y-4">
          <p className="text-[32px] font-medium leading-none tracking-[-0.045em] tabular-nums">
            {money(e.amount, e.currency)}{" "}
            <span className="text-base font-normal tracking-normal text-muted-foreground">
              {e.currency === "ZMW" ? "Kwacha" : "US dollars"}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onEdit(e)}
              className={cn(pillSoft, "flex-1 md:flex-none")}
            >
              <Pencil className="size-4" aria-hidden /> Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(e)}
              className={cn(
                "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-destructive/10 px-4 text-sm font-semibold text-destructive hover:bg-destructive/15 md:h-9 md:flex-none",
                press,
              )}
            >
              <Trash2 className="size-4" aria-hidden /> Delete
            </button>
          </div>
        </div>

        <Section title="Details">
          <Facts>
            <Fact label="Date">{fmtDay(e.date)}</Fact>
            <Fact label="Category">{categoryLabel[e.category]}</Fact>
            <Fact label="Traffic source">
              {e.source ? (
                <Link to="/admin/traffic" search={{ source: e.source }} className={quietLink}>
                  {sourceLabel[e.source]}
                </Link>
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
              {e.campaign && <span className="block text-muted-foreground">{e.campaign}</span>}
            </Fact>
            <Fact label="Partner">
              {e.partnerId ? (
                <Link to="/admin/promos" search={{ partner: e.partnerId }} className={quietLink}>
                  {partner?.name ?? "Removed partner"}
                </Link>
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
              {e.partnerId && e.category !== "partner-payout" && (
                <span className="block text-[13px] text-muted-foreground">
                  Not a payout, so it doesn't lower what we owe them.
                </span>
              )}
            </Fact>
            <Fact label="Added by">
              {e.createdBy}, {fmtDateTime(e.createdAt)}
            </Fact>
            {e.updatedAt && <Fact label="Last edited">{fmtDateTime(e.updatedAt)}</Fact>}
          </Facts>
        </Section>

        <Section title="Receipt">
          {e.receipt ? (
            <a
              href={e.receipt}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-2xl border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <img
                src={e.receipt}
                alt={`Receipt for ${e.note}`}
                className="max-h-[60vh] w-full bg-muted object-contain"
              />
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">No photo. Use Edit to add one.</p>
          )}
        </Section>
      </div>
    </DetailDrawer>
  );
}

/* ── Add or edit ── */

const blank: ExpenseInput = {
  date: TODAY,
  category: "ads",
  amount: 0,
  currency: "ZMW",
  note: "",
  receipt: null,
  source: null,
  campaign: null,
  partnerId: null,
};

export function ExpenseModal({
  expense,
  open,
  onOpenChange,
}: {
  expense: Expense | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const db = useAdminDb();
  const partners = usePartners();
  const campaigns = useCampaigns();
  const [v, setV] = useState<ExpenseInput>(expense ?? blank);
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [error, setError] = useState("");
  const set = <K extends keyof ExpenseInput>(k: K, val: ExpenseInput[K]) => {
    setV((x) => ({ ...x, [k]: val }));
    setError("");
  };
  const campaignNames = v.source
    ? [
        ...new Set([
          ...campaigns.filter((c) => c.source === v.source).map((c) => c.name),
          ...db.users
            .filter((u) => u.source === v.source && u.sourceDetail)
            .map((u) => u.sourceDetail!),
        ]),
      ].slice(0, 6)
    : [];
  const formId = "expense-form";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { ...v, amount: parseAmount(amount) };
    const problem = validateExpense(input);
    if (problem) return setError(problem);
    const ok = expense ? updateExpense(expense.id, input) : !!addExpense(input);
    if (!ok)
      return setError(
        "Couldn't save. The receipt photo is probably too big for this browser; remove it or pick a smaller one.",
      );
    toast.success(expense ? "Expense updated" : "Expense added");
    onOpenChange(false);
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={expense ? "Edit expense" : "Add an expense"}
      description="Anything we spend: ads, payouts, staff, hosting, transport."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} className={primaryButton}>
            {expense ? "Save changes" : "Add expense"}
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
              <Label htmlFor="ex-amount">Amount</Label>
              <MoneyInput
                id="ex-amount"
                currency={v.currency}
                value={amount}
                onChange={(s) => {
                  setAmount(s);
                  setError("");
                }}
              />
            </div>
            <div>
              <Label htmlFor="ex-date">Date paid</Label>
              <DayField id="ex-date" value={v.date} onChange={(d) => set("date", d)} />
            </div>
          </div>
          <OptionPills
            label="Currency"
            value={v.currency}
            onChange={(c) => set("currency", c)}
            options={currencyOptions}
          />
          <OptionPills
            label="Category"
            value={v.category}
            onChange={(c) => set("category", c)}
            options={categories.map((c) => ({ value: c, label: categoryLabel[c] }))}
          />
          <div>
            <Label htmlFor="ex-note">What was it for?</Label>
            <textarea
              id="ex-note"
              rows={2}
              value={v.note}
              onChange={(e) => set("note", e.target.value)}
              placeholder="e.g. Instagram story ads, first week of December"
              className={cn(softField, "resize-none")}
            />
          </div>
        </div>
        <div className="space-y-6">
          <div>
            <Label htmlFor="ex-receipt" hint="Optional">
              Receipt
            </Label>
            <ReceiptPicker id="ex-receipt" value={v.receipt} onChange={(r) => set("receipt", r)} />
          </div>
          <OptionPills<"none" | Source>
            label="Paid for a traffic source?"
            value={v.source ?? "none"}
            onChange={(s) =>
              setV((x) => ({ ...x, source: s === "none" ? null : s, campaign: null }))
            }
            options={[
              { value: "none", label: "No" },
              ...sources.map((s) => ({ value: s, label: sourceLabel[s] })),
            ]}
          />
          {v.source && (
            <div>
              <Label htmlFor="ex-campaign" hint="Same name as on Traffic sources">
                Campaign
              </Label>
              <input
                id="ex-campaign"
                value={v.campaign ?? ""}
                onChange={(e) => set("campaign", e.target.value || null)}
                placeholder="e.g. Story ad, November"
                className={cn(softField, "h-12")}
              />
              {campaignNames.length > 0 && (
                <div
                  className="mt-2 flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Campaigns used before"
                >
                  {campaignNames.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => set("campaign", c)}
                      aria-pressed={v.campaign === c}
                      className={cn(
                        "inline-flex min-h-9 items-center rounded-full px-3 text-[13px] font-medium",
                        press,
                        v.campaign === c
                          ? "bg-foreground text-background"
                          : "bg-muted hover:bg-foreground/10",
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div>
            <OptionPills
              label="Paid to a partner?"
              value={v.partnerId ?? "none"}
              onChange={(id) => set("partnerId", id === "none" ? null : id)}
              options={[
                { value: "none", label: "No" },
                ...partners.map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
            {v.partnerId && v.category !== "partner-payout" && (
              <p className="mt-2 text-[13px] text-muted-foreground">
                Only the category "Influencer or partner payout" lowers what we owe them.
              </p>
            )}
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

/* ── Delete ── */

export function DeleteExpenseModal({
  expense,
  open,
  onOpenChange,
}: {
  expense: Expense;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError("Add a reason. It goes in the log so the team knows why.");
    deleteExpense(expense.id, reason.trim());
    toast.success("Expense deleted");
    onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={<RoundIcon icon={Trash2} tone="bg-destructive/10 text-destructive" />}
      title="Delete this expense?"
      description={`${categoryLabel[expense.category]}, ${money(expense.amount, expense.currency)} on ${fmtDay(expense.date)}: ${expense.note}`}
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form="delete-expense" className={dangerButton}>
            Delete
          </button>
        </>
      }
    >
      <form id="delete-expense" onSubmit={submit} noValidate>
        <Label htmlFor="del-reason" hint="Goes in the log">
          Reason
        </Label>
        <textarea
          id="del-reason"
          rows={3}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError("");
          }}
          placeholder="e.g. Entered twice"
          className={cn(softField, "resize-none")}
          aria-invalid={Boolean(error)}
        />
        {error && (
          <div className="mt-3">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}
      </form>
    </ResponsiveModal>
  );
}
