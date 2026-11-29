import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SearchX } from "lucide-react";
import {
  adminHead, BackLink, FilterBar, focusRing, KpiCard, KpiGrid, MoneyPair, PageHeader, selectCls, StatusPill, TableCard, TableEmpty,
  Td, Th, THead, Tr,
} from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { methodLabel, sourceLabel, useAdminDb, type PaymentMethod, type Source } from "@/lib/admin-users";
import {
  ALL_TIME, discountOf, filterPayments, fmtDay, monthLabel, monthRange, monthsBetween, money, moneyBoth, moneyIn, TODAY,
  type PaymentFilter, type Range,
} from "@/lib/admin-finance";
import { promos } from "@/lib/admin-sample";
import { plans, type PlanId } from "@/lib/plus";
import { isSource } from "@/lib/admin-traffic";
import { cn } from "@/lib/utils";

type Search = { from?: string | undefined; to?: string | undefined; source?: Source | undefined; promo?: string | undefined; plan?: PlanId | undefined };
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
const isDate = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export const Route = createFileRoute("/admin/finance/payments")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    from: isDate(s["from"]),
    to: isDate(s["to"]),
    source: typeof s["source"] === "string" && isSource(s["source"]) ? s["source"] : undefined,
    promo: str(s["promo"]),
    plan: plans.some((p) => p.id === s["plan"]) ? (s["plan"] as PlanId) : undefined,
  }),
  head: () => adminHead("Money in", "Every payment, online and manual, with filters and totals."),
  component: MoneyIn,
});

const resultLabel: Record<string, string> = { succeeded: "Paid", failed: "Failed", abandoned: "Abandoned", refunded: "Refunded" };

