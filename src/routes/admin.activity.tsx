import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, History, SearchX } from "lucide-react";
import {
  ActionButton, adminHead, Avatar, FilterBar, focusRing, PageHeader, SearchInput, selectCls, StatusPill, TableCard, TableEmpty,
  Td, textLink, Th, THead, Tr,
} from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  auditAreaLabel, auditAreas, auditToCsv, filterAudit, resetAuditLog, useAuditLog, type AuditArea, type AuditEntry,
} from "@/lib/admin-audit";
import { useTeam } from "@/lib/admin-team";
import { fmtDateTime } from "@/lib/admin-users";

export const Route = createFileRoute("/admin/activity")({
  head: () => adminHead("Activity log", "Every change anyone on the team has made, with who and why."),
  component: ActivityLog,
});

/** Link to the record the entry is about, where that page exists. */
function RecordLink({ e }: { e: AuditEntry }) {
  const cls = cn(textLink, "wrap-anywhere");
  const params = { id: e.entityId };
  switch (e.area) {
    case "users": return <Link to="/admin/users/$id" params={params} className={cls}>{e.entityLabel}</Link>;
    case "listings": return <Link to="/admin/listings/$id" params={params} className={cls}>{e.entityLabel}</Link>;
    case "landlords": return <Link to="/admin/landlords/$id" params={params} className={cls}>{e.entityLabel}</Link>;
    case "universities": return <Link to="/admin/universities/$id" params={params} className={cls}>{e.entityLabel}</Link>;
    case "partners": return <Link to="/admin/partners/$id" params={params} className={cls}>{e.entityLabel}</Link>;
    case "reports": return <Link to="/admin/reports/$id" params={params} className={cls}>{e.entityLabel}</Link>;
    case "team": return <Link to="/admin/team" className={cls}>{e.entityLabel}</Link>;
    default: return <span className="font-medium text-foreground wrap-anywhere">{e.entityLabel}</span>;
  }
}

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
      <span className="block text-foreground">{rel ?? exact}</span>
      {rel && <span className="block text-xs tabular-nums text-muted-foreground">{exact}</span>}
    </time>
  );
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function ActivityLog() {
  const log = useAuditLog();
  const team = useTeam();
  const [area, setArea] = useState<AuditArea | "all">("all");
  const [byId, setById] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const rows = filterAudit(log, { area, byId, from, to, q });
  // Everyone who appears in the log, even if they've since left the team.
  const people = new Map<string, string>(team.members.map((m) => [m.id, m.name]));
  log.forEach((e) => { if (!people.has(e.byId)) people.set(e.byId, e.by); });
  const filtered = area !== "all" || byId !== "all" || from || to || q.trim();
  const dateCls = "h-9 w-40 rounded-lg shadow-xs";

  return (
    <>
      <PageHeader
        title="Activity log"
        sub={`${log.length} changes recorded${filtered ? `, ${rows.length} match` : ""}`}
        action={
          <ActionButton variant="outline" onClick={() => download(`instayhomes-activity-${new Date().toISOString().slice(0, 10)}.csv`, auditToCsv(rows))} disabled={!rows.length}>
            <Download className="size-4" aria-hidden /> Export CSV
          </ActionButton>
        }
      />

      <TableCard
        label="Activity log"
        minWidth={920}
        toolbar={
          <FilterBar className="mb-0">
            <SearchInput value={q} onChange={setQ} placeholder="Search changes, records, reasons" label="Search the log" />
            <select className={selectCls} value={area} onChange={(e) => setArea(e.target.value as AuditArea | "all")} aria-label="Area">
              <option value="all">All areas</option>
              {auditAreas.map((a) => <option key={a} value={a}>{auditAreaLabel[a]}</option>)}
            </select>
            <select className={selectCls} value={byId} onChange={(e) => setById(e.target.value)} aria-label="Team member">
              <option value="all">Anyone</option>
              {[...people].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              From <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={dateCls} />
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              To <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={dateCls} />
            </label>
            {filtered && (
              <ActionButton variant="ghost" size="sm" onClick={() => { setArea("all"); setById("all"); setFrom(""); setTo(""); setQ(""); }}>Clear filters</ActionButton>
            )}
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{rows.length} shown</span>
          </FilterBar>
        }
        footer={
          <>
            Sample data, kept in this browser. Dates are in UTC for filtering.{" "}
            <button type="button" onClick={resetAuditLog} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>Reset log</button>
          </>
        }
      >
        <THead>
          <Th>When</Th><Th>By</Th><Th>Area</Th><Th>Record</Th><Th>What changed</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            filtered ? (
              <TableEmpty colSpan={5} icon={SearchX} title="No changes match these filters">Try other words or dates, or clear the filters.</TableEmpty>
            ) : (
              <TableEmpty colSpan={5} icon={History} title="No changes yet">Changes anyone on the team makes show up here.</TableEmpty>
            )
          )}
          {rows.map((e) => (
            <Tr key={e.id} className="[&>td]:align-top">
              <Td className="w-44"><When iso={e.at} /></Td>
              <Td>
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={e.by} size="sm" />
                  <span className="truncate font-medium text-foreground">{e.by}</span>
                </div>
              </Td>
              <Td><StatusPill status="neutral" label={auditAreaLabel[e.area] ?? e.area} dot={false} /></Td>
              <Td className="max-w-56"><RecordLink e={e} /></Td>
              <Td className="max-w-md">
                <p className="text-pretty wrap-anywhere">{e.summary}</p>
                {e.reason && <p className="mt-0.5 text-pretty text-muted-foreground wrap-anywhere">Reason: {e.reason}</p>}
              </Td>
            </Tr>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}
