import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { adminHead, StatusPill } from "@/components/admin-ui";
import { primaryButton, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import { ChipMenu, OptionPills, ring, WhatsAppLink } from "@/components/admin-users-kit";
import {
  EmptyBox,
  FiltersButton,
  OpsHeader,
  plainClick,
  rowCls,
  SampleNote,
  SearchField,
  stop,
  tableBox,
  thCls,
  ToolbarNote,
  useSearchDrawer,
} from "@/components/admin-reports-kit";
import { ReportDrawer } from "@/components/admin-reports-drawer";
import { ReportRowMenu, reporterMessage, statusTone } from "@/components/admin-reports-parts";
import { ReportTasks, type ReportTask } from "@/components/admin-reports-tasks";
import {
  filterReports,
  kindLabel,
  problemOf,
  reportPhone,
  resetReportsDb,
  statusLabel,
  statusOrder,
  useReportsDb,
  type AdminReport,
  type ReportKind,
  type ReportSort,
  type ReportStatus,
} from "@/lib/admin-reports";
import { memberName, useCurrentAdmin, useTeam } from "@/lib/admin-team";
import { fmtShortDate, useAdminDb, type AdminDb } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

type Assigned = "me" | "nobody";
type Search = { status?: ReportStatus; kind?: ReportKind; assigned?: Assigned; report?: string };

export const Route = createFileRoute("/admin/reports/")({
  head: () =>
    adminHead("Reports", "What students reported about homes, and Money-back Promise claims."),
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    if (statusOrder.includes(s["status"] as ReportStatus)) out.status = s["status"] as ReportStatus;
    if (s["kind"] === "listing" || s["kind"] === "claim") out.kind = s["kind"];
    // `mine=true` is the old "Assigned to me" tick box; old links keep working.
    if (s["assigned"] === "me" || s["assigned"] === "nobody") out.assigned = s["assigned"];
    else if (s["mine"] === true || s["mine"] === "true") out.assigned = "me";
    if (typeof s["report"] === "string" && s["report"]) out.report = s["report"];
    return out;
  },
  component: Reports,
});

