import { createFileRoute, Link } from "@tanstack/react-router";
import { Ticket, Users } from "lucide-react";
import {
  ActionButton, adminHead, BackLink, DefinitionList, DetailLayout, EmptyState, KpiCard, KpiGrid, MoneyPair, PageHeader, Panel, Row,
  ShareBar, StatusPill, Td, textLink, Th, THead, Toolbar, Tr,
} from "@/components/admin-ui";
import { formatMoney, planName, promoByCode, promoStats } from "@/lib/admin-sample";
import { plans } from "@/lib/plus";
import { partnerForCode, usePartners } from "@/lib/admin-partners";
import { fmtDay } from "@/lib/admin-finance";

export const Route = createFileRoute("/admin/promos/$code")({
  head: ({ params }) => adminHead(`Promo ${params.code}`, "Who used this promo code and what it earned."),
  component: PromoDetail,
});

function PromoDetail() {
  const { code } = Route.useParams();
  const partners = usePartners();
  const p = promoByCode(code);
  if (!p) {
    return (
      <div className="rounded-xl border bg-card shadow-xs">
        <EmptyState icon={Ticket} title="This code doesn't exist" action={<Link to="/admin/promos" className={textLink}>Back to codes</Link>}>
          New codes aren't saved in the demo.
        </EmptyState>
      </div>
    );
  }
  const s = promoStats(p);
  const split = plans.map((pl) => ({ name: pl.name, n: p.uses.filter((u) => u.plan === pl.id).length })).filter((x) => p.plans.includes(plans.find((pl) => pl.name === x.name)!.id));
  const partner = partnerForCode(partners, p.code);
  // Same rule as the list page.
  const status = p.active && p.ends >= "2026-11-26" ? "active" : "ended";
  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/promos">All promo codes</BackLink>}
        title={<span className="font-mono">{p.code}</span>}
        meta={<StatusPill status={status} />}
        sub={`${p.type === "percent" ? `${p.value}%` : `K${p.value}`} off · ${p.starts} to ${p.ends}`}
        action={partner ? (
          <Toolbar>
            <ActionButton variant="outline" asChild>
              <Link to="/admin/partners/$id" params={{ id: partner.id }}>Partner: {partner.name}</Link>
            </ActionButton>
          </Toolbar>
        ) : (
          <span className="text-sm text-muted-foreground">No partner. Link one from a partner's page.</span>
        )}
      />

      <KpiGrid className="lg:grid-cols-3">
        <KpiCard label="Times used" value={p.uses.length} hint={p.limit ? `of ${p.limit} allowed` : "No limit"} />
        <KpiCard label="People subscribed" value={s.subscribers} hint="Each person counted once" />
        <KpiCard label="Revenue" value={<MoneyPair zmw={s.revenueZMW} usd={s.revenueUSD} empty="K0" />} hint="Kwacha and dollars kept apart" />
      </KpiGrid>

      <DetailLayout
        className="mt-6"
        aside={
          <>
            <Panel title="Details">
              <DefinitionList>
                <Row label="Discount">{p.type === "percent" ? `${p.value}%` : `K${p.value}`} off</Row>
                <Row label="Runs">{fmtDay(p.starts)} to {fmtDay(p.ends)}</Row>
                <Row label="Works on">{p.plans.map(planName).join(", ")}</Row>
                <Row label="Max uses">{p.limit ?? "No limit"}</Row>
                <Row label="Partner">
                  {partner ? <Link to="/admin/partners/$id" params={{ id: partner.id }} className={textLink}>{partner.name}</Link> : <span className="text-muted-foreground">None</span>}
                </Row>
              </DefinitionList>
            </Panel>
            <Panel title="Which plan they chose">
              <ul className="space-y-4">
                {split.map((x) => (
                  <li key={x.name}>
                    <ShareBar label={x.name} value={x.n} max={p.uses.length} />
                  </li>
                ))}
              </ul>
            </Panel>
          </>
        }
      >
        <Panel title="Who used this code" flush>
          {p.uses.length === 0 ? (
            <EmptyState icon={Users} title="Nobody yet">People who pay with this code show here.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm" aria-label="Who used this code">
                <THead><Th>Name</Th><Th>Plan</Th><Th>Date</Th><Th align="right">Paid</Th></THead>
                <tbody>
                  {p.uses.map((u) => (
                    <Tr key={u.email + u.date}>
                      <Td>
                        <span className="block font-medium text-foreground">{u.name}</span>
                        <span className="block max-w-56 truncate text-xs text-muted-foreground" title={u.email}>{u.email}</span>
                      </Td>
                      <Td>{planName(u.plan)}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDay(u.date)}</Td>
                      <Td align="right" className="whitespace-nowrap">{formatMoney(u.amount, u.currency)}</Td>
                    </Tr>
                  ))}
                </tbody>
                <tfoot className="border-t bg-muted/30">
                  <tr>
                    <Td colSpan={3} className="font-medium">Total</Td>
                    <Td align="right" className="font-medium"><MoneyPair zmw={s.revenueZMW} usd={s.revenueUSD} empty="K0" className="justify-end" /></Td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Panel>
      </DetailLayout>
    </>
  );
}
