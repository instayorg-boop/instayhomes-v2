import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Banknote, Eye, Pencil, Plus } from "lucide-react";
import { adminHead, StatusPill } from "@/components/admin-ui";
import { ChipMenu, OptionPills, ring, WhatsAppLink } from "@/components/admin-users-kit";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import {
  cardCls, cardList, EmptyBox, FiltersButton, FiltersModal, headPrimary, MenuItem, nameLink, onPlainClick, PageHead, RowMenu, rowCls,
  SearchField, ShowingLine, SignedMoneyPair, stop, tableWrap, thCls, thRight, useParamDrawer, useTask,
} from "@/components/admin-finance-kit";
import { owesUs, PartnerDrawer, PartnerFormModal, PayoutModal, ruleShort } from "@/components/admin-partners-parts";
import { useAdminDb } from "@/lib/admin-users";
import { moneyBoth, useExpenses, zero, type PerCurrency } from "@/lib/admin-finance";
import { partnerBalance, usePartners, type Partner, type PartnerBalance } from "@/lib/admin-partners";
import { useCan } from "@/lib/admin-team";
import { cn } from "@/lib/utils";

type Search = { partner?: string | undefined };

export const Route = createFileRoute("/admin/partners/")({
  validateSearch: (s: Record<string, unknown>): Search => ({ partner: typeof s["partner"] === "string" && s["partner"] ? s["partner"] : undefined }),
  head: () => adminHead("Partners", "Influencers, student unions and campus reps, and what we owe them."),
  component: Partners,
});

type View = "all" | "owe" | "settled" | "no-rule";
type Sort = "owed" | "name" | "payers";
type Task = { kind: "add" } | { kind: "edit"; partner: Partner } | { kind: "payout"; partner: Partner };
type RowData = { p: Partner; b: PartnerBalance };

const matches = (r: RowData, v: View) => v === "all" || (v === "owe" ? owesUs(r.b) : v === "settled" ? !owesUs(r.b) && r.p.rule.kind !== "none" : r.p.rule.kind === "none");

function Partners() {
  const db = useAdminDb();
  const expenses = useExpenses();
  const partners = usePartners();
  const can = useCan();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("all");
  const [rule, setRule] = useState<"all" | Partner["rule"]["kind"]>("all");
  const [sort, setSort] = useState<Sort>("owed");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const task = useTask<Task>();

  const drawer = useParamDrawer(
    search.partner,
    (id) => void navigate({ search: { partner: id } }),
    () => void navigate({ search: {}, replace: true }),
  );

  const all: RowData[] = partners.map((p) => ({ p, b: partnerBalance(p, db.payments, expenses) }));
  const owed = all.reduce<PerCurrency>((t, r) => ({ ZMW: t.ZMW + Math.max(0, r.b.owed.ZMW), USD: t.USD + Math.max(0, r.b.owed.USD) }), zero());
  const needle = q.trim().toLowerCase().replace(/\s/g, "");
  const rows = all
    .filter((r) => matches(r, view) && (rule === "all" || r.p.rule.kind === rule) &&
      (!needle || [r.p.name, r.p.contactName, r.p.phone, r.p.email, ...r.p.promoCodes].some((f) => f.toLowerCase().replace(/\s/g, "").includes(needle))))
    .sort((a, b) => (sort === "name" ? a.p.name.localeCompare(b.p.name) : sort === "payers" ? b.b.payers - a.b.payers : (b.b.owed.ZMW - a.b.owed.ZMW) || (b.b.owed.USD - a.b.owed.USD)));
  const count = (v: View) => all.filter((r) => matches(r, v)).length;

  const filterCount = [rule !== "all", sort !== "owed"].filter(Boolean).length;
  const clearFilters = () => { setRule("all"); setSort("owed"); };
  const clearAll = () => { clearFilters(); setQ(""); setView("all"); };
  const filtered = filterCount > 0 || Boolean(needle) || view !== "all";

  const actions = {
    canPay: can("finance.expenses"),
    onOpen: drawer.open,
    onEdit: (partner: Partner) => task.start({ kind: "edit", partner }),
    onPayout: (partner: Partner) => task.start({ kind: "payout", partner }),
  };
  const t = task.task;

  return (
    <>
      <PageHead
        title="Partners"
        sub={<>{partners.length} partner{partners.length === 1 ? "" : "s"} · {owed.ZMW || owed.USD ? <span className="font-semibold text-foreground">we owe {moneyBoth(owed)}</span> : "nothing owed right now"}</>}
        actions={<button type="button" onClick={() => task.start({ kind: "add" })} className={headPrimary}><Plus className="size-4" aria-hidden /> Add partner</button>}
      />

      <div className="flex items-center gap-2">
        <SearchField value={q} onChange={setQ} label="Search partners or codes" />
        <ChipMenu
          label="Balance"
          value={view}
          onChange={setView}
          allValue="all"
          options={([["all", "Every partner"], ["owe", "We owe them"], ["settled", "Settled"], ["no-rule", "No payout rule"]] as const).map(([v, l]) => ({ value: v, label: `${l} · ${count(v)}` }))}
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      {filtered && <ShowingLine shown={rows.length} total={all.length} onClear={clearAll} />}

      <FiltersModal open={filtersOpen} onOpenChange={setFiltersOpen} onClear={clearFilters} shown={rows.length} noun={["partner", "partners"]}>
        <OptionPills label="Sort by" value={sort} onChange={setSort} options={[{ value: "owed", label: "Most owed" }, { value: "payers", label: "Most subscribers" }, { value: "name", label: "Name A–Z" }]} />
        <OptionPills label="How we pay them" value={rule} onChange={setRule} options={[{ value: "all", label: "Any" }, { value: "per-signup", label: "Per subscriber" }, { value: "percent", label: "Percent" }, { value: "none", label: "No payout" }]} />
      </FiltersModal>

      {rows.length === 0 ? (
        <EmptyBox onClear={filtered ? clearAll : null}>{filtered ? "No partners match these filters." : "No partners yet. Add one, then link their promo codes."}</EmptyBox>
      ) : (
        <>
          <ul className={cardList} aria-label="Partners">
            {rows.map((r) => <PartnerCard key={r.p.id} row={r} {...actions} />)}
          </ul>
          <div className={tableWrap}>
            <table className="w-full text-sm" aria-label="Partners">
              <thead>
                <tr className="border-b">
                  <th scope="col" className={thCls}>Partner</th>
                  <th scope="col" className={thCls}>Codes</th>
                  <th scope="col" className={thCls}>Payout</th>
                  <th scope="col" className={thRight}>Paying</th>
                  <th scope="col" className={thCls}>Balance</th>
                  <th scope="col" className={thCls}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => <PartnerRow key={r.p.id} row={r} {...actions} />)}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p className="mt-6 text-[13px] text-muted-foreground">Owed is what their codes earned under the payout rule, minus payouts recorded in Money out. Kwacha and dollars are owed separately.</p>

      <PartnerDrawer partnerId={drawer.shown} open={Boolean(search.partner)} onOpenChange={(o) => { if (!o) drawer.close(); }} onEdit={actions.onEdit} onPayout={actions.onPayout} />
      {t?.kind === "payout" ? (
        <PayoutModal key={task.key} partner={t.partner} open={task.open} onOpenChange={task.onOpenChange} />
      ) : t ? (
        <PartnerFormModal key={task.key} partner={t.kind === "edit" ? t.partner : null} open={task.open} onOpenChange={task.onOpenChange} onSaved={(p) => drawer.open(p.id)} />
      ) : null}
    </>
  );
}

