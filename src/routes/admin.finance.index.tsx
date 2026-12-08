import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, Download } from "@/components/admin-icons";
import { adminHead, BarChart, MoneyPair, ShareBar } from "@/components/admin-ui";
import {
  DateRangeMenu,
  headPrimary,
  headSecondary,
  KeyNumbers,
  PageHead,
  pickLabel,
  pickRange,
  quietLink,
  Segmented,
  SignedMoneyPair,
  thisMonth,
  type DatePick,
} from "@/components/admin-finance-kit";
import { useAdminDb } from "@/lib/admin-users";
import {
  dataMonths,
  downloadCsv,
  expensesIn,
  expenseTotals,
  filterPayments,
  financeCsv,
  minus,
  money,
  moneyBoth,
  moneyIn,
  monthLabel,
  monthly,
  rangeLabel,
  revenueByPlan,
  revenueBySource,
  useExpenses,
  type Breakdown,
} from "@/lib/admin-finance";
import { revenueByPartner, usePartners } from "@/lib/admin-partners";
import { costLabel, sourceStats } from "@/lib/admin-traffic";
import { useCan } from "@/lib/admin-team";
import { PlanPricesCard } from "@/components/admin-plan-prices";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/finance/")({
  head: () => adminHead("Finance", "Money in, money out and profit for any month or dates."),
  component: Finance,
});

type Split = "plan" | "source" | "partner";

