import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Megaphone } from "lucide-react";
import {
  adminHead, FilterBar, focusRing, MoneyPair, PageHeader, Panel, selectCls, TableCard, TableEmpty, Td, Th, THead, Tr,
} from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { useAdminDb } from "@/lib/admin-users";
import { ALL_TIME, monthLabel, monthRange, monthsBetween, money, TODAY, useExpenses, type Range } from "@/lib/admin-finance";
import { costLabel, pct, sourceStats } from "@/lib/admin-traffic";
import { useCan } from "@/lib/admin-team";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/traffic/")({
  head: () => adminHead("Traffic sources", "Where people come from, who pays, and what each source costs."),
  component: Traffic,
});

function Traffic() {
  const db = useAdminDb();
  const expenses = useExpenses();
  const can = useCan();
  const [preset, setPreset] = useState<string>("all");
  const [from, setFrom] = useState("2026-11-01");
  const [to, setTo] = useState(TODAY);
  const range: Range = preset === "all" ? ALL_TIME : preset === "custom" ? { from: from || null, to: to || null } : monthRange(preset);
  const rows = sourceStats(db, expenses, range);
  const max = Math.max(1, ...rows.map((r) => r.signups));
  const showRevenue = can("finance.revenue");
  const showSpend = can("finance.expenses");
  const cols = 4 + (showRevenue ? 1 : 0) + (showSpend ? 2 : 0);

  return (
    <>
      <PageHeader title="Traffic sources" sub="Where people heard about us, from what they told us at sign-up." />

      <TableCard
        label="Traffic sources"
        minWidth={900}
        toolbar={
          <FilterBar className="mb-0">
            <select className={selectCls} value={preset} onChange={(e) => setPreset(e.target.value)} aria-label="Dates">
              <option value="all">All time</option>
              {monthsBetween("2026-06", TODAY).reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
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
        }
      >
        <THead>
          <Th>Source</Th><Th>Sign-ups</Th><Th align="right">Paying</Th><Th align="right">Conversion</Th>
          {showRevenue && <Th align="right">Revenue</Th>}
          {showSpend && <><Th align="right">Ad spend</Th><Th align="right">Cost per new subscriber</Th></>}
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={cols} icon={Megaphone} title="No traffic sources yet">Sources show here once people sign up and say where they heard about us.</TableEmpty>
          )}
          {rows.map((r) => (
            <Tr key={r.key}>
              <Td>
                <Link to="/admin/traffic/$id" params={{ id: r.key }} className={cn("rounded-sm font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>{r.label}</Link>
              </Td>
              <Td>
                <div className="flex items-center gap-3">
                  <span className="w-8 text-right tabular-nums">{r.signups}</span>
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full rounded-full" style={{ width: `${(r.signups / max) * 100}%`, background: "var(--chart-1)" }} />
                  </div>
                </div>
              </Td>
              <Td align="right">{r.payers}</Td>
              <Td align="right">{pct(r.conversion)}</Td>
              {showRevenue && <Td align="right"><MoneyPair zmw={r.revenue.ZMW} usd={r.revenue.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>}
              {showSpend && (
                <>
                  <Td align="right"><MoneyPair zmw={r.spend.ZMW} usd={r.spend.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>
                  <Td align="right" className="whitespace-nowrap">{costLabel(r)}</Td>
                </>
              )}
            </Tr>
          ))}
        </tbody>
      </TableCard>

      <Panel className="mt-6" title="How these are counted">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-pretty text-muted-foreground marker:text-muted-foreground/60">
          <li>Sign-ups: people who signed up in these dates and said they came from this source.</li>
          <li>Paying: of those people, how many have paid (refunded payments don't count). Conversion is paying ÷ sign-ups.</li>
          {showRevenue && <li>Revenue: money received in these dates from people who came from this source.</li>}
          {showSpend && <li>Ad spend: expenses in these dates linked to this source in Money out. Cost per new subscriber is spend ÷ paying, in each currency.</li>}
        </ul>
      </Panel>
    </>
  );
}
