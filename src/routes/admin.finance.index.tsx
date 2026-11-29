import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, Download, Megaphone } from "lucide-react";
import {
  ActionButton, adminHead, BarChart, EmptyState, FilterBar, KpiCard, KpiGrid, MoneyPair, PageHeader, Panel, selectCls, ShareBar,
  Td, textLink, Th, THead, Toolbar, Tr, TableEmpty,
} from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { useAdminDb } from "@/lib/admin-users";
import {
  ALL_TIME, dataMonths, downloadCsv, expensesIn, expenseTotals, filterPayments, financeCsv, minus, monthLabel, monthly, monthRange,
  monthsBetween, money, moneyBoth, moneyIn, rangeLabel, revenueByPlan, revenueBySource, TODAY, useExpenses,
  type Breakdown, type PerCurrency, type Range,
} from "@/lib/admin-finance";
import { revenueByPartner, usePartners } from "@/lib/admin-partners";
import { costLabel, sourceStats } from "@/lib/admin-traffic";
import { useCan } from "@/lib/admin-team";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/finance/")({
  head: () => adminHead("Finance", "Money in, money out and profit for any month or dates."),
  component: Finance,
});

function Finance() {
  const db = useAdminDb();
  const expenses = useExpenses();
  const partners = usePartners();
  const can = useCan();
  const seeOut = can("finance.expenses");
  const [preset, setPreset] = useState<string>(TODAY.slice(0, 7));
  const [from, setFrom] = useState("2026-11-01");
  const [to, setTo] = useState(TODAY);

  const range: Range = preset === "all" ? ALL_TIME : preset === "custom" ? { from: from || null, to: to || null } : monthRange(preset);
  const payments = filterPayments(db, { range, includeFailed: true });
  const spent = expensesIn(expenses, range);
  const t = moneyIn(payments);
  const out = expenseTotals(spent);
  const prof = minus(t.net, out);
  const traffic = sourceStats(db, expenses, range).filter((r) => r.signups || r.payers || r.spend.ZMW || r.spend.USD);
  const months = monthly(db.payments, expenses, dataMonths(db.payments, expenses));

  const exportCsv = () => {
    const csv = financeCsv(db, expenses, range, { includeExpenses: seeOut, partnerName: (id) => partners.find((p) => p.id === id)?.name ?? id });
    const name = preset === "all" ? "all-time" : preset === "custom" ? `${range.from ?? "start"}-to-${range.to ?? "today"}` : preset;
    downloadCsv(`instayhomes-finance-${name}.csv`, csv);
  };

  const refunded = t.refunds.ZMW || t.refunds.USD;

  return (
    <>
      <PageHeader
        title="Finance"
        sub={`${rangeLabel(range)}. Kwacha and dollars are kept apart, never added together.`}
        action={
          <Toolbar>
            <ActionButton variant="outline" asChild>
              <Link to="/admin/finance/payments" search={{ from: range.from ?? undefined, to: range.to ?? undefined }}>Money in</Link>
            </ActionButton>
            {seeOut && (
              <ActionButton variant="outline" asChild>
                <Link to="/admin/finance/expenses">Money out</Link>
              </ActionButton>
            )}
            <ActionButton onClick={exportCsv}><Download /> Export CSV{seeOut ? "" : " (payments)"}</ActionButton>
          </Toolbar>
        }
      />

      <FilterBar>
        <select className={selectCls} value={preset} onChange={(e) => setPreset(e.target.value)} aria-label="Dates">
          {monthsBetween("2026-06", TODAY).reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          <option value="all">All time</option>
          <option value="custom">Custom dates</option>
        </select>
        {preset === "custom" && (
          <>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-40" aria-label="From" />
            <span className="text-sm text-muted-foreground">to</span>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-40" aria-label="To" />
          </>
        )}
      </FilterBar>

      <KpiGrid className="lg:grid-cols-3">
        <KpiCard
          label="Money in"
          value={<MoneyPair zmw={t.net.ZMW} usd={t.net.USD} empty={money(0, "ZMW")} />}
          hint={`${t.paid} payments${refunded ? ` · after ${moneyBoth(t.refunds)} refunded` : ""}`}
        />
        {seeOut ? (
          <>
            <KpiCard label="Money out" value={<MoneyPair zmw={out.ZMW} usd={out.USD} empty={money(0, "ZMW")} />} hint="Expenses in these dates" />
            <KpiCard label="Profit" value={<SignedMoneyPair value={prof} />} hint="Money in minus money out, in each currency" />
          </>
        ) : (
          <>
            <KpiCard label="Refunds" value={<MoneyPair zmw={t.refunds.ZMW} usd={t.refunds.USD} empty={money(0, "ZMW")} />} />
            <KpiCard label="Promo discounts given" value={<MoneyPair zmw={t.discounts.ZMW} usd={t.discounts.USD} empty={money(0, "ZMW")} />} />
          </>
        )}
      </KpiGrid>
      {seeOut && (
        <p className="mt-3 text-xs text-muted-foreground">
          Refunds {moneyBoth(t.refunds)} · promo discounts given {moneyBoth(t.discounts)} · {t.failed} failed and {t.abandoned} abandoned attempts
        </p>
      )}

      <Panel title="Month by month" description="The charts are in Kwacha. The table has both currencies." className="mt-6" flush>
        {months.length === 0 ? (
          <EmptyState icon={BarChart3} title="No months to show yet">Payments and expenses show here month by month once there are some.</EmptyState>
        ) : (
          <>
            <div className={cn("grid gap-6 p-5", seeOut && "md:grid-cols-2")}>
              <div className="min-w-0">
                <h3 className="mb-3 text-[13px] font-medium text-muted-foreground">Money in (Kwacha)</h3>
                <BarChart label="Money in per month, Kwacha" data={months.map((m) => ({ label: monthLabel(m.month), value: m.in.ZMW }))} format={(v) => money(v, "ZMW")} color={1} highlightLast />
              </div>
              {seeOut && (
                <div className="min-w-0">
                  <h3 className="mb-3 text-[13px] font-medium text-muted-foreground">Money out (Kwacha)</h3>
                  <BarChart label="Money out per month, Kwacha" data={months.map((m) => ({ label: monthLabel(m.month), value: m.out.ZMW }))} format={(v) => money(v, "ZMW")} color={2} highlightLast />
                </div>
              )}
            </div>
            <div className="overflow-x-auto border-t">
              <table className="w-full min-w-[560px] text-sm" aria-label="Money in and out per month">
                <THead>
                  <Th>Month</Th><Th align="right">Money in</Th>
                  {seeOut && <><Th align="right">Money out</Th><Th align="right">Profit</Th></>}
                </THead>
                <tbody>
                  {[...months].reverse().map((m) => (
                    <Tr key={m.month}>
                      <Td className="whitespace-nowrap">{monthLabel(m.month)}</Td>
                      <Td align="right"><MoneyPair zmw={m.in.ZMW} usd={m.in.USD} className="justify-end" /></Td>
                      {seeOut && (
                        <>
                          <Td align="right"><MoneyPair zmw={m.out.ZMW} usd={m.out.USD} className="justify-end" /></Td>
                          <Td align="right" className="font-medium"><SignedMoneyPair value={m.profit} className="justify-end" /></Td>
                        </>
                      )}
                    </Tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <BreakdownPanel title="Revenue by plan" rows={revenueByPlan(payments)} />
        <BreakdownPanel
          title="Revenue by source"
          rows={revenueBySource(db, payments)}
          link={(k, label) => <Link to="/admin/traffic/$id" params={{ id: k }} className={textLink}>{label}</Link>}
        />
        <BreakdownPanel
          title="Revenue by partner"
          rows={revenueByPartner(payments, partners)}
          link={(k, label) => (k === "none" ? label : <Link to="/admin/partners/$id" params={{ id: k }} className={textLink}>{label}</Link>)}
        />
      </div>

      {seeOut && (
        <Panel
          title="Cost per new subscriber by source"
          className="mt-6"
          flush
          footer={<p className="text-xs text-muted-foreground">New paying subscribers: people who signed up in these dates from that source and have paid. Spend: expenses in these dates linked to the source.</p>}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm" aria-label="Cost per new subscriber by source">
              <THead>
                <Th>Source</Th><Th align="right">Spend</Th><Th align="right">New paying subscribers</Th><Th align="right">Cost per subscriber</Th>
              </THead>
              <tbody>
                {traffic.length === 0 && (
                  <TableEmpty colSpan={4} icon={Megaphone} title="Nothing from any source in these dates">
                    No sign-ups, payers or linked spend. Try other dates.
                  </TableEmpty>
                )}
                {traffic.map((r) => (
                  <Tr key={r.key}>
                    <Td><Link to="/admin/traffic/$id" params={{ id: r.key }} className={textLink}>{r.label}</Link></Td>
                    <Td align="right"><MoneyPair zmw={r.spend.ZMW} usd={r.spend.USD} className="justify-end" /></Td>
                    <Td align="right">{r.payers}</Td>
                    <Td align="right">{costLabel(r)}</Td>
                  </Tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}

function BreakdownPanel({ title, rows, link }: { title: string; rows: Breakdown<string>[]; link?: (key: string, label: string) => ReactNode }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Panel title={title} description="Bars show the number of payments.">
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No revenue in these dates.</p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.key}>
              <ShareBar
                label={link ? link(r.key, r.label) : r.label}
                value={r.count}
                max={max}
                display={<MoneyPair zmw={r.net.ZMW} usd={r.net.USD} empty={money(0, "ZMW")} />}
              />
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">{r.count} payment{r.count === 1 ? "" : "s"}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/**
 * MoneyPair for amounts that can go below zero (profit). The kit's MoneyPair formats with
 * formatMoney, which writes -50 as "K-50"; this uses the finance `money` helper instead.
 * Both zero shows "K0", like moneyBoth.
 */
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
