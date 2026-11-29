import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Flag, History, Info, Search, StickyNote, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, Avatar, BackLink, DefinitionList, DetailLayout, EmptyState, Feed, FeedItem, Field, fieldSelectCls,
  focusRing, Notice, PageHeader, Panel, Row, StatusPill, textLink, Toolbar, type Tone,
} from "@/components/admin-ui";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  addReportNote, assignReport, canMove, kindLabel, moveError, moveReport, notesFor, outcomeLabel, outcomesFor, problemOf,
  reasonLabel, claimProblemLabel, requestedLabel, reportById, statusLabel, useReportsDb,
  type AdminReport, type ReportOutcome, type ReportStatus,
} from "@/lib/admin-reports";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { can as canMember, memberName, useCan, useCurrentAdmin, useTeam } from "@/lib/admin-team";
import { fmtDateTime, useAdminDb } from "@/lib/admin-users";

export const Route = createFileRoute("/admin/reports/$id")({
  head: () => adminHead("Report", "One report or Money-back claim: details, notes and what was done."),
  component: ReportPage,
});

const tone: Record<ReportStatus, Tone> = { open: "danger", investigating: "warning", resolved: "success", dismissed: "neutral" };
const statusIcon = { open: Flag, investigating: Search, resolved: CheckCircle2, dismissed: XCircle } as const;

