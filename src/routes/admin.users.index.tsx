import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SearchX } from "lucide-react";
import {
  adminHead, Avatar, FilterBar, MoneyPair, PageHeader, PillTabs, SearchInput, selectCls, StatusPill, TableCard, TableEmpty,
  Td, Th, THead, Tr, focusRing,
} from "@/components/admin-ui";
import { cn } from "@/lib/utils";
import {
  fmtDate, resetAdminDb, sourceLabel, statusLabel, useAdminDb, userStatus, userTotals,
  type Source,
} from "@/lib/admin-users";
import { universityById } from "@/lib/universities";

const statusIds = ["all", "payment-failed", "signed-up", "active", "expiring", "expired"] as const;
type TabId = (typeof statusIds)[number];

export const Route = createFileRoute("/admin/users/")({
  validateSearch: (s: Record<string, unknown>): { status?: TabId } =>
    statusIds.includes(s["status"] as TabId) && s["status"] !== "all" ? { status: s["status"] as TabId } : {},
  head: () => adminHead("Users", "Everyone who has signed up, and where each person stands."),
  component: Users,
});

const tabs: { id: TabId; label: string; hint?: string }[] = [
  { id: "all", label: "Everyone" },
  { id: "payment-failed", label: "Payment failed", hint: "Wanted to pay. Follow these up first." },
  { id: "signed-up", label: "Never paid" },
  { id: "active", label: "Active" },
  { id: "expiring", label: "Expiring soon", hint: "7 days or less left." },
  { id: "expired", label: "Expired" },
];

function Users() {
  const db = useAdminDb();
  const tab: TabId = Route.useSearch().status ?? "all";
  const navigate = useNavigate({ from: Route.fullPath });
  const setTab = (id: TabId) => void navigate({ search: id === "all" ? {} : { status: id }, replace: true });
  const [source, setSource] = useState<"all" | Source>("all");
  const [q, setQ] = useState("");

  const all = db.users
    .map((u) => ({ u, status: userStatus(db, u.id), totals: userTotals(db, u.id) }))
    .sort((a, b) => b.u.signedUpAt.localeCompare(a.u.signedUpAt));
  const count = (id: (typeof tabs)[number]["id"]) => (id === "all" ? all.length : all.filter((r) => r.status.kind === id).length);
  const needle = q.trim().toLowerCase();
  const rows = all.filter(
    (r) =>
      (tab === "all" || r.status.kind === tab) &&
      (source === "all" || r.u.source === source) &&
      (!needle || [r.u.name, r.u.email, r.u.phone.replace(/\s/g, "")].some((f) => f.toLowerCase().includes(needle.replace(/\s/g, "")))),
  );
  const hint = tabs.find((t) => t.id === tab)?.hint;
  const filtered = Boolean(needle) || source !== "all";

  return (
    <>
      <PageHeader title="Users" sub={`${all.length} people have signed up`} />

      <PillTabs label="Status" items={tabs.map((t) => ({ id: t.id, label: t.label, count: count(t.id) }))} value={tab} onChange={setTab} className="mb-3" />
      {hint && <p className="mb-3 text-sm text-muted-foreground">{hint}</p>}

      <TableCard
        label="Users"
        minWidth={820}
        toolbar={
          <FilterBar className="mb-0">
            <SearchInput value={q} onChange={setQ} placeholder="Name, email or phone" label="Search users" />
            <select className={selectCls} value={source} onChange={(e) => setSource(e.target.value as typeof source)} aria-label="Came from">
              <option value="all">Any source</option>
              {Object.entries(sourceLabel).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{rows.length} shown</span>
          </FilterBar>
        }
        footer={
          <>
            Sample data. Changes you make are kept in this browser only.{" "}
            <button type="button" onClick={resetAdminDb} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>Reset sample data</button>
          </>
        }
      >
        <THead>
          <Th>Name</Th><Th>University</Th><Th>Status</Th><Th>Came from</Th><Th>Signed up</Th><Th align="right">Paid</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={6} icon={SearchX} title="Nobody matches these filters">
              {filtered ? "Try another name, or set the source back to Any source." : "Nobody is in this group right now."}
            </TableEmpty>
          )}
          {rows.map(({ u, status, totals }) => (
            <Tr key={u.id}>
              <Td>
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={u.name} size="sm" />
                  <div className="min-w-0">
                    <Link to="/admin/users/$id" params={{ id: u.id }} className={cn("block truncate rounded-sm font-medium text-foreground hover:underline underline-offset-4", focusRing)}>{u.name}</Link>
                    <span className="block max-w-56 truncate text-xs text-muted-foreground" title={u.email}>{u.email}</span>
                  </div>
                </div>
              </Td>
              <Td>{universityById(u.universityId)?.short ?? <span className="text-muted-foreground">—</span>}</Td>
              <Td>
                <StatusPill status={status.kind} label={statusLabel[status.kind]} />
                {status.current && <span className="mt-1 block text-xs text-muted-foreground">{status.daysLeft} day{status.daysLeft === 1 ? "" : "s"} left</span>}
                {status.kind === "payment-failed" && status.lastFailed?.failureReason && (
                  <span className="mt-1 block max-w-48 truncate text-xs text-muted-foreground" title={status.lastFailed.failureReason}>{status.lastFailed.failureReason}</span>
                )}
              </Td>
              <Td>
                {sourceLabel[u.source]}
                {u.promoCode && <span className="block font-mono text-xs text-muted-foreground">{u.promoCode}</span>}
              </Td>
              <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDate(u.signedUpAt)}</Td>
              <Td align="right"><MoneyPair zmw={totals.ZMW} usd={totals.USD} className="justify-end" /></Td>
            </Tr>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}