/* ── Rows and cards ── */

type RowProps = { row: RowData; canPay: boolean; onOpen: (id: string) => void; onEdit: (p: Partner) => void; onPayout: (p: Partner) => void };

function Balance({ b }: { b: PartnerBalance }) {
  if (owesUs(b)) return <StatusPill status="warning" label={`We owe ${moneyBoth({ ZMW: Math.max(0, b.owed.ZMW), USD: Math.max(0, b.owed.USD) })}`} />;
  if (b.owed.ZMW < 0 || b.owed.USD < 0) return <StatusPill status="info" label="Paid ahead" />;
  return <StatusPill status="success" label="Settled" />;
}

function PartnerMenu({ row, canPay, onOpen, onEdit, onPayout }: RowProps) {
  const { p, b } = row;
  return (
    <RowMenu label={`More for ${p.name}`}>
      <MenuItem icon={Eye} onSelect={() => onOpen(p.id)}>Open details</MenuItem>
      <MenuItem icon={Pencil} onSelect={() => onEdit(p)}>Edit</MenuItem>
      {canPay && owesUs(b) && (
        <>
          <DropdownMenuSeparator />
          <MenuItem icon={Banknote} onSelect={() => onPayout(p)}>Record payout</MenuItem>
        </>
      )}
    </RowMenu>
  );
}

function PartnerRow(props: RowProps) {
  const { p, b } = props.row;
  return (
    <tr onClick={() => props.onOpen(p.id)} className={rowCls}>
      <td>
        <Link to="/admin/partners" search={{ partner: p.id }} onClick={onPlainClick(() => props.onOpen(p.id))} className={nameLink}>{p.name}</Link>
        <span className="block max-w-64 truncate text-xs text-muted-foreground">{[p.contactName, p.phone].filter(Boolean).join(" · ") || "No contact yet"}</span>
      </td>
      <td>
        {p.promoCodes.length
          ? <span className="flex flex-wrap gap-1">{p.promoCodes.map((c) => <span key={c} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold">{c}</span>)}</span>
          : <span className="text-muted-foreground">—</span>}
      </td>
      <td className="whitespace-nowrap text-muted-foreground">{ruleShort(p.rule)}</td>
      <td className="text-right tabular-nums">{b.payers}</td>
      <td>
        <Balance b={b} />
        {(b.owed.ZMW < 0 || b.owed.USD < 0) && <span className="mt-1 block text-xs text-muted-foreground"><SignedMoneyPair value={b.owed} /></span>}
      </td>
      <td onClick={stop}>
        <div className="flex items-center justify-end gap-1">
          {p.phone && <WhatsAppLink phone={p.phone} iconOnly label={`Message ${p.name} on WhatsApp`} onClick={stop} />}
          <PartnerMenu {...props} />
        </div>
      </td>
    </tr>
  );
}

function PartnerCard(props: RowProps) {
  const { p, b } = props.row;
  return (
    <li className={cardCls}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button type="button" onClick={() => props.onOpen(p.id)} className={cn("min-w-0 break-words rounded-sm text-left text-base font-semibold after:absolute after:inset-0 after:rounded-3xl", ring)}>{p.name}</button>
        <Balance b={b} />
      </div>
      <p className="mt-0.5 text-[13px] text-muted-foreground">{ruleShort(p.rule)} · {b.payers} paying{p.promoCodes.length ? ` · ${p.promoCodes.join(", ")}` : ""}</p>
      <div className="relative z-10 mt-4 flex gap-2">
        {p.phone && <WhatsAppLink phone={p.phone} className="flex-1">WhatsApp</WhatsAppLink>}
        <PartnerMenu {...props} />
      </div>
    </li>
  );
}
