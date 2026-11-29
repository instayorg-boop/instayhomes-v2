import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Pencil, Plus, ReceiptText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, BackLink, Field, fieldSelectCls, FilterBar, KpiCard, MoneyPair, Notice, PageHeader, Panel, PillTabs,
  selectCls, TableCard, TableEmpty, Td, textLink, Th, THead, Tr,
} from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { sourceLabel, useAdminDb, type Currency, type Source } from "@/lib/admin-users";
import {
  addExpense, ALL_TIME, categoryLabel, deleteExpense, expensesByCategory, expensesIn, expenseTotals, fmtDay, monthLabel, monthRange,
  monthsBetween, money, readFileAsDataUrl, RECEIPT_WARN_BYTES, TODAY, updateExpense, useExpenses, validateExpense,
  type Expense, type ExpenseCategory, type ExpenseInput, type Range,
} from "@/lib/admin-finance";
import { usePartners } from "@/lib/admin-partners";
import { sources, useCampaigns } from "@/lib/admin-traffic";

export const Route = createFileRoute("/admin/finance/expenses")({
  head: () => adminHead("Money out", "The expense log: ads, payouts, staff, hosting and more."),
  component: MoneyOut,
});

const sel = fieldSelectCls;
const categories = Object.keys(categoryLabel) as ExpenseCategory[];

