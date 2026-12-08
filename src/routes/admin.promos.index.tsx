import { useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  Copy,
  Eye,
  Handshake,
  Pause,
  Play,
  Plus,
  Ticket,
  UserPlus,
} from "@/components/admin-icons";
import { toast } from "sonner";
import {
  adminHead,
  cardCls as boxCls,
  EmptyState,
  MoneyPair,
  SectionHeader,
} from "@/components/admin-ui";
import { ChipMenu, OptionPills, pillSoft, ring } from "@/components/admin-users-kit";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import {
  cardCls,
  cardList,
  EmptyBox,
  FiltersButton,
  FiltersModal,
  headPrimary,
  headSecondary,
  MenuItem,
  nameLink,
  onPlainClick,
  PageHead,
  quietLink,
  RowMenu,
  rowCls,
  SearchField,
  ShowingLine,
  stop,
  tableWrap,
  thCls,
  thRight,
  useCopy,
  useParamDrawer,
  useTask,
} from "@/components/admin-finance-kit";
import {
  NewPromoModal,
  partnerOf,
  PauseModal,
  PromoDrawer,
  PromoPill,
} from "@/components/admin-promos-parts";
import {
  owesUs,
  PartnerCard,
  PartnerDrawer,
  PartnerFormModal,
  PayoutModal,
} from "@/components/admin-partners-parts";
import { fmtDay, moneyBoth, useExpenses, zero, type PerCurrency } from "@/lib/admin-finance";
import {
  addPromo,
  partnerBalance,
  setPromoActive,
  usePartners,
  usePromos,
  type Partner,
} from "@/lib/admin-partners";
import { useAdminDb } from "@/lib/admin-users";
import { planName } from "@/lib/admin-format";
import {
  promoDiscount,
  promoStats,
  promoStatus,
  type Promo,
  type PromoStatus,
} from "@/lib/admin-promos";
import { useCan } from "@/lib/admin-team";
import { plans, type PlanId } from "@/lib/plus";
import { cn } from "@/lib/utils";

type Search = { code?: string | undefined; partner?: string | undefined };
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);

// Promo codes and the partners who share them, on one page. A code opens in a drawer (?code=),
// a partner in another (?partner=); each links to the other.
export const Route = createFileRoute("/admin/promos/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    code: str(s["code"])?.toUpperCase(),
    partner: str(s["partner"]),
  }),
  head: () =>
    adminHead(
      "Promos & partners",
      "Promo codes, the partners who share them, and what we owe those partners.",
    ),
  component: Promos,
});

type StatusView = "all" | PromoStatus;
type Sort = "ending" | "used" | "code";
type Task =
  | { kind: "new" }
  | { kind: "pause"; promo: Promo }
  | { kind: "add-partner" }
  | { kind: "edit-partner"; partner: Partner }
  | { kind: "payout"; partner: Partner };