function Finance() {
  const db = useAdminDb();
  const expenses = useExpenses();
  const partners = usePartners();
  const can = useCan();
  const seeOut = can("finance.expenses");
  const [pick, setPick] = useState<DatePick>(thisMonth);
  const [chart, setChart] = useState<"in" | "out">("in");
  const [split, setSplit] = useState<Split>("plan");

  const range = pickRange(pick);
  const payments = filterPayments(db, { range, includeFailed: true });
  const t = moneyIn(payments);
  const out = expenseTotals(expensesIn(expenses, range));
  const prof = minus(t.net, out);
  const traffic = sourceStats(db, expenses, range).filter(
    (r) => r.signups || r.payers || r.spend.ZMW || r.spend.USD,
  );
  const months = monthly(db.payments, expenses, dataMonths(db.payments, expenses));
  const showing = seeOut ? chart : "in";

  const exportCsv = () => {
    const csv = financeCsv(db, expenses, range, {
      includeExpenses: seeOut,
      partnerName: (id) => partners.find((p) => p.id === id)?.name ?? id,
    });
    const name =
      pick.preset === "all"
        ? "all-time"
        : pick.preset === "custom"
          ? `${range.from ?? "start"}-to-${range.to ?? "today"}`
          : pick.preset;
    downloadCsv(`instayhomes-finance-${name}.csv`, csv);
  };

  const splitRows: Record<Split, Breakdown<string>[]> = {
    plan: revenueByPlan(payments),
    source: revenueBySource(db, payments),
    partner: revenueByPartner(payments, partners),
  };
  const linkFor = (k: string, label: string): ReactNode =>
    split === "source" ? (
      <Link to="/admin/traffic" search={{ source: k }} className={quietLink}>
        {label}
      </Link>
    ) : split === "partner" && k !== "none" ? (
      <Link to="/admin/promos" search={{ partner: k }} className={quietLink}>
        {label}
      </Link>
    ) : (
      label
    );
  const rows = splitRows[split];
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <>
      <PageHead
        title="Finance"
        sub="Kwacha and dollars are kept apart, never added together."
        actions={
          <>
            <Link
              to="/admin/finance/payments"
              search={{ from: range.from ?? undefined, to: range.to ?? undefined }}
              className={headSecondary}
            >
              <ArrowDownLeft className="size-4" aria-hidden /> Money in
            </Link>
            {seeOut && (
              <Link to="/admin/finance/expenses" className={headSecondary}>
                <ArrowUpRight className="size-4" aria-hidden /> Money out
              </Link>
            )}
            <button type="button" onClick={exportCsv} className={headPrimary}>
              <Download className="size-4" aria-hidden /> Export CSV{seeOut ? "" : " (payments)"}
            </button>
          </>
        }
      />
      {seeOut && <PlanPricesCard />}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <DateRangeMenu value={pick} onChange={setPick} wide />
        <span className="text-[13px] text-muted-foreground">
          {pick.preset === "custom" ? rangeLabel(range) : `Showing ${pickLabel(pick)}`}
        </span>
      </div>

      <KeyNumbers
        items={
          seeOut
            ? [
                {
                  label: "Money in",
                  value: <MoneyPair zmw={t.net.ZMW} usd={t.net.USD} empty={money(0, "ZMW")} />,
                  hint: `${t.paid} payment${t.paid === 1 ? "" : "s"}${t.refunds.ZMW || t.refunds.USD ? `, after ${moneyBoth(t.refunds)} refunded` : ""}`,
                },
                {
                  label: "Money out",
                  value: <MoneyPair zmw={out.ZMW} usd={out.USD} empty={money(0, "ZMW")} />,
                  hint: "Expenses in these dates",
                },
                {
                  label: "Profit",
                  value: <SignedMoneyPair value={prof} />,
                  hint: "In minus out, per currency",
                },
              ]
            : [
                {
                  label: "Money in",
                  value: <MoneyPair zmw={t.net.ZMW} usd={t.net.USD} empty={money(0, "ZMW")} />,
                  hint: `${t.paid} payment${t.paid === 1 ? "" : "s"}`,
                },
                {
                  label: "Refunds",
                  value: (
                    <MoneyPair zmw={t.refunds.ZMW} usd={t.refunds.USD} empty={money(0, "ZMW")} />
                  ),
                },
                {
                  label: "Promo discounts given",
                  value: (
                    <MoneyPair
                      zmw={t.discounts.ZMW}
                      usd={t.discounts.USD}
                      empty={money(0, "ZMW")}
                    />
                  ),
                },
              ]
        }
      />
      {seeOut && (
        <p className="mt-3 text-[13px] text-muted-foreground">
          Refunds {moneyBoth(t.refunds)} · promo discounts {moneyBoth(t.discounts)} · {t.failed}{" "}
          failed and {t.abandoned} unfinished attempts
        </p>
      )}

      {/* Month by month */}
      <section className="mt-8 rounded-3xl border bg-card p-5 md:p-6" aria-labelledby="mbm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="mbm" className="text-[19px] font-medium tracking-[-0.03em]">
              Month by month
            </h2>
            <p className="text-[13px] text-muted-foreground">
              The chart is in Kwacha. The list below has both currencies.
            </p>
          </div>
          {seeOut && (
            <Segmented
              id="mbm-chart"
              label="Chart shows"
              value={chart}
              onChange={setChart}
              options={[
                { value: "in", label: "Money in" },
                { value: "out", label: "Money out" },
              ]}
            />
          )}
        </div>
        {months.length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">
            Payments and expenses show here month by month once there are some.
          </p>
        ) : (
          <>
            <BarChart
              key={showing}
              className="mt-6"
              label={
                showing === "in" ? "Money in per month, Kwacha" : "Money out per month, Kwacha"
              }
              data={months.map((m) => ({
                label: monthLabel(m.month).replace(" 2026", ""),
                value: showing === "in" ? m.in.ZMW : m.out.ZMW,
              }))}
              format={(v) => money(v, "ZMW")}
              color={showing === "in" ? 1 : 2}
              highlightLast
            />
            <div
              aria-hidden
              className="mt-6 hidden gap-x-4 border-t pt-3 text-xs text-muted-foreground md:grid md:grid-cols-[8rem_1fr_1fr_1fr]"
            >
              <span>Month</span>
              <span>Money in</span>
              {seeOut && (
                <>
                  <span>Money out</span>
                  <span>Profit</span>
                </>
              )}
            </div>
            <ul
              className="mt-3 divide-y border-t md:mt-1 md:border-t-0"
              aria-label="Money in and out per month"
            >
              {[...months].reverse().map((m) => (
                <li
                  key={m.month}
                  className="grid grid-cols-2 gap-x-4 gap-y-1 py-3 text-sm md:grid-cols-[8rem_1fr_1fr_1fr] md:items-baseline"
                >
                  <span className="col-span-2 font-semibold md:col-span-1">
                    {monthLabel(m.month)}
                  </span>
                  <span>
                    <span className="mr-1.5 text-muted-foreground md:hidden">In</span>
                    <MoneyPair zmw={m.in.ZMW} usd={m.in.USD} empty={money(0, "ZMW")} />
                  </span>
                  {seeOut && (
                    <>
                      <span>
                        <span className="mr-1.5 text-muted-foreground md:hidden">Out</span>
                        <MoneyPair zmw={m.out.ZMW} usd={m.out.USD} empty={money(0, "ZMW")} />
                      </span>
                      <span className="font-semibold">
                        <span className="mr-1.5 font-normal text-muted-foreground md:hidden">
                          Profit
                        </span>
                        <SignedMoneyPair value={m.profit} />
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div className={cn("mt-6 grid gap-6", seeOut && "lg:grid-cols-2")}>
        {/* Where the money came from */}
        <section className="rounded-3xl border bg-card p-5 md:p-6" aria-labelledby="split">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="split" className="text-[19px] font-medium tracking-[-0.03em]">
              Where the money came from
            </h2>
            <Segmented
              id="split"
              label="Split by"
              value={split}
              onChange={setSplit}
              options={[
                { value: "plan", label: "Plan" },
                { value: "source", label: "Source" },
                { value: "partner", label: "Partner" },
              ]}
            />
          </div>
          <p className="text-[13px] text-muted-foreground">Bars show the number of payments.</p>
          {rows.length === 0 ? (
            <p className="mt-5 text-sm text-muted-foreground">No money in during these dates.</p>
          ) : (
            <ul className="mt-5 space-y-4">
              {rows.map((r) => (
                <li key={r.key}>
                  <ShareBar
                    label={linkFor(r.key, r.label)}
                    value={r.count}
                    max={max}
                    display={<MoneyPair zmw={r.net.ZMW} usd={r.net.USD} empty={money(0, "ZMW")} />}
                  />
                  <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                    {r.count} payment{r.count === 1 ? "" : "s"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Cost per new subscriber */}
        {seeOut && (
          <section className="rounded-3xl border bg-card p-5 md:p-6" aria-labelledby="cps">
            <h2 id="cps" className="text-[19px] font-medium tracking-[-0.03em]">
              Cost per new subscriber
            </h2>
            <p className="text-[13px] text-pretty text-muted-foreground">
              Spend linked to a source, divided by the people from it who signed up in these dates
              and paid.
            </p>
            {traffic.length === 0 ? (
              <p className="mt-5 text-sm text-muted-foreground">
                No sign-ups, payers or linked spend in these dates.
              </p>
            ) : (
              <ul className="mt-4 divide-y">
                {traffic.map((r) => (
                  <li
                    key={r.key}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3 text-sm"
                  >
                    <span className="min-w-0">
                      <Link to="/admin/traffic" search={{ source: r.key }} className={quietLink}>
                        {r.label}
                      </Link>
                      <span className="block text-[13px] text-muted-foreground">
                        Spent{" "}
                        <MoneyPair zmw={r.spend.ZMW} usd={r.spend.USD} empty={money(0, "ZMW")} /> ·{" "}
                        {r.payers} paying
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{costLabel(r)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}
