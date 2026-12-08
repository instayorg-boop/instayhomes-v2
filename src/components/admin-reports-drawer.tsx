// One report or Money-back claim, opened from the Reports list in a drawer (side panel on desktop,
// tall bottom drawer on phones). Everything the old report page had: what they told us, details,
// who reported it, who's on it, internal notes and the history, with the next step at the top.
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Flag,
  Info,
  Mail,
  Phone,
  Search,
  UserRound,
  XCircle,
  type AdminIcon,
} from "@/components/admin-icons";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { StatusPill } from "@/components/admin-ui";
import {
  DetailDrawer,
  primaryButton,
  secondaryButton,
  softField,
} from "@/components/admin-overlay";
import { pillInk, pillSoft, ring, WhatsAppLink } from "@/components/admin-users-kit";
import { Fact, RoundIcon, Section, menuContentCls } from "@/components/admin-reports-kit";
import { statusTone, reporterMessage } from "@/components/admin-reports-parts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ReportTask } from "@/components/admin-reports-tasks";
import {
  addReportNote,
  assignReport,
  canMove,
  claimProblemLabel,
  kindLabel,
  moveReport,
  notesFor,
  outcomeLabel,
  problemOf,
  reasonLabel,
  reportById,
  reportPhone,
  requestedLabel,
  statusLabel,
  useReportsDb,
  type AdminReport,
} from "@/lib/admin-reports";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { can as canMember, memberName, useCan, useCurrentAdmin, useTeam } from "@/lib/admin-team";
import { fmtDateTime, fmtShortDateTime, telUrl, useAdminDb } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export function ReportDrawer({
  reportId,
  open,
  onOpenChange,
  onTask,
}: {
  reportId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: ReportTask) => void;
}) {
  const db = useReportsDb();
  const r = reportId ? reportById(db, reportId) : null;
  if (!r) {
    return (
      <DetailDrawer
        open={open && Boolean(reportId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this report"
        icon={<RoundIcon icon={Flag} tone="bg-muted text-foreground/70" />}
      >
        <p className="text-sm text-muted-foreground">
          It may have been removed, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  return (
    <ReportDetails key={r.id} report={r} open={open} onOpenChange={onOpenChange} onTask={onTask} />
  );
}

function ReportDetails({
  report: r,
  open,
  onOpenChange,
  onTask,
}: {
  report: AdminReport;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: ReportTask) => void;
}) {
  const db = useReportsDb();
  const users = useAdminDb();
  const me = useCurrentAdmin();
  const user = users.users.find((u) => u.id === r.userId);
  const closed = r.status === "resolved" || r.status === "dismissed";
  const go = (to: ReportTask["to"]) => onTask({ to, reportId: r.id });

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={`${problemOf(r)}: ${r.homeName}`}
      description={`${kindLabel[r.kind]}${r.reference ? ` ${r.reference}` : ""} · reported ${fmtShortDateTime(r.createdAt)}`}
      footer={
        closed ? (
          <button type="button" onClick={() => go("open")} className={cn(secondaryButton, "h-11")}>
            Reopen
          </button>
        ) : (
          <>
            {canMove(r.status, "dismissed") && (
              <button
                type="button"
                onClick={() => go("dismissed")}
                className={cn(secondaryButton, "h-11")}
              >
                Dismiss
              </button>
            )}
            <button
              type="button"
              onClick={() => go("resolved")}
              className={cn(primaryButton, "h-11")}
            >
              Resolve
            </button>
          </>
        )
      }
    >
      <div className="space-y-7">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={statusTone[r.status]} label={statusLabel[r.status]} />
          <StatusPill status="neutral" label={kindLabel[r.kind]} />
        </div>

        <NextStep report={r} meName={me.name} onTask={onTask} />

        {r.kind === "claim" && (r.outcome === "refund-given" || r.outcome === "credit-given") && (
          <p className="flex items-start gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-pretty text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              This records the decision only.{" "}
              {r.outcome === "refund-given" ? "Do the refund itself" : "Add the days with Extend"}{" "}
              on{" "}
              {user ? (
                <Link
                  to="/admin/users"
                  search={{ user: user.id }}
                  className={cn("rounded-sm font-semibold underline underline-offset-4", ring)}
                >
                  {user.name}'s page
                </Link>
              ) : (
                "the user's page"
              )}
              {r.outcome === "refund-given"
                ? " (Payments, then Refund), so the money and their access are updated."
                : "."}
            </span>
          </p>
        )}

        <Section title="What they told us">
          {r.details ? (
            <blockquote className="whitespace-pre-wrap rounded-2xl bg-muted/60 px-4 py-3 text-pretty text-[15px] wrap-anywhere">
              {r.details}
            </blockquote>
          ) : (
            <p className="text-sm text-muted-foreground">No details given.</p>
          )}
        </Section>

        <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
          <Section title="Details">
            <dl className="space-y-2.5 text-sm">
              <Fact label="Home">
                {r.homeId ? (
                  <Link
                    to="/admin/listings/$id"
                    params={{ id: r.homeId }}
                    className={cn(
                      "rounded-sm font-medium underline-offset-4 hover:underline",
                      ring,
                    )}
                  >
                    {r.homeName}
                  </Link>
                ) : (
                  r.homeName
                )}
              </Fact>
              {r.kind === "listing" && (
                <Fact label="Reason">{r.reason ? reasonLabel[r.reason] : "—"}</Fact>
              )}
              {r.kind === "claim" && (
                <>
                  <Fact label="Reference">
                    <span className="font-mono">{r.reference}</span>
                  </Fact>
                  <Fact label="Problem">{r.problem ? claimProblemLabel[r.problem] : "—"}</Fact>
                  <Fact label="They asked for">
                    {r.requestedOutcome ? requestedLabel[r.requestedOutcome] : "—"}
                  </Fact>
                </>
              )}
              <Fact label="Reported">{fmtDateTime(r.createdAt)}</Fact>
            </dl>
          </Section>
          <Reporter report={r} />
        </div>

        <Assignee report={r} />

        <Notes reportId={r.id} notes={notesFor(db, r.id)} />

        <ReportHistory reportId={r.id} />
      </div>
    </DetailDrawer>
  );
}

/* ── Next step ── */

function NextStep({
  report: r,
  meName,
  onTask,
}: {
  report: AdminReport;
  meName: string;
  onTask: (t: ReportTask) => void;
}) {
  const team = useTeam();
  let tone = "bg-muted/70";
  let icon: AdminIcon = Flag;
  let title: string;
  let body: ReactNode = null;
  let action: ReactNode = null;
  const start = () => {
    const res = moveReport(r.id, "investigating");
    if (res.ok) toast.success("Marked as investigating");
    else toast.error(res.error);
  };
  const backToOpen = () => {
    const res = moveReport(r.id, "open");
    if (res.ok) toast.success("Moved back to open");
    else toast.error(res.error);
  };

  if (r.status === "open") {
    tone = r.kind === "claim" ? "bg-red-50 dark:bg-red-500/10" : "bg-amber-50 dark:bg-amber-500/10";
    icon = r.kind === "claim" ? AlertTriangle : Flag;
    title = r.kind === "claim" ? "A Money-back claim is waiting" : "Nobody has picked this up yet";
    body = r.assignedTo ? (
      <>{memberName(team, r.assignedTo)} has it, but hasn't started.</>
    ) : (
      <>Start investigating to take it on, so the team knows you're on it.</>
    );
    action = (
      <button type="button" onClick={start} className={cn(pillInk)}>
        <Search className="size-4" aria-hidden /> Start investigating
      </button>
    );
  } else if (r.status === "investigating") {
    tone = "bg-amber-50 dark:bg-amber-500/10";
    icon = Search;
    title = r.assignedTo
      ? `${memberName(team, r.assignedTo) === meName ? "You're" : `${memberName(team, r.assignedTo)} is`} on it`
      : "Being looked at";
    body = (
      <>When it's sorted, resolve it and say what was done. If it isn't a problem, dismiss it.</>
    );
    action = (
      <button
        type="button"
        onClick={backToOpen}
        className={cn(pillSoft, "bg-background hover:bg-background/70")}
      >
        Move back to open
      </button>
    );
  } else if (r.status === "resolved") {
    tone = "bg-emerald-50 dark:bg-emerald-500/10";
    icon = CheckCircle2;
    title = r.outcome ? `Resolved: ${outcomeLabel[r.outcome].toLowerCase()}` : "Resolved";
    body = (
      <>
        By {r.closedBy}
        {r.closedAt ? ` on ${fmtDateTime(r.closedAt)}` : ""}.
        {r.closingNote && <span className="mt-1 block">“{r.closingNote}”</span>}
      </>
    );
  } else {
    icon = XCircle;
    title = "Dismissed";
    body = (
      <>
        By {r.closedBy}
        {r.closedAt ? ` on ${fmtDateTime(r.closedAt)}` : ""}.
        {r.closingNote && <span className="mt-1 block">“{r.closingNote}”</span>}
      </>
    );
  }
  const Icon = icon;
  return (
    <section aria-label="Where it stands" className={cn("rounded-3xl p-5", tone)}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0 text-foreground/70" aria-hidden />
        <div className="min-w-0">
          <h3 className="font-semibold">{title}</h3>
          {body && <p className="mt-1 text-pretty text-sm text-foreground/80">{body}</p>}
        </div>
      </div>
      {action && <div className="mt-4 flex flex-wrap gap-2">{action}</div>}
    </section>
  );
}

/* ── Who reported it ── */

function Reporter({ report: r }: { report: AdminReport }) {
  const users = useAdminDb();
  const can = useCan();
  const me = useCurrentAdmin();
  const found = users.users.find((u) => u.id === r.userId);
  // Not in the Users store (yet): fall back to the name and phone from their profile.
  const user = found
    ? { id: found.id, name: found.name, email: found.email as string | null }
    : r.userName
      ? { id: null, name: r.userName, email: null }
      : null;
  const phone = reportPhone(r, found?.phone ?? r.userPhone);
  return (
    <Section title="Who reported it">
      {user ? (
        <>
          <dl className="space-y-2.5 text-sm">
            <Fact label="Name">
              {can("users.view") && user.id ? (
                <Link
                  to="/admin/users"
                  search={{ user: user.id }}
                  className={cn("rounded-sm font-medium underline-offset-4 hover:underline", ring)}
                >
                  {user.name}
                </Link>
              ) : (
                user.name
              )}
            </Fact>
            {phone && (
              <Fact label="Phone">
                <a
                  href={telUrl(phone)}
                  className={cn("rounded-sm tabular-nums underline-offset-4 hover:underline", ring)}
                >
                  {phone}
                </a>
              </Fact>
            )}
            {user.email && (
              <Fact label="Email">
                <a
                  href={`mailto:${user.email}`}
                  className={cn("break-all rounded-sm underline-offset-4 hover:underline", ring)}
                >
                  {user.email}
                </a>
              </Fact>
            )}
          </dl>
          {phone && (
            <div className="mt-4 flex flex-wrap gap-2">
              <WhatsAppLink
                phone={phone}
                text={reporterMessage(r, user.name, me.name)}
                className="flex-1 sm:flex-none"
              >
                WhatsApp
              </WhatsAppLink>
              <a href={telUrl(phone)} className={cn(pillSoft, "flex-1 sm:flex-none")}>
                <Phone className="size-4" aria-hidden /> Call
              </a>
            </div>
          )}
        </>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <UserRound className="size-4" aria-hidden />{" "}
          {r.userId ? "We don't have their details." : "They reported it without signing in."}
          {r.phone && <WhatsAppLink phone={r.phone} iconOnly label="Message them on WhatsApp" />}
        </p>
      )}
    </Section>
  );
}

/* ── Who's on it ── */

function Assignee({ report: r }: { report: AdminReport }) {
  const team = useTeam();
  const me = useCurrentAdmin();
  const handlers = team.members.filter((m) => m.status === "active" && canMember(m, "reports"));
  const gone = r.assignedTo && !handlers.some((m) => m.id === r.assignedTo);
  const assign = (value: string) => {
    const memberId = value === "nobody" ? null : value;
    if (memberId === r.assignedTo) return;
    const res = assignReport(r.id, memberId, memberId ? memberName(team, memberId) : null);
    if (res.ok)
      toast.success(memberId ? `Assigned to ${memberName(team, memberId)}` : "Unassigned");
    else toast.error(res.error);
  };
  const name = r.assignedTo ? memberName(team, r.assignedTo) : null;
  return (
    <Section
      title="Who's on it"
      action={
        r.assignedTo !== me.id &&
        handlers.some((m) => m.id === me.id) && (
          <button type="button" onClick={() => assign(me.id)} className={cn(pillSoft)}>
            Assign to me
          </button>
        )
      }
    >
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Assigned to: ${name ?? "nobody"}. Change`}
          className="flex h-12 w-full items-center gap-3 rounded-2xl bg-muted px-4 text-left text-[15px] outline-none transition-[background-color,scale] duration-150 ease-out hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.99] data-[state=open]:bg-foreground/[0.06]"
        >
          <span className="min-w-0 flex-1 truncate">
            {name ? (
              <>
                {name}
                {r.assignedTo === me.id && <span className="text-muted-foreground"> (you)</span>}
              </>
            ) : (
              <span className="text-muted-foreground">Nobody yet</span>
            )}
          </span>
          <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className={cn(menuContentCls, "w-[var(--radix-dropdown-menu-trigger-width)]")}
        >
          <DropdownMenuLabel className="px-3 text-xs font-medium text-muted-foreground">
            People who handle reports
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup value={r.assignedTo ?? "nobody"} onValueChange={assign}>
            <DropdownMenuRadioItem value="nobody" className="min-h-11 rounded-xl pl-8 pr-3 text-sm">
              Nobody
            </DropdownMenuRadioItem>
            {handlers.map((m) => (
              <DropdownMenuRadioItem
                key={m.id}
                value={m.id}
                className="min-h-11 rounded-xl pl-8 pr-3 text-sm"
              >
                {m.name}
                {m.id === me.id ? " (you)" : ""}
              </DropdownMenuRadioItem>
            ))}
            {gone && r.assignedTo && (
              <DropdownMenuRadioItem
                value={r.assignedTo}
                disabled
                className="min-h-11 rounded-xl pl-8 pr-3 text-sm"
              >
                {memberName(team, r.assignedTo)} (no longer handles reports)
              </DropdownMenuRadioItem>
            )}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </Section>
  );
}

/* ── Notes ── */

function Notes({
  reportId,
  notes,
}: {
  reportId: string;
  notes: { id: string; body: string; by: string; at: string }[];
}) {
  const [body, setBody] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const res = addReportNote(reportId, body);
    if (res.ok) {
      setBody("");
      toast.success("Note added");
    } else toast.error(res.error);
  };
  return (
    <Section title="Internal notes">
      <form
        onSubmit={submit}
        className="rounded-2xl bg-muted p-1.5 transition-[background-color,box-shadow] duration-150 focus-within:bg-background focus-within:shadow-[0_0_0_1px_var(--color-border),0_0_0_4px_var(--color-muted)]"
      >
        <label htmlFor={`rnote-${reportId}`} className="sr-only">
          New note
        </label>
        <textarea
          id={`rnote-${reportId}`}
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="e.g. Called the landlord, he'll update the rooms today"
          className={cn(
            softField,
            "resize-none bg-transparent px-3 py-2 focus:border-transparent focus:bg-transparent focus:shadow-none",
          )}
        />
        <div className="flex items-center justify-between gap-3 px-2 pb-1">
          <span className="text-xs text-muted-foreground">Only the team sees notes.</span>
          <button type="submit" disabled={!body.trim()} className={pillInk}>
            Add note
          </button>
        </div>
      </form>
      {notes.length > 0 && (
        <ul className="mt-4 space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="rounded-2xl border px-4 py-3">
              <p className="whitespace-pre-wrap text-pretty text-sm wrap-anywhere">{n.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {n.by} · {fmtShortDateTime(n.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/* ── History ── */

const actionIcon: Record<string, { icon: AdminIcon; cls: string }> = {
  resolve: {
    icon: CheckCircle2,
    cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  dismiss: { icon: XCircle, cls: "bg-muted text-foreground/70" },
  investigate: {
    icon: Search,
    cls: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
  },
  assign: { icon: UserRound, cls: "bg-muted text-foreground/70" },
  unassign: { icon: UserRound, cls: "bg-muted text-foreground/70" },
  note: { icon: Mail, cls: "bg-primary/10 text-primary" },
};

function ReportHistory({ reportId }: { reportId: string }) {
  const audit = useAuditLog();
  const log = entriesFor(audit, "reports", reportId);
  return (
    <Section title="History">
      {log.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No changes yet. Status changes, assignments and notes show up here.
        </p>
      ) : (
        <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[17px] before:top-2 before:w-px before:bg-border">
          {log.map((e) => {
            const a = actionIcon[e.action] ?? { icon: Info, cls: "bg-muted text-foreground/70" };
            const Icon = a.icon;
            return (
              <li key={e.id} className="relative flex gap-3">
                <span
                  className={cn(
                    "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full ring-4 ring-background",
                    a.cls,
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 pt-1.5">
                  <p className="text-pretty text-sm">{e.summary}</p>
                  {e.reason && (
                    <p className="mt-0.5 text-pretty text-[13px] text-muted-foreground">
                      “{e.reason}”
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {e.by} · {fmtShortDateTime(e.at)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Section>
  );
}