function MoneyOut() {
  const expenses = useExpenses();
  const partners = usePartners();
  const [preset, setPreset] = useState<string>("all");
  const [from, setFrom] = useState("2026-11-01");
  const [to, setTo] = useState(TODAY);
  const [category, setCategory] = useState<"all" | ExpenseCategory>("all");
  const [editing, setEditing] = useState<Expense | "new" | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [viewing, setViewing] = useState<Expense | null>(null);

  const range: Range = preset === "all" ? ALL_TIME : preset === "custom" ? { from: from || null, to: to || null } : monthRange(preset);
  const inRange = expensesIn(expenses, range);
  const rows = inRange.filter((e) => category === "all" || e.category === category);
  const total = expenseTotals(rows);
  const partnerName = (id: string) => partners.find((p) => p.id === id)?.name ?? "Removed partner";
  const months = monthsBetween("2026-06", TODAY).reverse();
  const byCategory = expensesByCategory(inRange);
  const tabs = [
    { id: "all" as const, label: "Every category", count: inRange.length },
    ...categories.map((c) => ({ id: c, label: categoryLabel[c], count: inRange.filter((e) => e.category === c).length })),
  ];

  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/finance">Finance</BackLink>}
        title="Money out"
        sub="Everything we spend, entered by hand."
        action={<ActionButton onClick={() => setEditing("new")}><Plus /> Add expense</ActionButton>}
      />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <KpiCard
          label="Spent"
          value={<MoneyPair zmw={total.ZMW} usd={total.USD} empty={money(0, "ZMW")} />}
          hint={`${rows.length} expense${rows.length === 1 ? "" : "s"}`}
        />
        <Panel title="By category" className="lg:col-span-2">
          {inRange.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing in these dates.</p>
          ) : (
            <ul className="divide-y text-sm">
              {byCategory.map((c) => (
                <li key={c.key} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="text-foreground">{c.label}</span>
                  <MoneyPair zmw={c.total.ZMW} usd={c.total.USD} className="justify-end font-medium" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <PillTabs label="Category" items={tabs} value={category} onChange={setCategory} className="mb-3 mt-6" />

      <TableCard
        label="Expenses"
        minWidth={900}
        toolbar={
          <FilterBar className="mb-0">
            <select className={selectCls} value={preset} onChange={(e) => setPreset(e.target.value)} aria-label="Dates">
              <option value="all">All time</option>
              {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
              <option value="custom">Custom dates</option>
            </select>
            {preset === "custom" && (
              <>
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-40" aria-label="From" />
                <span className="text-sm text-muted-foreground">to</span>
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-40" aria-label="To" />
              </>
            )}
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{rows.length} shown</span>
          </FilterBar>
        }
      >
        <THead>
          <Th>Date</Th><Th>Category</Th><Th>Note</Th><Th align="right">Amount</Th><Th>For</Th><Th>Receipt</Th><Th>Added by</Th><Th><span className="sr-only">Actions</span></Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={8} icon={ReceiptText} title="No expenses match">
              Try other dates or another category.
            </TableEmpty>
          )}
          {rows.map((e) => (
            <Tr key={e.id} className="[&>td]:align-top">
              <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDay(e.date)}</Td>
              <Td>{categoryLabel[e.category]}</Td>
              <Td><span className="line-clamp-2 max-w-xs break-words">{e.note}</span></Td>
              <Td align="right" className="whitespace-nowrap font-medium">{money(e.amount, e.currency)}</Td>
              <Td>
                {e.source && <Link to="/admin/traffic/$id" params={{ id: e.source }} className={`${textLink} block w-fit font-normal`}>{sourceLabel[e.source]}{e.campaign ? `: ${e.campaign}` : ""}</Link>}
                {e.partnerId && <Link to="/admin/partners/$id" params={{ id: e.partnerId }} className={`${textLink} block w-fit font-normal`}>{partnerName(e.partnerId)}</Link>}
                {!e.source && !e.partnerId && <span className="text-muted-foreground">—</span>}
              </Td>
              <Td>{e.receipt ? <button type="button" className={`${textLink} underline`} onClick={() => setViewing(e)}>View</button> : <span className="text-muted-foreground">—</span>}</Td>
              <Td>{e.createdBy}{e.updatedAt && <span className="block text-xs text-muted-foreground">Edited</span>}</Td>
              <Td align="right">
                <div className="flex justify-end gap-1">
                  <Button size="icon" variant="ghost" className="size-8" onClick={() => setEditing(e)} aria-label="Edit expense"><Pencil /></Button>
                  <Button size="icon" variant="ghost" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeleting(e)} aria-label="Delete expense"><Trash2 /></Button>
                </div>
              </Td>
            </Tr>
          ))}
        </tbody>
        {rows.length > 0 && (
          <tfoot className="border-t bg-muted/30">
            <tr>
              <Td colSpan={3} className="font-medium">Total <span className="font-normal text-muted-foreground">· {rows.length} expense{rows.length === 1 ? "" : "s"}</span></Td>
              <Td align="right" className="font-medium"><MoneyPair zmw={total.ZMW} usd={total.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>
              <Td colSpan={4} />
            </tr>
          </tfoot>
        )}
      </TableCard>

      {editing && <ExpenseDialog key={editing === "new" ? "new" : editing.id} expense={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      <DeleteDialog expense={deleting} onClose={() => setDeleting(null)} />
      <Dialog open={!!viewing} onOpenChange={(o) => { if (!o) setViewing(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Receipt</DialogTitle><DialogDescription>{viewing?.note}</DialogDescription></DialogHeader>
          {viewing?.receipt && <img src={viewing.receipt} alt="Receipt" className="max-h-[70vh] w-full rounded-lg border object-contain" />}
        </DialogContent>
      </Dialog>
    </>
  );
}

const blank: ExpenseInput = { date: TODAY, category: "ads", amount: 0, currency: "ZMW", note: "", receipt: null, source: null, campaign: null, partnerId: null };

function ExpenseDialog({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const db = useAdminDb();
  const partners = usePartners();
  const campaigns = useCampaigns();
  const [v, setV] = useState<ExpenseInput>(expense ?? blank);
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const set = <K extends keyof ExpenseInput>(k: K, val: ExpenseInput[K]) => setV((x) => ({ ...x, [k]: val }));
  const campaignNames = [...new Set([
    ...campaigns.filter((c) => c.source === v.source).map((c) => c.name),
    ...db.users.filter((u) => u.source === v.source && u.sourceDetail).map((u) => u.sourceDetail!),
  ])];

  const pickFile = async (file: File | undefined) => {
    setWarning("");
    if (!file) return;
    if (!file.type.startsWith("image/")) return setWarning("Pick a photo (JPG or PNG).");
    if (file.size > RECEIPT_WARN_BYTES) setWarning(`This photo is ${(file.size / 1024 / 1024).toFixed(1)} MB. The demo keeps receipts in this browser, which only holds a few MB in total, so it may not save. A smaller photo or a screenshot works better.`);
    try { set("receipt", await readFileAsDataUrl(file)); } catch { setWarning("Couldn't read that file."); }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { ...v, amount: Number(amount) };
    const problem = validateExpense(input);
    if (problem) return setError(problem);
    const ok = expense ? updateExpense(expense.id, input) : !!addExpense(input);
    if (!ok) return setError("Couldn't save. The receipt photo is probably too big for this browser; remove it or pick a smaller one.");
    toast.success(expense ? "Expense updated" : "Expense added");
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{expense ? "Edit expense" : "Add expense"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date" id="ex-date"><Input id="ex-date" type="date" value={v.date} max={TODAY} onChange={(e) => set("date", e.target.value)} className="h-10" /></Field>
            <Field label="Category" id="ex-cat">
              <select id="ex-cat" className={sel} value={v.category} onChange={(e) => set("category", e.target.value as ExpenseCategory)}>
                {categories.map((c) => <option key={c} value={c}>{categoryLabel[c]}</option>)}
              </select>
            </Field>
            <Field label="Amount" id="ex-amount"><Input id="ex-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="h-10" /></Field>
            <Field label="Currency" id="ex-cur">
              <select id="ex-cur" className={sel} value={v.currency} onChange={(e) => set("currency", e.target.value as Currency)}>
                <option value="ZMW">Kwacha (K)</option><option value="USD">Dollars ($)</option>
              </select>
            </Field>
          </div>
          <Field label="Note" id="ex-note"><Textarea id="ex-note" rows={2} value={v.note} onChange={(e) => set("note", e.target.value)} placeholder="e.g. Instagram story ads, first week of December" /></Field>
          <Field label="Receipt photo (optional)" id="ex-receipt">
            <Input id="ex-receipt" type="file" accept="image/*" onChange={(e) => void pickFile(e.target.files?.[0])} className="h-10" />
            {warning && <Notice tone="warning" icon={AlertTriangle} className="p-3">{warning}</Notice>}
            {v.receipt && (
              <div className="flex items-center gap-3">
                <img src={v.receipt} alt="Receipt preview" className="size-16 rounded-lg border object-cover" />
                <ActionButton type="button" size="sm" variant="outline" onClick={() => set("receipt", null)}>Remove photo</ActionButton>
              </div>
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="For a traffic source (optional)" id="ex-source">
              <select id="ex-source" className={sel} value={v.source ?? ""} onChange={(e) => setV((x) => ({ ...x, source: (e.target.value || null) as Source | null, campaign: null }))}>
                <option value="">None</option>
                {sources.map((s) => <option key={s} value={s}>{sourceLabel[s]}</option>)}
              </select>
            </Field>
            <Field label="Campaign (optional)" id="ex-campaign">
              <Input id="ex-campaign" list="ex-campaigns" disabled={!v.source} value={v.campaign ?? ""} onChange={(e) => set("campaign", e.target.value || null)} placeholder={v.source ? "e.g. Story ad, November" : "Pick a source first"} className="h-10" />
              <datalist id="ex-campaigns">{campaignNames.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
          </div>
          <Field label="Paid to a partner (optional)" id="ex-partner" hint={v.partnerId && v.category !== "partner-payout" ? "Only the category \"Influencer or partner payout\" lowers what we owe them." : undefined}>
            <select id="ex-partner" className={sel} value={v.partnerId ?? ""} onChange={(e) => set("partnerId", e.target.value || null)}>
              <option value="">None</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={onClose}>Cancel</ActionButton>
            <ActionButton type="submit">{expense ? "Save changes" : "Add expense"}</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const done = () => { setReason(""); setError(""); onClose(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!expense) return;
    if (!reason.trim()) return setError("Add a reason. It goes in the log so the team knows why.");
    deleteExpense(expense.id, reason.trim());
    toast.success("Expense deleted");
    done();
  };
  return (
    <Dialog open={!!expense} onOpenChange={(o) => { if (!o) done(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete this expense?</DialogTitle>
          {expense && <DialogDescription>{categoryLabel[expense.category]}, {money(expense.amount, expense.currency)} on {fmtDay(expense.date)}: {expense.note}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Reason" id="del-reason"><Textarea id="del-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Entered twice" /></Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={done}>Cancel</ActionButton>
            <ActionButton type="submit" variant="destructive">Delete</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