function MoneyIn() {
  const search = Route.useSearch();
  const db = useAdminDb();
  const hasDates = !!(search.from || search.to);
  const [preset, setPreset] = useState<string>(hasDates ? "custom" : "all");
  const [from, setFrom] = useState(search.from ?? "2026-11-01");
  const [to, setTo] = useState(search.to ?? TODAY);
  const [plan, setPlan] = useState<PaymentFilter["plan"]>(search.plan ?? "all");
  const [method, setMethod] = useState<PaymentFilter["method"]>("all");
  const [promo, setPromo] = useState(search.promo ?? "all");
  const [source, setSource] = useState<PaymentFilter["source"]>(search.source ?? "all");
  const [channel, setChannel] = useState<PaymentFilter["channel"]>("all");
  const [includeFailed, setIncludeFailed] = useState(false);

  const range: Range = preset === "all" ? ALL_TIME : preset === "custom" ? { from: from || null, to: to || null } : monthRange(preset);
  const filter = { range, plan, method, promo, source, channel };
  const rows = filterPayments(db, { ...filter, includeFailed });
  const t = moneyIn(filterPayments(db, { ...filter, includeFailed: true }));
  const users = new Map(db.users.map((u) => [u.id, u]));
  const codes = [...new Set([...promos.map((p) => p.code), ...db.payments.map((p) => p.promoCode).filter((c): c is string => !!c)])].sort();
  const months = monthsBetween("2026-06", TODAY).reverse();

  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/finance">Finance</BackLink>}
        title="Money in"
        sub="Every payment, online and manual. Kwacha and dollars are kept apart."
      />

      <KpiGrid>
        <KpiCard
          label="Revenue"
          value={<MoneyPair zmw={t.net.ZMW} usd={t.net.USD} empty={money(0, "ZMW")} />}
          hint={`${moneyBoth(t.gross)} before refunds`}
        />
        <KpiCard
          label="Refunds"
          value={<MoneyPair zmw={t.refunds.ZMW} usd={t.refunds.USD} empty={money(0, "ZMW")} />}
          hint={`${t.refunded} payment${t.refunded === 1 ? "" : "s"}`}
        />
        <KpiCard
          label="Promo discounts given"
          value={<MoneyPair zmw={t.discounts.ZMW} usd={t.discounts.USD} empty={money(0, "ZMW")} />}
          hint={`${t.withPromo} payment${t.withPromo === 1 ? "" : "s"} with a code`}
        />
        <KpiCard label="Payments" value={t.paid} hint={`${t.failed} failed, ${t.abandoned} abandoned`} />
      </KpiGrid>

      <TableCard
        className="mt-6"
        label="Payments"
        minWidth={1000}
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
            <select className={selectCls} value={plan} onChange={(e) => setPlan(e.target.value as typeof plan)} aria-label="Plan">
              <option value="all">Any plan</option>
              {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className={selectCls} value={method} onChange={(e) => setMethod(e.target.value as typeof method)} aria-label="Payment method">
              <option value="all">Any method</option>
              {(Object.keys(methodLabel) as PaymentMethod[]).map((m) => <option key={m} value={m}>{methodLabel[m]}</option>)}
            </select>
            <select className={selectCls} value={promo} onChange={(e) => setPromo(e.target.value)} aria-label="Promo code">
              <option value="all">Any promo code</option>
              <option value="none">No promo code</option>
              {codes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className={selectCls} value={source} onChange={(e) => setSource(e.target.value as typeof source)} aria-label="Traffic source">
              <option value="all">Any source</option>
              {(Object.keys(sourceLabel) as Source[]).map((s) => <option key={s} value={s}>{sourceLabel[s]}</option>)}
            </select>
            <select className={selectCls} value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)} aria-label="Online or manual">
              <option value="all">Online and manual</option>
              <option value="online">Online only</option>
              <option value="manual">Manual only</option>
            </select>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm text-foreground shadow-xs hover:border-foreground/25">
              <input type="checkbox" checked={includeFailed} onChange={(e) => setIncludeFailed(e.target.checked)} className={cn("size-4 accent-foreground", focusRing)} />
              Show failed and abandoned <span className="tabular-nums text-muted-foreground">({t.failed + t.abandoned})</span>
            </label>
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{rows.length} shown</span>
          </FilterBar>
        }
        footer={<span className="text-xs">Refunds count in the month the payment was made. Discounts are the plan price minus what was paid, for payments with a promo code that were not refunded.</span>}
      >
        <THead>
          <Th>Date</Th><Th>Person</Th><Th>Plan</Th><Th align="right">Amount</Th><Th>Method</Th><Th>Promo</Th><Th>Source</Th><Th>Status</Th><Th>Reference</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={9} icon={SearchX} title="No payments match these filters">
              Try other dates, or set the filters back to Any.
            </TableEmpty>
          )}
          {rows.map((p) => {
            const u = users.get(p.userId);
            const status = p.status === "succeeded" && p.refundedAt ? "refunded" : p.status;
            return (
              <Tr key={p.id} className="[&>td]:align-top">
                <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDay(p.createdAt)}</Td>
                <Td>
                  <Link to="/admin/users/$id" params={{ id: p.userId }} className={cn("rounded-sm font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>{u?.name ?? p.userId}</Link>
                  {p.recordedBy && <span className="block text-xs text-muted-foreground">Recorded by {p.recordedBy}</span>}
                </Td>
                <Td>{plans.find((x) => x.id === p.plan)?.name ?? p.plan}</Td>
                <Td align="right" className="whitespace-nowrap">
                  <span className={p.refundedAt || p.status !== "succeeded" ? "text-muted-foreground line-through" : "font-medium"}>{money(p.amount, p.currency)}</span>
                </Td>
                <Td>
                  {methodLabel[p.method]}
                  <span className="mt-1 block"><StatusPill status={p.channel} label={p.channel === "manual" ? "Manual" : "Online"} dot={false} /></span>
                </Td>
                <Td>
                  {p.promoCode ? (
                    <>
                      <span className="font-mono text-[13px]">{p.promoCode}</span>
                      <span className="block text-xs tabular-nums text-muted-foreground">{money(discountOf(p), p.currency)} off</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </Td>
                <Td>{u ? sourceLabel[u.source] : <span className="text-muted-foreground">—</span>}</Td>
                <Td>
                  <StatusPill status={status} label={resultLabel[status] ?? status} />
                  {p.failureReason && <span className="mt-1 block max-w-48 text-xs text-muted-foreground">{p.failureReason}</span>}
                  {p.refundedAt && <span className="mt-1 block max-w-48 text-xs text-muted-foreground">{fmtDay(p.refundedAt)}{p.refundReason ? `: ${p.refundReason}` : ""}</span>}
                </Td>
                <Td><span className="font-mono text-xs text-muted-foreground">{p.reference ?? "—"}</span></Td>
              </Tr>
            );
          })}
        </tbody>
        {rows.length > 0 && (
          <tfoot className="border-t bg-muted/30">
            <tr>
              <Td colSpan={3} className="font-medium">Revenue after refunds <span className="font-normal text-muted-foreground">· {t.paid} payment{t.paid === 1 ? "" : "s"}</span></Td>
              <Td align="right" className="font-medium"><MoneyPair zmw={t.net.ZMW} usd={t.net.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>
              <Td colSpan={5} />
            </tr>
          </tfoot>
        )}
      </TableCard>
    </>
  );
}
