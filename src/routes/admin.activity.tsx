import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { adminHead, StatusPill } from "@/components/admin-ui";
import { primaryButton, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import { ChipMenu, Label, OptionPills, ring } from "@/components/admin-users-kit";
import {
  DatePicker,
  downloadText,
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
import { EntryDrawer, hasRecordLink, RecordLink } from "@/components/admin-activity-drawer";
import {
  auditAreaLabel,
  auditAreas,
  auditPeople,
  auditPeriodDates,
  auditPeriodLabel,
  auditToCsv,
  filterAudit,
  resetAuditLog,
  useAuditLog,
  type AuditArea,
  type AuditEntry,
  type AuditPeriod,
} from "@/lib/admin-audit";
import { useTeam } from "@/lib/admin-team";
import { dbConfigured } from "@/lib/db/client";
import { fmtDateTime, todayIso } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

type Search = { entry?: string };

export const Route = createFileRoute("/admin/activity")({
  validateSearch: (s: Record<string, unknown>): Search =>
    typeof s["entry"] === "string" && s["entry"] ? { entry: s["entry"] } : {},
  head: () =>
    adminHead("Activity log", "Every change anyone on the team has made, with who and why."),
  component: ActivityLog,
});

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** "5 min ago", "3 h ago", "Yesterday", "4 days ago". Null once it's more than 30 days old. */
function relativeTime(iso: string, now = Date.now()) {
  const diff = now - Date.parse(iso);
  if (!Number.isFinite(diff) || diff < 0) return null;
  if (diff < MIN) return "Just now";
  if (diff < HOUR) return `${Math.floor(diff / MIN)} min ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} h ago`;
  const days = Math.floor(diff / DAY);
  if (days === 1) return "Yesterday";
  if (days <= 30) return `${days} days ago`;
  return null;
}

/** A relative time with the exact date and time under it. */
function When({ iso }: { iso: string }) {
  const exact = fmtDateTime(iso);
  const rel = relativeTime(iso);
  return (
    <time dateTime={iso} title={exact} className="block whitespace-nowrap">
      <span className="block">{rel ?? exact}</span>
      {rel && <span className="block text-xs tabular-nums text-muted-foreground">{exact}</span>}
    </time>
  );
}

const periods: AuditPeriod[] = ["any", "today", "7", "30", "custom"];

function ActivityLog() {
  const log = useAuditLog();
  const team = useTeam();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState("");
  const [area, setArea] = useState<AuditArea | "all">("all");
  const [byId, setById] = useState("all");
  const [period, setPeriod] = useState<AuditPeriod>("any");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const drawer = useSearchDrawer(
    search.entry,
    (id) => void navigate({ search: { entry: id } }),
    () => void navigate({ search: {}, replace: true }),
  );
  // From inside the drawer: swap to another change without stacking history.
  const pick = (id: string) => void navigate({ search: { entry: id }, replace: true });

  const today = todayIso();
  const { from, to } = auditPeriodDates(period, today, custom);
  const rows = filterAudit(log, { area, byId, from, to, q });
  const people = auditPeople(log, team.members);
  const inArea = (a: AuditArea | "all") => filterAudit(log, { area: a, byId, from, to }).length;

  const filterCount = [byId !== "all", period !== "any"].filter(Boolean).length;
  const filtered = Boolean(q.trim()) || filterCount > 0 || area !== "all";
  const clearFilters = () => {
    setQ("");
    setArea("all");
    setById("all");
    setPeriod("any");
    setCustom({ from: "", to: "" });
  };
  const areaOptions = [
    { value: "all" as const, label: `All areas · ${inArea("all")}` },
    ...auditAreas.map((a) => ({ value: a, label: `${auditAreaLabel[a]} · ${inArea(a)}` })),
  ];

  return (
    <>
      <OpsHeader
        title="Activity log"
        sub={
          <>
            Every change anyone on the team makes, with who and why ·{" "}
            <span className="tabular-nums">{log.length}</span> recorded
          </>
        }
      >
        <button
          type="button"
          onClick={() => downloadText(`instayhomes-activity-${today}.csv`, auditToCsv(rows))}
          disabled={!rows.length}
          className={cn(secondaryButton, "h-11 px-5 text-sm")}
        >
          <Download className="size-4" aria-hidden /> Export CSV
        </button>
      </OpsHeader>

      <div className="flex items-center gap-2">
        <SearchField
          value={q}
          onChange={setQ}
          label="Search the log"
          placeholder="Search changes"
        />
        <ChipMenu
          label="Area"
          value={area}
          onChange={setArea}
          options={areaOptions}
          allValue="all"
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      <ToolbarNote
        shown={rows.length}
        total={log.length}
        filtered={filtered}
        hint="Newest first. Open a change to see the whole story of that record."
        onClear={clearFilters}
      />

      <ResponsiveModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        size="sm"
        title="Filters"
        description="Narrow the log down. Dates are in UTC."
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setById("all");
                setPeriod("any");
                setCustom({ from: "", to: "" });
              }}
              className={secondaryButton}
            >
              Clear
            </button>
            <button type="button" onClick={() => setFiltersOpen(false)} className={primaryButton}>
              Show {rows.length} {rows.length === 1 ? "change" : "changes"}
            </button>
          </>
        }
      >
        <div className="grid gap-6 md:grid-cols-2 md:gap-x-10">
          <OptionPills
            label="Done by"
            value={byId}
            onChange={setById}
            options={[
              { value: "all", label: "Anyone" },
              ...people.map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
          <div className="space-y-4">
            <OptionPills
              label="When"
              value={period}
              onChange={setPeriod}
              options={periods.map((p) => ({ value: p, label: auditPeriodLabel[p] }))}
            />
            {period === "custom" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="act-from">From</Label>
                  <DatePicker
                    id="act-from"
                    value={custom.from}
                    onChange={(v) => setCustom((c) => ({ ...c, from: v }))}
                    max={custom.to || today}
                    placeholder="Any"
                    clearable
                  />
                </div>
                <div>
                  <Label htmlFor="act-to">To</Label>
                  <DatePicker
                    id="act-to"
                    value={custom.to}
                    onChange={(v) => setCustom((c) => ({ ...c, to: v }))}
                    max={today}
                    {...(custom.from ? { min: custom.from } : {})}
                    placeholder="Any"
                    clearable
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </ResponsiveModal>

      {rows.length === 0 ? (
        <EmptyBox onClear={filtered ? clearFilters : null}>
          {filtered
            ? "No changes match these filters."
            : "No changes yet. What anyone on the team changes shows up here."}
        </EmptyBox>
      ) : (
        <>
          <ul className="mt-4 space-y-3 md:hidden" aria-label="Activity log">
            {rows.map((e) => (
              <EntryCard key={e.id} e={e} onOpen={drawer.open} />
            ))}
          </ul>
          <div className={tableBox}>
            <table className="w-full text-sm" aria-label="Activity log">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th scope="col" className={thCls}>
                    What changed
                  </th>
                  <th scope="col" className={thCls}>
                    Record
                  </th>
                  <th scope="col" className={thCls}>
                    Area
                  </th>
                  <th scope="col" className={thCls}>
                    By
                  </th>
                  <th scope="col" className={thCls}>
                    When
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr
                    key={e.id}
                    onClick={() => drawer.open(e.id)}
                    className={cn(rowCls, "[&>td]:align-top")}
                  >
                    <td className="max-w-md py-3.5 pl-5 pr-3">
                      <Link
                        to="/admin/activity"
                        search={{ entry: e.id }}
                        onClick={(ev) => {
                          stop(ev);
                          if (plainClick(ev)) {
                            ev.preventDefault();
                            drawer.open(e.id);
                          }
                        }}
                        className={cn(
                          "block rounded-sm font-semibold text-pretty underline-offset-4 wrap-anywhere hover:underline",
                          ring,
                        )}
                      >
                        {e.summary}
                      </Link>
                      {e.reason && (
                        <span
                          className="mt-0.5 line-clamp-1 text-muted-foreground"
                          title={e.reason}
                        >
                          “{e.reason}”
                        </span>
                      )}
                    </td>
                    <td className="max-w-56 px-3 py-3.5">
                      {hasRecordLink(e) ? (
                        <RecordLink
                          e={e}
                          onClick={stop}
                          className={cn(
                            "rounded-sm underline-offset-4 wrap-anywhere hover:underline",
                            ring,
                          )}
                        />
                      ) : (
                        <span className="wrap-anywhere">{e.entityLabel}</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusPill status="neutral" label={auditAreaLabel[e.area] ?? e.area} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">{e.by}</td>
                    <td className="py-3.5 pl-3 pr-5 text-muted-foreground [&_span:first-child]:text-foreground">
                      <When iso={e.at} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {dbConfigured ? (
        <p className="mt-8 text-[13px] text-muted-foreground">Dates are in UTC for filtering.</p>
      ) : (
        <SampleNote onReset={resetAuditLog} resetLabel="Reset log">
          Sample data, kept in this browser. Dates are in UTC for filtering.
        </SampleNote>
      )}

      <EntryDrawer
        entryId={drawer.shown}
        open={drawer.isOpen}
        onOpenChange={(o) => {
          if (!o) drawer.close();
        }}
        onPick={pick}
      />
    </>
  );
}

function EntryCard({ e, onOpen }: { e: AuditEntry; onOpen: (id: string) => void }) {
  const rel = relativeTime(e.at) ?? fmtDateTime(e.at);
  return (
    <li className="relative rounded-3xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <StatusPill status="neutral" label={auditAreaLabel[e.area] ?? e.area} />
        <time dateTime={e.at} className="text-[13px] text-muted-foreground">
          {rel}
        </time>
      </div>
      <button
        type="button"
        onClick={() => onOpen(e.id)}
        className={cn(
          "mt-2 block rounded-sm text-left font-semibold text-pretty wrap-anywhere after:absolute after:inset-0 after:rounded-3xl",
          ring,
        )}
      >
        {e.summary}
      </button>
      {e.reason && (
        <p className="mt-1 line-clamp-2 text-pretty text-sm text-muted-foreground">“{e.reason}”</p>
      )}
      <p className="mt-2 text-[13px] text-muted-foreground">
        {e.entityLabel} · {e.by}
      </p>
    </li>
  );
}
