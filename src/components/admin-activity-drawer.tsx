// One change from the activity log, in a drawer: the full wording and reason, exactly when and by
// whom, a link to the record, and every other change to that same record. Rows in the list are
// cut short, so this is where the whole story is.
import { ArrowUpRight, History } from "@/components/admin-icons";
import type { MouseEvent, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { StatusPill } from "@/components/admin-ui";
import { DetailDrawer, secondaryButton } from "@/components/admin-overlay";
import { ring } from "@/components/admin-users-kit";
import { Fact, RoundIcon, Section } from "@/components/admin-reports-kit";
import { auditAreaLabel, relatedEntries, useAuditLog, type AuditEntry } from "@/lib/admin-audit";
import { fmtDateTime, fmtShortDateTime } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

const linkable = new Set([
  "users",
  "reports",
  "team",
  "listings",
  "landlords",
  "universities",
  "partners",
  "blog",
]);
/** Whether `RecordLink` has somewhere to go for this entry. */
export const hasRecordLink = (e: Pick<AuditEntry, "area">) => linkable.has(e.area);

/** A link to the record an entry is about, where it can be opened. Null when there's nowhere to go. */
export function RecordLink({
  e,
  className,
  children,
  onClick,
}: {
  e: AuditEntry;
  className?: string;
  children?: ReactNode;
  onClick?: (ev: MouseEvent) => void;
}) {
  const body = children ?? e.entityLabel;
  const id = e.entityId;
  switch (e.area) {
    case "users":
      return (
        <Link to="/admin/users" search={{ user: id }} className={className} onClick={onClick}>
          {body}
        </Link>
      );
    case "reports":
      return (
        <Link to="/admin/reports" search={{ report: id }} className={className} onClick={onClick}>
          {body}
        </Link>
      );
    case "team":
      return (
        <Link to="/admin/team" search={{ member: id }} className={className} onClick={onClick}>
          {body}
        </Link>
      );
    case "listings":
      return (
        <Link to="/admin/listings/$id" params={{ id }} className={className} onClick={onClick}>
          {body}
        </Link>
      );
    case "landlords":
      return (
        <Link to="/admin/landlords/$id" params={{ id }} className={className} onClick={onClick}>
          {body}
        </Link>
      );
    case "universities":
      return (
        <Link to="/admin/universities/$id" params={{ id }} className={className} onClick={onClick}>
          {body}
        </Link>
      );
    case "partners":
      return (
        <Link to="/admin/promos" search={{ partner: id }} className={className} onClick={onClick}>
          {body}
        </Link>
      );
    case "blog":
      return (
        <Link to="/admin/blog/$slug" params={{ slug: id }} className={className} onClick={onClick}>
          {body}
        </Link>
      );
    default:
      return null;
  }
}

export function EntryDrawer({
  entryId,
  open,
  onOpenChange,
  onPick,
}: {
  entryId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (id: string) => void;
}) {
  const log = useAuditLog();
  const e = entryId ? log.find((x) => x.id === entryId) : undefined;
  if (!e) {
    return (
      <DetailDrawer
        open={open && Boolean(entryId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this change"
        icon={<RoundIcon icon={History} tone="bg-muted text-foreground/70" />}
      >
        <p className="text-sm text-muted-foreground">
          The log may have been reset, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  const others = relatedEntries(log, e);
  const open_ = hasRecordLink(e) && (
    <RecordLink e={e} className={cn(secondaryButton, "h-11 text-sm")}>
      Open {e.entityLabel.length > 28 ? "the record" : e.entityLabel}{" "}
      <ArrowUpRight className="size-4" aria-hidden />
    </RecordLink>
  );
  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={e.summary}
      description={`${e.by} · ${fmtShortDateTime(e.at)}`}
      footer={open_ || undefined}
    >
      <div className="space-y-7">
        <div className="flex flex-wrap gap-2">
          <StatusPill status="neutral" label={auditAreaLabel[e.area] ?? e.area} />
        </div>
        {e.reason && (
          <Section title="Reason">
            <blockquote className="whitespace-pre-wrap rounded-2xl bg-muted/60 px-4 py-3 text-pretty text-[15px] wrap-anywhere">
              {e.reason}
            </blockquote>
          </Section>
        )}
        <Section title="Details">
          <dl className="space-y-2.5 text-sm">
            <Fact label="Record">
              {hasRecordLink(e) ? (
                <RecordLink
                  e={e}
                  className={cn("rounded-sm font-medium underline-offset-4 hover:underline", ring)}
                />
              ) : (
                e.entityLabel
              )}
            </Fact>
            <Fact label="Done by">{e.by}</Fact>
            <Fact label="When">{fmtDateTime(e.at)}</Fact>
            <Fact label="Action">
              <span className="font-mono text-[13px]">{e.action}</span>
            </Fact>
            <Fact label="Record ID">
              <span className="font-mono text-[13px]">{e.entityId}</span>
            </Fact>
          </dl>
        </Section>
        <Section title={`Other changes to ${e.entityLabel}`}>
          {others.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              None. This is the only change logged for it.
            </p>
          ) : (
            <ol className="relative space-y-1 before:absolute before:bottom-4 before:left-[11px] before:top-4 before:w-px before:bg-border">
              {others.map((o) => (
                <li key={o.id} className="relative">
                  <button
                    type="button"
                    onClick={() => onPick(o.id)}
                    className="group flex w-full gap-3 rounded-2xl py-2 pr-2 text-left transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span
                      aria-hidden
                      className="relative z-10 mt-1.5 flex size-[23px] shrink-0 items-center justify-center rounded-full bg-background"
                    >
                      <span className="size-[7px] rounded-full bg-foreground/30" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-pretty text-sm">{o.summary}</span>
                      <span className="block text-xs text-muted-foreground">
                        {o.by} · {fmtShortDateTime(o.at)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>
    </DetailDrawer>
  );
}