function ReportPage() {
  const { id } = Route.useParams();
  const db = useReportsDb();
  const users = useAdminDb();
  const team = useTeam();
  const me = useCurrentAdmin();
  const can = useCan();
  const audit = useAuditLog();
  const [open, setOpen] = useState<null | ReportStatus>(null);
  const r = reportById(db, id);
  if (!r) {
    return (
      <div className="rounded-xl border bg-card shadow-xs">
        <EmptyState icon={Flag} title="We couldn't find this report" action={<Link to="/admin/reports" className={textLink}>Back to reports</Link>}>
          It may have been removed, or the link is wrong.
        </EmptyState>
      </div>
    );
  }

  const user = users.users.find((u) => u.id === r.userId);
  const notes = notesFor(db, r.id);
  const log = entriesFor(audit, "reports", r.id);
  const handlers = team.members.filter((m) => canMember(m, "reports"));
  const start = () => {
    const res = moveReport(r.id, "investigating");
    if (res.ok) toast.success("Marked as investigating"); else toast.error(res.error);
  };
  const assign = (value: string) => {
    const memberId = value || null;
    const res = assignReport(r.id, memberId, memberId ? memberName(team, memberId) : null);
    if (res.ok) toast.success(memberId ? `Assigned to ${memberName(team, memberId)}` : "Unassigned"); else toast.error(res.error);
  };
  const canResolve = canMove(r.status, "resolved");
  const closed = r.status === "resolved" || r.status === "dismissed";

  const summary =
    r.status === "resolved" && r.outcome ? `${outcomeLabel[r.outcome]} · ${r.closedBy} · ${r.closedAt ? fmtDateTime(r.closedAt) : ""}`
      : r.status === "dismissed" ? `Dismissed by ${r.closedBy}${r.closedAt ? ` · ${fmtDateTime(r.closedAt)}` : ""}`
      : r.assignedTo ? `${memberName(team, r.assignedTo)} is on it.` : "Nobody has picked this up yet.";

  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/reports">All reports</BackLink>}
        title={`${problemOf(r)}: ${r.homeName}`}
        meta={<StatusPill status={tone[r.status]} label={statusLabel[r.status]} />}
        sub={`${kindLabel[r.kind]}${r.reference ? ` ${r.reference}` : ""} · reported ${fmtDateTime(r.createdAt)}`}
        action={
          <Toolbar>
            {r.status === "open" && <ActionButton variant="outline" onClick={start}>Start investigating</ActionButton>}
            {r.status === "investigating" && <ActionButton variant="outline" onClick={() => moveReport(r.id, "open")}>Back to open</ActionButton>}
            {canMove(r.status, "dismissed") && <ActionButton variant="outline" onClick={() => setOpen("dismissed")}>Dismiss</ActionButton>}
            {closed && <ActionButton variant={canResolve ? "outline" : "default"} onClick={() => setOpen("open")}>Reopen</ActionButton>}
            {canResolve && <ActionButton onClick={() => setOpen("resolved")}>Resolve</ActionButton>}
          </Toolbar>
        }
      />

      <div className="space-y-3">
        <Notice tone={r.status === "open" ? "neutral" : tone[r.status]} icon={statusIcon[r.status]}>
          <p>{summary}</p>
          {r.closingNote && <p className="mt-1 text-muted-foreground">Note: {r.closingNote}</p>}
        </Notice>

        {r.kind === "claim" && r.outcome === "refund-given" && (
          <Notice tone="warning" icon={AlertTriangle}>
            This records the decision only. Do the refund itself on {user ? <Link to="/admin/users/$id" params={{ id: r.userId }} className={cn(textLink, "underline")}>{user.name}'s page</Link> : "the user's page"} (Payments, then Refund), so the money and their access are updated.
          </Notice>
        )}
        {r.kind === "claim" && r.outcome === "credit-given" && (
          <Notice tone="info" icon={Info}>
            This records the decision only. Add the days on {user ? <Link to="/admin/users/$id" params={{ id: r.userId }} className={cn(textLink, "underline")}>{user.name}'s page</Link> : "the user's page"} with Extend.
          </Notice>
        )}
      </div>

      <DetailLayout
        className="mt-6"
        aside={
          <>
            <Panel title="Details">
              <DefinitionList>
                <Row label="Home">
                  {r.homeId ? <Link to="/admin/listings/$id" params={{ id: r.homeId }} className={textLink}>{r.homeName}</Link> : r.homeName}
                </Row>
                <Row label="Kind">{kindLabel[r.kind]}</Row>
                {r.kind === "listing" && <Row label="Reason">{r.reason ? reasonLabel[r.reason] : "—"}</Row>}
                {r.kind === "claim" && (
                  <>
                    <Row label="Reference"><span className="font-mono">{r.reference}</span></Row>
                    <Row label="Problem">{r.problem ? claimProblemLabel[r.problem] : "—"}</Row>
                    <Row label="They asked for">{r.requestedOutcome ? requestedLabel[r.requestedOutcome] : "—"}</Row>
                    <Row label="Phone">{r.phone ?? "—"}</Row>
                  </>
                )}
                <Row label="Reported">{fmtDateTime(r.createdAt)}</Row>
              </DefinitionList>
            </Panel>

            <Panel
              title="Assigned to"
              action={r.assignedTo !== me.id && (
                <button type="button" onClick={() => assign(me.id)} className={cn("rounded-sm text-sm font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>Assign to me</button>
              )}
            >
              {r.assignedTo && (
                <div className="mb-3 flex min-w-0 items-center gap-3">
                  <Avatar name={memberName(team, r.assignedTo)} size="sm" />
                  <span className="truncate text-sm font-medium text-foreground">{memberName(team, r.assignedTo)}{r.assignedTo === me.id && <span className="ml-1 font-normal text-muted-foreground">(you)</span>}</span>
                </div>
              )}
              <select className={fieldSelectCls} value={r.assignedTo ?? ""} onChange={(e) => assign(e.target.value)} aria-label="Assigned to">
                <option value="">Nobody</option>
                {handlers.map((m) => <option key={m.id} value={m.id}>{m.name}{m.id === me.id ? " (you)" : ""}</option>)}
                {r.assignedTo && !handlers.some((m) => m.id === r.assignedTo) && <option value={r.assignedTo}>{memberName(team, r.assignedTo)} (no longer handles reports)</option>}
              </select>
            </Panel>

            <Panel title="Who reported it">
              {user ? (
                <>
                  <div className="mb-4 flex min-w-0 items-center gap-3">
                    <Avatar name={user.name} />
                    <span className="min-w-0 truncate text-sm font-medium text-foreground">
                      {can("users.view") ? <Link to="/admin/users/$id" params={{ id: user.id }} className={textLink}>{user.name}</Link> : user.name}
                    </span>
                  </div>
                  <DefinitionList>
                    <Row label="Email"><a href={`mailto:${user.email}`} className={cn(textLink, "break-all font-normal")}>{user.email}</a></Row>
                    <Row label="Phone">{user.phone}</Row>
                  </DefinitionList>
                </>
              ) : <p className="text-sm text-muted-foreground">User {r.userId} isn't in the sample data.</p>}
            </Panel>

            <Panel title="Internal notes" description="Only the team sees these.">
              <NoteForm reportId={r.id} />
              {notes.length > 0 && (
                <Feed className="mt-4 border-t pt-4">
                  {notes.map((n) => (
                    <FeedItem key={n.id} meta={`${n.by} · ${fmtDateTime(n.at)}`}>
                      <p className="whitespace-pre-wrap wrap-anywhere">{n.body}</p>
                    </FeedItem>
                  ))}
                </Feed>
              )}
            </Panel>
          </>
        }
      >
        <Panel title="What they told us">
          {r.details ? (
            <p className="whitespace-pre-wrap text-sm text-pretty text-foreground wrap-anywhere">{r.details}</p>
          ) : (
            <EmptyState icon={StickyNote} title="No details given" className="py-6" />
          )}
        </Panel>
        <Panel title="History">
          {log.length === 0 ? (
            <EmptyState icon={History} title="No changes yet" className="py-6">Status changes, assignments and notes show up here.</EmptyState>
          ) : (
            <Feed>
              {log.map((e) => (
                <FeedItem key={e.id} meta={`${e.by} · ${fmtDateTime(e.at)}`}>
                  <p>{e.summary}</p>
                  {e.reason && <p className="text-muted-foreground">Note: {e.reason}</p>}
                </FeedItem>
              ))}
            </Feed>
          )}
        </Panel>
      </DetailLayout>

      {open && <MoveDialog key={open} report={r} to={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function MoveDialog({ report, to, onClose }: { report: AdminReport; to: ReportStatus; onClose: () => void }) {
  const options = outcomesFor(report.kind);
  const suggested: ReportOutcome | "" = report.kind === "claim" ? (report.requestedOutcome === "credit" ? "credit-given" : "refund-given") : "";
  const [outcome, setOutcome] = useState<ReportOutcome | "">(to === "resolved" ? suggested : "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const title = to === "resolved" ? "Resolve this report" : to === "dismissed" ? "Dismiss this report" : "Reopen this report";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { outcome: outcome || null, note };
    const err = moveError(report, to, input);
    if (err) return setError(err);
    const res = moveReport(report.id, to, input);
    if (!res.ok) return setError(res.error);
    toast.success(to === "resolved" ? "Resolved" : to === "dismissed" ? "Dismissed" : "Reopened");
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {to === "resolved" ? "Say what was done. The note goes in the log." : to === "dismissed" ? "For reports that turn out not to be a problem. Say why." : "Say why it needs another look."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {to === "resolved" && (
            <Field
              label="What was done"
              id="mv-outcome"
              hint={(outcome === "refund-given" || outcome === "credit-given") && `This only records the decision. Do the ${outcome === "refund-given" ? "refund" : "extension"} on the user's page.`}
            >
              <select id="mv-outcome" className={fieldSelectCls} value={outcome} onChange={(e) => setOutcome(e.target.value as ReportOutcome | "")}>
                <option value="">Pick one</option>
                {options.map((o) => <option key={o} value={o}>{outcomeLabel[o]}</option>)}
              </select>
            </Field>
          )}
          <Field label="Note" id="mv-note">
            <Textarea id="mv-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
          </Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={onClose}>Cancel</ActionButton>
            <ActionButton type="submit" variant={to === "dismissed" ? "destructive" : "default"}>
              {to === "resolved" ? "Resolve" : to === "dismissed" ? "Dismiss" : "Reopen"}
            </ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NoteForm({ reportId }: { reportId: string }) {
  const [body, setBody] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const res = addReportNote(reportId, body);
    if (res.ok) setBody(""); else toast.error(res.error);
  };
  return (
    <form onSubmit={submit} className="space-y-2">
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Only the team sees this" rows={3} aria-label="New note" />
      <div className="flex justify-end">
        <ActionButton type="submit" size="sm" variant="outline" disabled={!body.trim()}>Add note</ActionButton>
      </div>
    </form>
  );
}
