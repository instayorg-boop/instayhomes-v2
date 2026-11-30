import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDownLeft, Copy, Eye, Pause, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { adminHead, MoneyPair } from "@/components/admin-ui";
import { ChipMenu, OptionPills, ring } from "@/components/admin-users-kit";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import {
  cardCls, cardList, EmptyBox, FiltersButton, FiltersModal, headPrimary, MenuItem, nameLink, onPlainClick, PageHead, RowMenu, rowCls,
  SearchField, ShowingLine, stop, tableWrap, thCls, thRight, useCopy, useParamDrawer, useTask,
} from "@/components/admin-finance-kit";
import { NewPromoModal, partnerOf, PauseModal, PromoDrawer, PromoPill } from "@/components/admin-promos-parts";
import { fmtDay } from "@/lib/admin-finance";
import { usePartners, type Partner } from "@/lib/admin-partners";
import { planName, promoDiscount, promos as samplePromos, promoStats, promoStatus, type Promo, type PromoStatus } from "@/lib/admin-sample";
import { useCan } from "@/lib/admin-team";
import { plans, type PlanId } from "@/lib/plus";
import { cn } from "@/lib/utils";

type Search = { code?: string | undefined };

export const Route = createFileRoute("/admin/promos/")({
  validateSearch: (s: Record<string, unknown>): Search => ({ code: typeof s["code"] === "string" && s["code"] ? s["code"].toUpperCase() : undefined }),
  head: () => adminHead("Promo codes", "Create promo codes and see who subscribes with them."),
  component: Promos,
});

type StatusView = "all" | PromoStatus;
type Sort = "ending" | "used" | "code";
type Task = { kind: "new" } | { kind: "pause"; promo: Promo };

