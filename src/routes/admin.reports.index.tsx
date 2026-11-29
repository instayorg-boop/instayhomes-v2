import { createFileRoute, Link } from "@tanstack/react-router";
import { Flag } from "lucide-react";
import {
  adminHead, Avatar, CellStack, FilterBar, focusRing, PageHeader, PillTabs, selectCls, StatusPill, TableCard, TableEmpty, Td, Th,
  THead, Tr, type Tone,
} from "@/components/admin-ui";
import { cn } from "@/lib/utils";
import {
  kindLabel, problemOf, resetReportsDb, statusLabel, useReportsDb, type ReportKind, type ReportStatus,
} from "@/lib/admin-reports";
import { memberName, useCurrentAdmin, useTeam } from "@/lib/admin-team";
import { fmtDate, useAdminDb } from "@/lib/admin-users";

type Tab = "all" | ReportStatus;
type Search = { status?: Tab | undefined; kind?: ReportKind | undefined; mine?: boolean | undefined };
const tabIds: Tab[] = ["open", "investigating", "resolved", "dismissed", "all"];

export const Route = createFileRoute("/admin/reports/")({
  head: () => adminHead("Reports", "What students reported about homes, and Money-back Promise claims."),
  validateSearch: (s: Record<string, unknown>): Search => ({
    status: tabIds.includes(s["status"] as Tab) ? (s["status"] as Tab) : undefined,
    kind: s["kind"] === "listing" || s["kind"] === "claim" ? s["kind"] : undefined,
    mine: s["mine"] === true || s["mine"] === "true" ? true : undefined,
  }),
  component: Reports,
});

const tone: Record<ReportStatus, Tone> = { open: "danger", investigating: "warning", resolved: "success", dismissed: "neutral" };

function Reports() {
  const db = useReportsDb();
  const users = useAdminDb();
  const team = useTeam();
  const me = useCurrentAdmin();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab: Tab = search.status ?? "open";
  const set = (patch: Partial<Search>) => navigate({ search: (s) => ({ ...s, ...patch }), replace: true });

  const scoped = db.reports
    .filter((r) => (!search.kind || r.kind === search.kind) && (!search.mine || r.assignedTo === me.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const count = (t: Tab) => (t === "all" ? scoped.length : scoped.filter((r) => r.status === t).length);
  const rows = scoped.filter((r) => tab === "all" || r.status === tab);
  const userName = (id: string) => users.users.find((u) => u.id === id)?.name ?? id;
  const filtered = Boolean(search.kind || search.mine);

  return (
    <>
      <PageHeader title="Reports" sub={`${db.reports.filter((r) => r.status === "open").length} open, ${db.reports.filter((r) => r.status === "investigating").length} being looked at`} />

      <PillTabs
        label="Status"
        items={tabIds.map((t) => ({ id: t, label: t === "all" ? "All" : statusLabel[t], count: count(t) }))}
        value={tab}
        onChange={(t) => set({ status: t })}
        className="mb-3"
      />

      <TableCard
        label="Reports"
        minWidth={900}
        toolbar={
          <FilterBar className="mb-0">
            <select className={selectCls} value={search.kind ?? "all"} onChange={(e) => set({ kind: e.target.value === "all" ? undefined : (e.target.value as ReportKind) })} aria-label="Kind">
              <option value="all">Reports and claims</option>
              <option value="listing">{kindLabel.listing}s</option>
              <option value="claim">{kindLabel.claim}s</option>
            </select>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm text-foreground shadow-xs transition-colors hover:border-foreground/25">
              <input type="checkbox" checked={!!search.mine} onChange={(e) => set({ mine: e.target.checked || undefined })} className="size-4 accent-foreground" />
              Assigned to me
            </label>
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{rows.length} shown</span>
          </FilterBar>
        }
        footer={
          <>
            Sample data. Reports students send from the site aren't connected yet.{" "}
            <button type="button" onClick={resetReportsDb} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>Reset sample data</button>
          </>
        }
      >
        <THead>
          <Th>Home</Th><Th>Kind</Th><Th>Problem</Th><Th>From</Th><Th>Status</Th><Th>Assigned</Th><Th>Reported</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={7} icon={Flag} title="Nothing here">
              {filtered ? "Try another kind, or untick Assigned to me." : "No reports have this status right now."}
            </TableEmpty>
          )}
          {rows.map((r) => (
            <Tr key={r.id} className="[&>td]:align-top">
              <Td>
                <CellStack
                  className="max-w-64"
                  primary={
                    <Link to="/admin/reports/$id" params={{ id: r.id }} className={cn("rounded-sm hover:underline underline-offset-4", focusRing)}>{r.homeName}</Link>
                  }
                  secondary={<span title={r.details}>{r.details}</span>}
                />
              </Td>
              <Td>
                {kindLabel[r.kind]}
                {r.reference && <span className="block font-mono text-xs text-muted-foreground">{r.reference}</span>}
              </Td>
              <Td>{problemOf(r)}</Td>
              <Td>{userName(r.userId)}</Td>
              <Td><StatusPill status={tone[r.status]} label={statusLabel[r.status]} /></Td>
              <Td>
                {r.assignedTo ? (
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar name={memberName(team, r.assignedTo)} size="sm" />
                    <span className="truncate">{memberName(team, r.assignedTo)}</span>
                  </span>
                ) : <span className="text-muted-foreground">Nobody</span>}
              </Td>
              <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDate(r.createdAt)}</Td>
            </Tr>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}
