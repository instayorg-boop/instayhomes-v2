import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Compass, Copy, Link2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, BackLink, DetailLayout, EmptyState, Feed, FeedItem, Field, FilterBar, focusRing, KpiCard, KpiGrid,
  MoneyPair, Notice, PageHeader, Panel, selectCls, StatusPill, TableEmpty, Td, textLink, Th, THead, Toolbar, Tr,
} from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fmtDate, sourceLabel, statusLabel, useAdminDb, userStatus, userTotals } from "@/lib/admin-users";
import { ALL_TIME, inRange, monthLabel, monthRange, monthsBetween, money, TODAY, useExpenses, type Range } from "@/lib/admin-finance";
import {
  addCampaign, campaignStats, costLabel, deleteCampaign, isSource, pct, slugify, sourceStats, trackingLink, useCampaigns, validateCampaign,
  type Campaign,
} from "@/lib/admin-traffic";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { useCan } from "@/lib/admin-team";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/traffic/$id")({
  head: ({ params }) => adminHead(isSource(params.id) ? sourceLabel[params.id] : "Traffic source", "Sign-ups, subscribers, campaigns and spend for one traffic source."),
  component: SourcePage,
});

function SourcePage() {
  const { id } = Route.useParams();
  const db = useAdminDb();
  const expenses = useExpenses();
  const campaigns = useCampaigns();
  const log = useAuditLog();
  const can = useCan();
  const [preset, setPreset] = useState<string>("all");
  const [from, setFrom] = useState("2026-11-01");
  const [to, setTo] = useState(TODAY);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Campaign | null>(null);
  if (!isSource(id)) {
    return (
      <div className="rounded-xl border bg-card shadow-xs">
        <EmptyState icon={Compass} title="Unknown traffic source" action={<Link to="/admin/traffic" className={textLink}>All sources</Link>}>
          The link may be wrong.
        </EmptyState>
      </div>
    );
  }

  const range: Range = preset === "all" ? ALL_TIME : preset === "custom" ? { from: from || null, to: to || null } : monthRange(preset);
  const s = sourceStats(db, expenses, range).find((r) => r.key === id)!;
  const rows = campaignStats(db, expenses, campaigns, id, range);
  const mine = campaigns.filter((c) => c.source === id);
  const people = db.users.filter((u) => u.source === id && inRange(u.signedUpAt, range))
    .sort((a, b) => b.signedUpAt.localeCompare(a.signedUpAt));
  const showRevenue = can("finance.revenue");
  const showSpend = can("finance.expenses");
  const history = entriesFor(log, "traffic", id);
  const copy = (text: string) => { void navigator.clipboard?.writeText(text); toast.success("Link copied"); };
  const tiles = 3 + (showRevenue ? 1 : 0) + (showSpend ? 2 : 0);
  const campaignCols = 4 + (showRevenue ? 1 : 0) + (showSpend ? 2 : 0);

  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/traffic">All sources</BackLink>}
        title={sourceLabel[id]}
        sub="People who said they came from here."
        action={
          <Toolbar>
            {showRevenue && (
              <ActionButton variant="outline" asChild>
                <Link to="/admin/finance/payments" search={{ source: id, from: range.from ?? undefined, to: range.to ?? undefined }}>See their payments</Link>
              </ActionButton>
            )}
            <ActionButton onClick={() => setAdding(true)}><Plus /> Add campaign</ActionButton>
          </Toolbar>
        }
      />

      <FilterBar>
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

      <KpiGrid className={tiles === 4 ? "" : "lg:grid-cols-3"}>
        <KpiCard label="Sign-ups" value={s.signups} hint="In these dates" />
        <KpiCard label="Paying subscribers" value={s.payers} hint="Of those sign-ups" />
        <KpiCard label="Conversion" value={pct(s.conversion)} hint="Paying ÷ sign-ups" />
        {showRevenue && <KpiCard label="Revenue" value={<MoneyPair zmw={s.revenue.ZMW} usd={s.revenue.USD} empty={money(0, "ZMW")} />} />}
        {showSpend && <KpiCard label="Ad spend" value={<MoneyPair zmw={s.spend.ZMW} usd={s.spend.USD} empty={money(0, "ZMW")} />} />}
        {showSpend && <KpiCard label="Cost per new subscriber" value={costLabel(s)} />}
      </KpiGrid>

      <DetailLayout
        className="mt-6"
        aside={
          <Panel
            title="Tracking links"
            footer={<p className="text-xs text-muted-foreground">Not wired up yet: the sign-up page doesn't read <span className="font-mono">?src=</span> so these links count only once that's built.</p>}
          >
            {mine.length === 0 ? (
              <EmptyState icon={Link2} title="No tracking links yet" className="px-0 py-6">No tracking links for {sourceLabel[id]} yet.</EmptyState>
            ) : (
              <ul className="-my-2 divide-y">
                {mine.map((c) => (
                  <li key={c.id} className="flex items-start justify-between gap-2 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="font-medium text-foreground">{c.name}</span>
                      <span className="block break-all font-mono text-xs text-muted-foreground">{trackingLink(c.slug)}</span>
                    </span>
                    <span className="flex shrink-0 gap-0.5">
                      <Button size="icon" variant="ghost" className="size-8" onClick={() => copy(trackingLink(c.slug))} aria-label={`Copy link for ${c.name}`}><Copy /></Button>
                      <Button size="icon" variant="ghost" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setRemoving(c)} aria-label={`Remove ${c.name}`}><Trash2 /></Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        }
      >
        <Panel
          title="Campaigns"
          flush
          footer={<p className="text-xs text-muted-foreground">A campaign is what people typed or arrived with as the detail of their source. Spend counts when an expense in Money out names the same campaign.</p>}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm" aria-label="Campaigns">
              <THead>
                <Th>Campaign</Th><Th align="right">Sign-ups</Th><Th align="right">Paying</Th><Th align="right">Conversion</Th>
                {showRevenue && <Th align="right">Revenue</Th>}
                {showSpend && <><Th align="right">Spend</Th><Th align="right">Cost per subscriber</Th></>}
              </THead>
              <tbody>
                {rows.length === 0 && (
                  <TableEmpty colSpan={campaignCols} icon={Link2} title="No campaigns yet">Campaigns show here once people arrive with one.</TableEmpty>
                )}
                {rows.map((r) => (
                  <Tr key={r.key}>
                    <Td><span className={r.key ? "font-medium" : "text-muted-foreground"}>{r.label}</span></Td>
                    <Td align="right">{r.signups}</Td>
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
            </table>
          </div>
        </Panel>

        <Panel title="People" flush>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm" aria-label="People from this source">
              <THead>
                <Th>Name</Th><Th>Campaign</Th><Th>Signed up</Th><Th>Status</Th>{showRevenue && <Th align="right">Paid</Th>}
              </THead>
              <tbody>
                {people.length === 0 && (
                  <TableEmpty colSpan={showRevenue ? 5 : 4} title="Nobody in these dates">Try other dates.</TableEmpty>
                )}
                {people.map((u) => {
                  const st = userStatus(db, u.id);
                  const paid = userTotals(db, u.id);
                  return (
                    <Tr key={u.id}>
                      <Td>
                        <Link to="/admin/users/$id" params={{ id: u.id }} className={cn("rounded-sm font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>{u.name}</Link>
                      </Td>
                      <Td>
                        {u.sourceDetail ?? <span className="text-muted-foreground">—</span>}
                        {u.promoCode && <span className="block font-mono text-xs text-muted-foreground">{u.promoCode}</span>}
                      </Td>
                      <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDate(u.signedUpAt)}</Td>
                      <Td><StatusPill status={st.kind} label={statusLabel[st.kind]} /></Td>
                      {showRevenue && <Td align="right"><MoneyPair zmw={paid.ZMW} usd={paid.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>}
                    </Tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        {history.length > 0 && (
          <Panel title="History">
            <Feed>
              {history.map((e) => (
                <FeedItem key={e.id} meta={`${e.by} · ${fmtDate(e.at)}`}>
                  <p>{e.summary}</p>
                  {e.reason && <p className="text-muted-foreground">Reason: {e.reason}</p>}
                </FeedItem>
              ))}
            </Feed>
          </Panel>
        )}
      </DetailLayout>

      {adding && <AddCampaign source={id} campaigns={campaigns} onClose={() => setAdding(false)} />}
      <RemoveCampaign campaign={removing} onClose={() => setRemoving(null)} />
    </>
  );
}

function AddCampaign({ source, campaigns, onClose }: { source: Campaign["source"]; campaigns: Campaign[]; onClose: () => void }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const shown = touched ? slug : slugify(name);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { source, name, slug: shown };
    const problem = validateCampaign(campaigns, input);
    if (problem) return setError(problem);
    addCampaign(input);
    toast.success("Campaign added");
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a {sourceLabel[source]} campaign</DialogTitle>
          <DialogDescription>Use the same name in Money out so its spend counts here.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name" id="c-name">
            <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Story ad, December" className="h-10" />
          </Field>
          <Field label="Link code" id="c-slug" hint={<span className="break-all font-mono">{trackingLink(shown || "…")}</span>}>
            <Input id="c-slug" value={shown} onChange={(e) => { setTouched(true); setSlug(e.target.value.toLowerCase()); }} className="h-10 font-mono" placeholder="ig-dec" />
          </Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={onClose}>Cancel</ActionButton>
            <ActionButton type="submit">Add campaign</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RemoveCampaign({ campaign, onClose }: { campaign: Campaign | null; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const done = () => { setReason(""); setError(""); onClose(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!campaign) return;
    if (!reason.trim()) return setError("Add a reason. It goes in the log so the team knows why.");
    deleteCampaign(campaign.id, reason.trim());
    toast.success("Campaign removed");
    done();
  };
  return (
    <Dialog open={!!campaign} onOpenChange={(o) => { if (!o) done(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remove {campaign?.name}?</DialogTitle>
          <DialogDescription>People who already came through it keep their campaign name.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Reason" id="rc-reason">
            <Textarea id="rc-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Campaign ended" />
          </Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={done}>Cancel</ActionButton>
            <ActionButton type="submit" variant="destructive">Remove</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