function Promos() {
  const rows = usePromos();
  const partners = usePartners();
  const db = useAdminDb();
  const expenses = useExpenses();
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
  const partnerDrawer = useParamDrawer(
    search.partner,
    (partner) => void navigate({ search: { partner } }),
    () => void navigate({ search: {}, replace: true }),
  );

  const setActive = (code: string, active: boolean) => {
    setPromoActive(code, active);
    toast.success(active ? `${code} is back on` : `${code} is paused`);
  };
  const actions = {
    partners,
    canPayments: can("finance.revenue"),
    onOpen: drawer.open,
    onOpenPartner: partnerDrawer.open,
    onCopy: (p: Promo) => copy(p.code, p.code),
    onPause: (p: Promo) => task.start({ kind: "pause", promo: p }),
    onResume: (p: Promo) => setActive(p.code, true),
    onPayments: (p: Promo) =>
      void goTo({ to: "/admin/finance/payments", search: { promo: p.code } }),
  };

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter((p) => {
      const pt = partnerOf(partners, p);
      return (
        (view === "all" || promoStatus(p) === view) &&
        (partner === "all" || (partner === "none" ? !pt : pt?.id === partner)) &&
        (plan === "all" || p.plans.includes(plan)) &&
        (!needle || [p.code, pt?.name ?? ""].some((f) => f.toLowerCase().includes(needle)))
      );
    })
    .sort((a, b) =>
      sort === "code"
        ? a.code.localeCompare(b.code)
        : sort === "used"
          ? b.uses.length - a.uses.length
          : statusRank(a) - statusRank(b) || a.ends.localeCompare(b.ends),
    );
  const count = (v: StatusView) =>
    v === "all" ? rows.length : rows.filter((p) => promoStatus(p) === v).length;
  const live = count("active");

  const partnerRows = partners
    .map((p) => ({ p, b: partnerBalance(p, db.payments, expenses) }))
    .sort(
      (a, b) =>
        b.b.owed.ZMW - a.b.owed.ZMW ||
        b.b.owed.USD - a.b.owed.USD ||
        a.p.name.localeCompare(b.p.name),
    );
  const owed = partnerRows.reduce<PerCurrency>(
    (t, r) => ({ ZMW: t.ZMW + Math.max(0, r.b.owed.ZMW), USD: t.USD + Math.max(0, r.b.owed.USD) }),
    zero(),
  );
  const partnerActions = {
    canPay: can("finance.expenses"),
    onOpen: partnerDrawer.open,
    onOpenCode: drawer.open,
    onEdit: (partner: Partner) => task.start({ kind: "edit-partner", partner }),
    onPayout: (partner: Partner) => task.start({ kind: "payout", partner }),
  };

  const filterCount = [partner !== "all", plan !== "all", sort !== "ending"].filter(Boolean).length;
  const clearFilters = () => {
    setPartner("all");
    setPlan("all");
    setSort("ending");
  };
  const clearAll = () => {
    clearFilters();
    setQ("");
    setView("all");
  };
  const filtered = filterCount > 0 || Boolean(needle) || view !== "all";
  const open = rows.find((p) => p.code === drawer.shown) ?? null;
  const t = task.task;

  return (
    <>
      <PageHead
        title="Promos & partners"
        sub={
          <span className="tabular-nums">
            {plural(rows.length, "code")} · {live} live · {plural(partners.length, "partner")} ·{" "}
            {owed.ZMW || owed.USD ? (
              <span className="font-medium text-foreground">{moneyBoth(owed)} owed</span>
            ) : (
              "nothing owed"
            )}
          </span>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => task.start({ kind: "new" })}
              className={headPrimary}
            >
              <Plus className="size-4" aria-hidden /> New code
            </button>
            <button
              type="button"
              onClick={() => task.start({ kind: "add-partner" })}
              className={headSecondary}
            >
              <UserPlus className="size-4" aria-hidden /> Add partner
            </button>
          </>
        }
      />

      <SectionHead title="Partners" count={partners.length} />
      {partnerRows.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title="No partners yet"
          className={boxCls}
          action={
            <button
              type="button"
              onClick={() => task.start({ kind: "add-partner" })}
              className={pillSoft}
            >
              <UserPlus className="size-4" aria-hidden /> Add partner
            </button>
          }
        >
          Add one, then link their promo codes.
        </EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="Partners">
          {partnerRows.map((r) => (
            <PartnerCard key={r.p.id} p={r.p} b={r.b} {...partnerActions} />
          ))}
        </ul>
      )}
      {partnerRows.some((r) => owesUs(r.b)) && (
        <p className="mt-3 text-[13px] text-muted-foreground">
          Owed is what their codes earned under the payout rule, minus payouts recorded in Money
          out. Kwacha and dollars are owed separately.
        </p>
      )}

      <SectionHead title="Codes" count={rows.length} className="mt-5" />
      <div className="flex items-center gap-2">
        <SearchField value={q} onChange={setQ} label="Search codes or partners" />
        <ChipMenu
          label="Status"
          value={view}
          onChange={setView}
          allValue="all"
          options={(
            [
              ["all", "Every code"],
              ["active", "Live"],
              ["paused", "Paused"],
              ["scheduled", "Starts later"],
              ["ended", "Ended"],
            ] as const
          )
            .filter(([v]) => v === "all" || count(v) > 0 || v === view)
            .map(([v, l]) => ({ value: v, label: `${l} · ${count(v)}` }))}
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      {filtered && <ShowingLine shown={shown.length} total={rows.length} onClear={clearAll} />}

      <FiltersModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onClear={clearFilters}
        shown={shown.length}
        noun={["code", "codes"]}
      >
        <OptionPills
          label="Sort by"
          value={sort}
          onChange={setSort}
          options={[
            { value: "ending", label: "Ending soonest" },
            { value: "used", label: "Most used" },
            { value: "code", label: "Code A–Z" },
          ]}
        />
        <OptionPills
          label="Works on"
          value={plan}
          onChange={setPlan}
          options={[
            { value: "all", label: "Any plan" },
            ...plans.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <OptionPills
          label="Partner"
          className="md:col-span-2"
          value={partner}
          onChange={setPartner}
          options={[
            { value: "all", label: "Any" },
            { value: "none", label: "No partner" },
            ...partners.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
      </FiltersModal>

      {shown.length === 0 ? (
        <EmptyBox onClear={filtered ? clearAll : null}>
          {filtered ? "No codes match these filters." : "No promo codes yet. Create one to share."}
        </EmptyBox>
      ) : (
        <>
          <ul className={cardList} aria-label="Promo codes">
            {shown.map((p) => (
              <PromoCard key={p.code} p={p} {...actions} />
            ))}
          </ul>
          <div className={tableWrap}>
            <table className="w-full text-sm" aria-label="Promo codes">
              <thead>
                <tr className="border-b">
                  <th scope="col" className={thCls}>
                    Code
                  </th>
                  <th scope="col" className={thCls}>
                    Partner
                  </th>
                  <th scope="col" className={thCls}>
                    Discount
                  </th>
                  <th scope="col" className={thRight}>
                    Used
                  </th>
                  <th scope="col" className={thRight}>
                    Revenue
                  </th>
                  <th scope="col" className={thCls}>
                    Status
                  </th>
                  <th scope="col" className={thCls}>
                    Ends
                  </th>
                  <th scope="col" className={thCls}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => (
                  <PromoRow key={p.code} p={p} {...actions} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <PromoDrawer
        promo={open}
        code={drawer.shown}
        open={Boolean(search.code)}
        onOpenChange={(o) => {
          if (!o) drawer.close();
        }}
        onPause={actions.onPause}
        onResume={actions.onResume}
      />
      <PartnerDrawer
        partnerId={partnerDrawer.shown}
        open={Boolean(search.partner)}
        onOpenChange={(o) => {
          if (!o) partnerDrawer.close();
        }}
        onEdit={partnerActions.onEdit}
        onPayout={partnerActions.onPayout}
      />
      {t?.kind === "new" && (
        <NewPromoModal
          key={task.key}
          open={task.open}
          onOpenChange={task.onOpenChange}
          existing={rows}
          onCreate={addPromo}
        />
      )}
      {t?.kind === "pause" && (
        <PauseModal
          key={task.key}
          promo={t.promo}
          open={task.open}
          onOpenChange={task.onOpenChange}
          onConfirm={() => setActive(t.promo.code, false)}
        />
      )}
      {t?.kind === "payout" && (
        <PayoutModal
          key={task.key}
          partner={t.partner}
          open={task.open}
          onOpenChange={task.onOpenChange}
        />
      )}
      {(t?.kind === "add-partner" || t?.kind === "edit-partner") && (
        <PartnerFormModal
          key={task.key}
          partner={t.kind === "edit-partner" ? t.partner : null}
          open={task.open}
          onOpenChange={task.onOpenChange}
          onSaved={(p) => partnerDrawer.open(p.id)}
        />
      )}
    </>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function SectionHead({
  title,
  count,
  className,
}: {
  title: string;
  count: number;
  className?: string;
}) {
  return (
    <SectionHeader
      className={cn("mb-3", className)}
      title={
        <>
          {title}{" "}
          <span className="text-[13px] font-normal tabular-nums text-muted-foreground">
            {count}
          </span>
        </>
      }
    />
  );
}

const statusRank = (p: Promo) => ({ active: 0, scheduled: 1, paused: 2, ended: 3 })[promoStatus(p)];

/* ── Rows and cards ── */

type RowProps = {
  p: Promo;
  partners: Partner[];
  canPayments: boolean;
  onOpen: (code: string) => void;
  onOpenPartner: (id: string) => void;
  onCopy: (p: Promo) => void;
  onPause: (p: Promo) => void;
  onResume: (p: Promo) => void;
  onPayments: (p: Promo) => void;
};

function PartnerName({
  partner,
  onOpenPartner,
  className,
}: {
  partner: Partner | null;
  onOpenPartner: (id: string) => void;
  className?: string;
}): ReactNode {
  if (!partner) return <span className="text-muted-foreground">No partner</span>;
  return (
    <Link
      to="/admin/promos"
      search={{ partner: partner.id }}
      onClick={onPlainClick(() => onOpenPartner(partner.id))}
      className={cn(quietLink, "font-medium", className)}
    >
      {partner.name}
    </Link>
  );
}

function PromoMenu({ p, canPayments, onOpen, onCopy, onPause, onResume, onPayments }: RowProps) {
  const s = promoStatus(p);
  return (
    <RowMenu label={`More for ${p.code}`}>
      <MenuItem icon={Eye} onSelect={() => onOpen(p.code)}>
        Open details
      </MenuItem>
      <MenuItem icon={Copy} onSelect={() => onCopy(p)}>
        Copy code
      </MenuItem>
      {canPayments && (
        <MenuItem icon={ArrowDownLeft} onSelect={() => onPayments(p)}>
          See payments
        </MenuItem>
      )}
      {(s === "active" || s === "scheduled") && (
        <>
          <DropdownMenuSeparator />
          <MenuItem icon={Pause} onSelect={() => onPause(p)}>
            Pause code
          </MenuItem>
        </>
      )}
      {s === "paused" && (
        <>
          <DropdownMenuSeparator />
          <MenuItem icon={Play} onSelect={() => onResume(p)}>
            Turn back on
          </MenuItem>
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
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted-foreground">
            <Ticket className="size-4" aria-hidden />
          </span>
          <Link
            to="/admin/promos"
            search={{ code: p.code }}
            onClick={onPlainClick(() => onOpen(p.code))}
            className={cn(nameLink, "font-mono")}
          >
            {p.code}
          </Link>
        </div>
      </td>
      <td className="max-w-48 truncate">
        <PartnerName partner={partner} onOpenPartner={props.onOpenPartner} />
      </td>
      <td>
        <span className="block whitespace-nowrap">{promoDiscount(p)}</span>
        <span className="block max-w-52 truncate text-xs text-muted-foreground">
          {p.plans.map(planName).join(", ")}
        </span>
      </td>
      <td className="whitespace-nowrap text-right tabular-nums">
        {p.uses.length}
        {p.limit ? <span className="text-muted-foreground"> / {p.limit}</span> : ""}
        <span className="block text-xs text-muted-foreground">
          {s.subscribers} {s.subscribers === 1 ? "person" : "people"}
        </span>
      </td>
      <td className="text-right">
        <MoneyPair
          zmw={s.revenueZMW}
          usd={s.revenueUSD}
          empty="K0"
          className="justify-end font-medium"
        />
      </td>
      <td>
        <PromoPill p={p} />
      </td>
      <td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDay(p.ends)}</td>
      <td className="text-right" onClick={stop}>
        <PromoMenu {...props} />
      </td>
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
        <button
          type="button"
          onClick={() => onOpen(p.code)}
          className={cn(
            "rounded-sm text-left font-mono text-sm font-medium after:absolute after:inset-0 after:rounded-2xl",
            ring,
          )}
        >
          {p.code}
        </button>
        <PromoPill p={p} />
      </div>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {promoDiscount(p)} ·{" "}
        <PartnerName
          partner={partner}
          onOpenPartner={props.onOpenPartner}
          className="relative z-10 text-foreground"
        />{" "}
        · ends {fmtDay(p.ends)}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-sm tabular-nums">
          {p.uses.length} used{p.limit ? ` of ${p.limit}` : ""} ·{" "}
          <MoneyPair zmw={s.revenueZMW} usd={s.revenueUSD} empty="K0" className="font-medium" />
        </span>
        <div className="relative z-10">
          <PromoMenu {...props} />
        </div>
      </div>
    </li>
  );
}