function Promos() {
  const [rows, setRows] = useState(samplePromos);
  const partners = usePartners();
  const can = useCan();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const goTo = useNavigate();
  const copy = useCopy();
  const [q, setQ] = useState("");
  const [view, setView] = useState<StatusView>("all");
  const [partner, setPartner] = useState("all");
  const [plan, setPlan] = useState<"all" | PlanId>("all");
  const [sort, setSort] = useState<Sort>("ending");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const task = useTask<Task>();

  const drawer = useParamDrawer(
    search.code,
    (code) => void navigate({ search: { code } }),
    () => void navigate({ search: {}, replace: true }),
  );

  const setActive = (code: string, active: boolean) => {
    setRows((r) => r.map((p) => (p.code === code ? { ...p, active } : p)));
    toast.success(active ? `${code} is back on` : `${code} is paused`);
  };
  const actions = {
    partners,
    canPayments: can("finance.revenue"),
    onOpen: drawer.open,
    onCopy: (p: Promo) => copy(p.code, p.code),
    onPause: (p: Promo) => task.start({ kind: "pause", promo: p }),
    onResume: (p: Promo) => setActive(p.code, true),
    onPayments: (p: Promo) => void goTo({ to: "/admin/finance/payments", search: { promo: p.code } }),
  };

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter((p) => {
      const pt = partnerOf(partners, p);
      return (view === "all" || promoStatus(p) === view) &&
        (partner === "all" || (partner === "none" ? !pt : pt?.id === partner)) &&
        (plan === "all" || p.plans.includes(plan)) &&
        (!needle || [p.code, pt?.name ?? ""].some((f) => f.toLowerCase().includes(needle)));
    })
    .sort((a, b) => (sort === "code" ? a.code.localeCompare(b.code) : sort === "used" ? b.uses.length - a.uses.length : statusRank(a) - statusRank(b) || a.ends.localeCompare(b.ends)));
  const count = (v: StatusView) => (v === "all" ? rows.length : rows.filter((p) => promoStatus(p) === v).length);
  const live = count("active");
  const people = rows.reduce((t, p) => t + promoStats(p).subscribers, 0);

  const filterCount = [partner !== "all", plan !== "all", sort !== "ending"].filter(Boolean).length;
  const clearFilters = () => { setPartner("all"); setPlan("all"); setSort("ending"); };
  const clearAll = () => { clearFilters(); setQ(""); setView("all"); };
  const filtered = filterCount > 0 || Boolean(needle) || view !== "all";
  const open = rows.find((p) => p.code === drawer.shown) ?? null;
  const t = task.task;

  return (
    <>
      <PageHead
        title="Promo codes"
        sub={<><span className="tabular-nums">{live}</span> live · <span className="tabular-nums">{people}</span> {people === 1 ? "person" : "people"} subscribed with a code</>}
        actions={<button type="button" onClick={() => task.start({ kind: "new" })} className={headPrimary}><Plus className="size-4" aria-hidden /> New promo code</button>}
      />

      <div className="flex items-center gap-2">
        <SearchField value={q} onChange={setQ} label="Search codes or partners" />
        <ChipMenu
          label="Status"
          value={view}
          onChange={setView}
          allValue="all"
          options={([["all", "Every code"], ["active", "Live"], ["paused", "Paused"], ["scheduled", "Starts later"], ["ended", "Ended"]] as const)
            .filter(([v]) => v === "all" || count(v) > 0 || v === view)
            .map(([v, l]) => ({ value: v, label: `${l} · ${count(v)}` }))}
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      {filtered && <ShowingLine shown={shown.length} total={rows.length} onClear={clearAll} />}

      <FiltersModal open={filtersOpen} onOpenChange={setFiltersOpen} onClear={clearFilters} shown={shown.length} noun={["code", "codes"]}>
        <OptionPills label="Sort by" value={sort} onChange={setSort} options={[{ value: "ending", label: "Ending soonest" }, { value: "used", label: "Most used" }, { value: "code", label: "Code A–Z" }]} />
        <OptionPills label="Works on" value={plan} onChange={setPlan} options={[{ value: "all", label: "Any plan" }, ...plans.map((p) => ({ value: p.id, label: p.name }))]} />
        <OptionPills
          label="Partner"
          className="md:col-span-2"
          value={partner}
          onChange={setPartner}
          options={[{ value: "all", label: "Any" }, { value: "none", label: "No partner" }, ...partners.map((p) => ({ value: p.id, label: p.name }))]}
        />
      </FiltersModal>

      {shown.length === 0 ? (
        <EmptyBox onClear={filtered ? clearAll : null}>{filtered ? "No codes match these filters." : "No promo codes yet. Create one to share."}</EmptyBox>
      ) : (
        <>
          <ul className={cardList} aria-label="Promo codes">
            {shown.map((p) => <PromoCard key={p.code} p={p} {...actions} />)}
          </ul>
          <div className={tableWrap}>
            <table className="w-full text-sm" aria-label="Promo codes">
              <thead>
                <tr className="border-b">
                  <th scope="col" className={thCls}>Code</th>
                  <th scope="col" className={thCls}>Discount</th>
                  <th scope="col" className={thRight}>Used</th>
                  <th scope="col" className={thRight}>Revenue</th>
                  <th scope="col" className={thCls}>Status</th>
                  <th scope="col" className={thCls}>Ends</th>
                  <th scope="col" className={thCls}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => <PromoRow key={p.code} p={p} {...actions} />)}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p className="mt-6 text-[13px] text-muted-foreground">Sample data. New codes and pauses are kept until you reload the page.</p>

      <PromoDrawer
        promo={open}
        code={drawer.shown}
        open={Boolean(search.code)}
        onOpenChange={(o) => { if (!o) drawer.close(); }}
        onPause={actions.onPause}
        onResume={actions.onResume}
      />
      {t?.kind === "new" && (
        <NewPromoModal key={task.key} open={task.open} onOpenChange={task.onOpenChange} existing={rows} onCreate={(p) => setRows((r) => [p, ...r])} />
      )}
      {t?.kind === "pause" && (
        <PauseModal key={task.key} promo={t.promo} open={task.open} onOpenChange={task.onOpenChange} onConfirm={() => setActive(t.promo.code, false)} />
      )}
    </>
  );
}

