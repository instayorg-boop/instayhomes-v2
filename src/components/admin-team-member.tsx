// One team member's details, opened from the Team list (?member=<id>): who they are, their role
// as option cards, what that role can do, recent changes, and the actions that apply to them.
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/account-menu";
import { DetailDrawer, press, secondaryButton } from "@/components/admin-overlay";
import {
  Mark,
  RoleOptions,
  RolePill,
  StatusChip,
  You,
  type TeamTask,
} from "@/components/admin-team-parts";
import { entriesFor, isBy, useAuditLog, type AuditEntry } from "@/lib/admin-audit";
import { cn } from "@/lib/utils";
import {
  ago,
  allPermissions,
  dateTime,
  deactivateError,
  memberActions,
  memberName,
  permissionLabel,
  roleLockReason,
  rolePermissions,
  shortDate,
  type TeamMember,
  type TeamState,
} from "@/lib/admin-team";

const quietDanger = cn(secondaryButton, "text-destructive hover:bg-destructive/10");

function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-t pt-6 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 flex items-start gap-2 rounded-2xl bg-muted/70 px-4 py-3 text-sm text-pretty text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />{" "}
      <span>{children}</span>
    </p>
  );
}

function ChangeList({
  entries,
  empty,
  showWho,
}: {
  entries: AuditEntry[];
  empty: string;
  showWho?: boolean;
}) {
  if (!entries.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ol className="space-y-3">
      {entries.map((e) => (
        <li
          key={e.id}
          className="relative pl-5 text-sm before:absolute before:left-0 before:top-[7px] before:size-2 before:rounded-full before:bg-foreground/20"
        >
          <p className="text-pretty text-foreground">{e.summary}</p>
          {e.reason && <p className="mt-0.5 text-pretty text-muted-foreground">"{e.reason}"</p>}
          <p className="mt-0.5 text-xs text-muted-foreground">
            <time dateTime={e.at}>{dateTime(e.at)}</time>
            {showWho && <> · by {e.by}</>}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function MemberDrawer({
  team,
  meId,
  member,
  open,
  onOpenChange,
  onTask,
}: {
  team: TeamState;
  meId: string;
  member: TeamMember | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTask: (task: TeamTask) => void;
}) {
  const log = useAuditLog();
  if (!member) return null;
  const self = member.id === meId;
  const can = memberActions(team, meId, member.id);
  const lock = roleLockReason(team, meId, member.id);
  const deactivateBlock =
    member.status !== "deactivated" && !self ? deactivateError(team, meId, member.id) : null;
  const perms = rolePermissions[member.role];
  const toThem = entriesFor(log, "team", member.id).slice(0, 4);
  const byThem = log
    .filter((e) => isBy(e, member))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 4);

  const actions = [
    can.resendInvite && (
      <button
        key="resend"
        type="button"
        className={secondaryButton}
        onClick={() => onTask({ kind: "resend", member })}
      >
        Resend invite
      </button>
    ),
    can.acceptInvite && (
      <button
        key="accept"
        type="button"
        className={secondaryButton}
        onClick={() => onTask({ kind: "accept", member })}
      >
        Mark accepted
      </button>
    ),
    can.reactivate && (
      <button
        key="re"
        type="button"
        className={secondaryButton}
        onClick={() => onTask({ kind: "reactivate", member })}
      >
        Reactivate
      </button>
    ),
    can.cancelInvite && (
      <button
        key="cancel"
        type="button"
        className={quietDanger}
        onClick={() => onTask({ kind: "cancel", member })}
      >
        Cancel invite
      </button>
    ),
    can.deactivate && (
      <button
        key="off"
        type="button"
        className={quietDanger}
        onClick={() => onTask({ kind: "deactivate", member })}
      >
        Deactivate
      </button>
    ),
  ].filter(Boolean);

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      icon={<Avatar name={member.name} seed={member.email} className="size-14" />}
      title={
        <>
          {member.name}
          {self && <You />}
        </>
      }
      description={
        <span className="block truncate" title={member.email}>
          {member.email}
        </span>
      }
      footer={actions.length ? actions : undefined}
    >
      <div className="space-y-6">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border/70 text-sm">
          <Fact label="Status">
            <StatusChip status={member.status} />
          </Fact>
          <Fact label="Role">
            <RolePill role={member.role} className="h-6" />
          </Fact>
          <Fact label={member.status === "invited" ? "Invited" : "Joined"}>
            <span className="tabular-nums">{shortDate(member.invitedAt)}</span>
            <span className="block text-xs text-muted-foreground">
              {member.invitedBy ? `by ${memberName(team, member.invitedBy)}` : "Founder"}
            </span>
          </Fact>
          <Fact label="Last active">
            {member.lastActiveAt ? (
              <time dateTime={member.lastActiveAt} title={dateTime(member.lastActiveAt)}>
                {ago(member.lastActiveAt)}
              </time>
            ) : (
              "Never signed in"
            )}
          </Fact>
        </dl>

        <Section title="Role">
          {lock && <Note>{lock}</Note>}
          {!lock && (
            <p className="mb-3 text-sm text-muted-foreground">
              Pick a new role to change it. We'll ask you to confirm.
            </p>
          )}
          <RoleOptions
            label={`${member.name}'s role`}
            value={member.role}
            current={member.role}
            disabled={!!lock}
            onChange={(role) => role !== member.role && onTask({ kind: "role", member, role })}
          />
        </Section>

        <Section
          title="What they can do"
          aside={
            <span className="text-xs tabular-nums text-muted-foreground">
              {perms.length} of {allPermissions.length}
            </span>
          }
        >
          {member.status !== "active" && (
            <Note>
              {member.status === "invited"
                ? "Once they accept their invite, they can:"
                : "Nothing while deactivated. If reactivated, they could:"}
            </Note>
          )}
          <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {[...allPermissions]
              .sort((a, b) => Number(perms.includes(b)) - Number(perms.includes(a)))
              .map((p) => {
                const yes = perms.includes(p);
                return (
                  <li
                    key={p}
                    className={cn(
                      "flex min-h-9 items-center gap-2.5 text-sm",
                      yes ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    <Mark yes={yes} />
                    {permissionLabel[p]}
                  </li>
                );
              })}
          </ul>
        </Section>

        <Section
          title="Recent changes"
          aside={
            <Link
              to="/admin/activity"
              className={cn(
                "inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm font-medium text-muted-foreground hover:text-foreground",
                press,
              )}
            >
              Activity log <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          }
        >
          <div className="grid gap-6">
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                To their access
              </h4>
              <ChangeList entries={toThem} empty="No changes to their access yet." showWho />
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Made by them
              </h4>
              <ChangeList
                entries={byThem}
                empty={
                  member.status === "invited"
                    ? "Nothing yet. They haven't joined."
                    : "They haven't changed anything yet."
                }
              />
            </div>
          </div>
        </Section>

        {(self || deactivateBlock) && (
          <p className="border-t pt-6 text-sm text-pretty text-muted-foreground">
            {self
              ? "This is you. Another owner can change your role or deactivate you."
              : deactivateBlock}
          </p>
        )}
      </div>
    </DetailDrawer>
  );
}

function Fact({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("bg-muted/60 px-4 py-3", className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-foreground">{children}</dd>
    </div>
  );
}