const kindOptions: { value: "all" | ReportKind; label: string }[] = [
  { value: "all", label: "Reports and claims" },
  { value: "listing", label: "Listing reports" },
  { value: "claim", label: "Money-back claims" },
];
const assignedOptions: { value: "anyone" | Assigned; label: string }[] = [
  { value: "anyone", label: "Anyone" },
  { value: "me", label: "Me" },
  { value: "nobody", label: "Nobody yet" },
];
const sortOptions: { value: ReportSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

function Reports() {
  const db = useReportsDb();
  const users = useAdminDb();
  const team = useTeam();
  const me = useCurrentAdmin();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<ReportSort>("newest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [task, setTask] = useState<ReportTask | null>(null);

  const drawer = useSearchDrawer(
    search.report,
    (id) => void navigate({ search: (prev) => ({ ...prev, report: id }) }),
    () => void navigate({ search: ({ report: _r, ...rest }) => rest, replace: true }),
  );
  const set = (patch: { [K in keyof Search]?: Search[K] | undefined }) =>
    void navigate({
      search: (prev) =>
        Object.fromEntries(
          Object.entries({ ...prev, ...patch }).filter(([, v]) => v !== undefined),
        ) as Search,
      replace: true,
    });

  const status = search.status ?? "all";
  const kind = search.kind ?? "all";
  const assigned = search.assigned ?? "anyone";
  const nameOf = (id: string) => users.users.find((u) => u.id === id)?.name ?? "";
  const base = { kind, assigned, meId: me.id, q, sort, nameOf } as const;
  const rows = filterReports(db.reports, { ...base, status });
  const count = (s: ReportStatus | "all") =>
    filterReports(db.reports, { ...base, q: "", status: s }).length;
  const open = db.reports.filter((r) => r.status === "open").length;
  const looking = db.reports.filter((r) => r.status === "investigating").length;
  const claims = db.reports.filter((r) => r.kind === "claim" && r.status === "open").length;

  const filterCount = [kind !== "all", assigned !== "anyone", sort !== "newest"].filter(
    Boolean,
  ).length;
  const filtered = Boolean(q.trim()) || filterCount > 0 || status !== "all";
  const clearFilters = () => {
    setQ("");
    setSort("newest");
    set({ status: undefined, kind: undefined, assigned: undefined });
  };

  const rowProps = {
    users,
    team,
    meId: me.id,
    meName: me.name,
    onOpen: drawer.open,
    onTask: setTask,
    search,
  };

  return (
    <>
      <OpsHeader
        title="Reports"
        sub={
          <>
            <span className="tabular-nums">{open}</span> open ·{" "}
            <span className="tabular-nums">{looking}</span> being looked at
            {claims > 0 && (
              <>
                {" "}
                ·{" "}
                <span className="font-semibold text-foreground">
                  <span className="tabular-nums">{claims}</span> Money-back{" "}
                  {claims === 1 ? "claim" : "claims"} waiting
                </span>
              </>
            )}
          </>
        }
      />

      {/* One row: search, status, and everything else behind Filters */}
      <div className="flex items-center gap-2">
        <SearchField
          value={q}
          onChange={setQ}
          label="Search reports"
          placeholder="Search reports"
        />
        <ChipMenu
          label="Status"
          value={status}
          onChange={(s) => set({ status: s === "all" ? undefined : s })}
          allValue="all"
          options={[
            { value: "all" as const, label: `Any status · ${count("all")}` },
            ...statusOrder.map((s) => ({ value: s, label: `${statusLabel[s]} · ${count(s)}` })),
          ]}
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      <ToolbarNote
        shown={rows.length}
        total={db.reports.length}
        filtered={filtered}
        hint="Open and investigating reports come first."
        onClear={clearFilters}
      />

      <ResponsiveModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        size="sm"
        title="Filters"
        description="Narrow the list down. Changes apply straight away."
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setSort("newest");
                set({ kind: undefined, assigned: undefined });
              }}
              className={secondaryButton}
            >
              Clear
            </button>
            <button type="button" onClick={() => setFiltersOpen(false)} className={primaryButton}>
              Show {rows.length} {rows.length === 1 ? "report" : "reports"}
            </button>
          </>
        }
      >
        <div className="grid gap-6 md:grid-cols-2 md:gap-x-10">
          <OptionPills
            label="Kind"
            value={kind}
            onChange={(k) => set({ kind: k === "all" ? undefined : k })}
            options={kindOptions}
          />
          <OptionPills
            label="Assigned to"
            value={assigned}
            onChange={(a) => set({ assigned: a === "anyone" ? undefined : a })}
            options={assignedOptions}
          />
          <OptionPills label="Sort by" value={sort} onChange={setSort} options={sortOptions} />
        </div>
      </ResponsiveModal>

      {rows.length === 0 ? (
        <EmptyBox onClear={filtered ? clearFilters : null}>
          {filtered
            ? "No reports match these filters."
            : "No reports yet. When students report a home, it shows up here."}
        </EmptyBox>
      ) : (
        <>
          <ul className="mt-4 space-y-3 md:hidden" aria-label="Reports">
            {rows.map((r) => (
              <ReportCard key={r.id} report={r} {...rowProps} />
            ))}
          </ul>
          <div className={tableBox}>
            <table className="w-full text-sm" aria-label="Reports">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th scope="col" className={thCls}>
                    Home
                  </th>
                  <th scope="col" className={thCls}>
                    Problem
                  </th>
                  <th scope="col" className={thCls}>
                    From
                  </th>
                  <th scope="col" className={thCls}>
                    Status
                  </th>
                  <th scope="col" className={thCls}>
                    Who's on it
                  </th>
                  <th scope="col" className={thCls}>
                    Reported
                  </th>
                  <th scope="col" className={thCls}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <ReportRow key={r.id} report={r} {...rowProps} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <SampleNote onReset={resetReportsDb}>
        Sample data. Reports students send from the site aren't connected yet.
      </SampleNote>

      <ReportDrawer
        reportId={drawer.shown}
        open={drawer.isOpen}
        onOpenChange={(o) => {
          if (!o) drawer.close();
        }}
        onTask={setTask}
      />
      <ReportTasks task={task} onClose={() => setTask(null)} />
    </>
  );
}

/* ── Rows and cards ── */

type RowProps = {
  report: AdminReport;
  users: AdminDb;
  team: ReturnType<typeof useTeam>;
  meId: string;
  meName: string;
  search: Search;
  onOpen: (id: string) => void;
  onTask: (t: ReportTask) => void;
};

function reporterOf(r: AdminReport, users: AdminDb) {
  const found = users.users.find((u) => u.id === r.userId);
  // Users that are not in the Users store yet still have a name and phone from their profile.
  const user = found ?? (r.userName ? { name: r.userName } : undefined);
  return { user, phone: reportPhone(r, found?.phone ?? r.userPhone) };
}

function ReportRow({ report: r, users, team, meId, meName, search, onOpen, onTask }: RowProps) {
  const { user, phone } = reporterOf(r, users);
  return (
    <tr onClick={() => onOpen(r.id)} className={rowCls}>
      <td className="py-3.5 pl-5 pr-3">
        <Link
          to="/admin/reports"
          search={{ ...search, report: r.id }}
          onClick={(e) => {
            stop(e);
            if (plainClick(e)) {
              e.preventDefault();
              onOpen(r.id);
            }
          }}
          className={cn(
            "block max-w-64 truncate rounded-sm font-semibold underline-offset-4 hover:underline",
            ring,
          )}
        >
          {r.homeName}
        </Link>
        <span className="block max-w-64 truncate text-xs text-muted-foreground" title={r.details}>
          {r.details}
        </span>
      </td>
      <td className="px-3 py-3.5">
        <span className="block whitespace-nowrap">{problemOf(r)}</span>
        <span className="block whitespace-nowrap text-xs text-muted-foreground">
          {kindLabel[r.kind]}
          {r.reference && <span className="font-mono"> · {r.reference}</span>}
        </span>
      </td>
      <td className="max-w-40 truncate px-3 py-3.5">
        {user?.name ?? <span className="text-muted-foreground">Unknown</span>}
      </td>
      <td className="px-3 py-3.5">
        <StatusPill status={statusTone[r.status]} label={statusLabel[r.status]} />
      </td>
      <td className="max-w-36 truncate px-3 py-3.5">
        {r.assignedTo ? (
          memberName(team, r.assignedTo)
        ) : (
          <span className="text-muted-foreground">Nobody yet</span>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-3.5 tabular-nums text-muted-foreground">
        {fmtShortDate(r.createdAt)}
      </td>
      <td className="py-3.5 pl-3 pr-4">
        <div className="flex items-center justify-end gap-1">
          {phone && user && (
            <WhatsAppLink
              phone={phone}
              text={reporterMessage(r, user.name, meName)}
              iconOnly
              label={`Message ${user.name} on WhatsApp`}
              onClick={stop}
            />
          )}
          <ReportRowMenu report={r} meId={meId} meName={meName} onOpen={onOpen} onTask={onTask} />
        </div>
      </td>
    </tr>
  );
}

function ReportCard({ report: r, users, team, meId, meName, onOpen, onTask }: RowProps) {
  const { user, phone } = reporterOf(r, users);
  return (
    <li className="relative rounded-3xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {/* The home name opens the drawer; it stretches over the whole card. */}
        <button
          type="button"
          onClick={() => onOpen(r.id)}
          className={cn(
            "min-w-0 break-words rounded-sm text-left text-base font-semibold after:absolute after:inset-0 after:rounded-3xl",
            ring,
          )}
        >
          {r.homeName}
        </button>
        <StatusPill
          status={statusTone[r.status]}
          label={statusLabel[r.status]}
          className="shrink-0"
        />
      </div>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {problemOf(r)} · {kindLabel[r.kind]}
        {r.reference ? ` · ${r.reference}` : ""}
      </p>
      {r.details && <p className="mt-2 line-clamp-2 text-pretty text-sm">{r.details}</p>}
      <p className="mt-2 text-[13px] text-muted-foreground">
        {user?.name ?? "Unknown"} · {fmtShortDate(r.createdAt)} ·{" "}
        {r.assignedTo ? memberName(team, r.assignedTo) : "nobody on it yet"}
      </p>
      <div className="relative z-10 mt-4 flex gap-2">
        {phone && user ? (
          <WhatsAppLink
            phone={phone}
            text={reporterMessage(r, user.name, meName)}
            className="flex-1"
          >
            WhatsApp
          </WhatsAppLink>
        ) : (
          <span className="flex-1" />
        )}
        <ReportRowMenu
          report={r}
          meId={meId}
          meName={meName}
          onOpen={onOpen}
          onTask={onTask}
          className="bg-muted hover:bg-foreground/10"
        />
      </div>
    </li>
  );
}