const statusRank = (p: Promo) => ({ active: 0, scheduled: 1, paused: 2, ended: 3 })[promoStatus(p)];

/* ── Rows and cards ── */

type RowProps = {
  p: Promo; partners: Partner[]; canPayments: boolean;
  onOpen: (code: string) => void; onCopy: (p: Promo) => void; onPause: (p: Promo) => void; onResume: (p: Promo) => void; onPayments: (p: Promo) => void;
};

function PromoMenu({ p, canPayments, onOpen, onCopy, onPause, onResume, onPayments }: RowProps) {
  const s = promoStatus(p);
  return (
    <RowMenu label={`More for ${p.code}`}>
      <MenuItem icon={Eye} onSelect={() => onOpen(p.code)}>Open details</MenuItem>
      <MenuItem icon={Copy} onSelect={() => onCopy(p)}>Copy code</MenuItem>
      {canPayments && <MenuItem icon={ArrowDownLeft} onSelect={() => onPayments(p)}>See payments</MenuItem>}
      {(s === "active" || s === "scheduled") && (
        <>
          <DropdownMenuSeparator />
          <MenuItem icon={Pause} onSelect={() => onPause(p)}>Pause code</MenuItem>
        </>
      )}
      {s === "paused" && (
        <>
          <DropdownMenuSeparator />
          <MenuItem icon={Play} onSelect={() => onResume(p)}>Turn back on</MenuItem>
        </>
      )}
    </RowMenu>
  );
}

function PromoRow(props: RowProps) {
  const { p, partners, onOpen } = props;
  const s = promoStats(p);
  const partner = partnerOf(partners, p);
  return (
    <tr onClick={() => onOpen(p.code)} className={rowCls}>
      <td>
        <Link to="/admin/promos" search={{ code: p.code }} onClick={onPlainClick(() => onOpen(p.code))} className={cn(nameLink, "font-mono")}>{p.code}</Link>
        <span className="block truncate text-xs text-muted-foreground">{partner?.name ?? "No partner"}</span>
      </td>
      <td>
        <span className="block whitespace-nowrap">{promoDiscount(p)}</span>
        <span className="block max-w-52 truncate text-xs text-muted-foreground">{p.plans.map(planName).join(", ")}</span>
      </td>
      <td className="whitespace-nowrap text-right tabular-nums">
        {p.uses.length}{p.limit ? <span className="text-muted-foreground"> / {p.limit}</span> : ""}
        <span className="block text-xs text-muted-foreground">{s.subscribers} {s.subscribers === 1 ? "person" : "people"}</span>
      </td>
      <td className="text-right"><MoneyPair zmw={s.revenueZMW} usd={s.revenueUSD} empty="K0" className="justify-end font-semibold" /></td>
      <td><PromoPill p={p} /></td>
      <td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDay(p.ends)}</td>
      <td className="text-right" onClick={stop}><PromoMenu {...props} /></td>
    </tr>
  );
}

function PromoCard(props: RowProps) {
  const { p, partners, onOpen } = props;
  const s = promoStats(p);
  const partner = partnerOf(partners, p);
  return (
    <li className={cardCls}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button type="button" onClick={() => onOpen(p.code)} className={cn("rounded-sm text-left font-mono text-base font-semibold after:absolute after:inset-0 after:rounded-3xl", ring)}>{p.code}</button>
        <PromoPill p={p} />
      </div>
      <p className="mt-0.5 text-[13px] text-muted-foreground">{promoDiscount(p)} · {partner?.name ?? "No partner"} · ends {fmtDay(p.ends)}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-sm tabular-nums">
          {p.uses.length} used{p.limit ? ` of ${p.limit}` : ""} · <MoneyPair zmw={s.revenueZMW} usd={s.revenueUSD} empty="K0" className="font-semibold" />
        </span>
        <div className="relative z-10"><PromoMenu {...props} /></div>
      </div>
    </li>
  );
}
