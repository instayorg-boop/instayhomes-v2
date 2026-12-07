import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Mail, UserPlus } from "lucide-react";
import { Avatar } from "@/components/account-menu";
import { adminHead } from "@/components/admin-ui";
import { press, primaryButton } from "@/components/admin-overlay";
import { InviteModal, TeamTaskModal } from "@/components/admin-team-dialogs";
import { MemberDrawer } from "@/components/admin-team-member";
import {
  MemberMenu,
  RolePill,
  StatusChip,
  You,
  type TeamAction,
  type TeamTask,
} from "@/components/admin-team-parts";
import { RolesSection } from "@/components/admin-team-roles";
import { cn } from "@/lib/utils";
import { dbConfigured } from "@/lib/db/client";
import {
  ago,
  dateTime,
  memberActions,
  memberName,
  resetTeam,
  shortDate,
  sortMembers,
  teamSearch,
  teamSummary,
  useCurrentAdmin,
  useTeam,
  type TeamMember,
} from "@/lib/admin-team";

export const Route = createFileRoute("/admin/team")({
  validateSearch: teamSearch,
  head: () => adminHead("Team", "Who's on the team, their roles and what each role can do."),
  component: TeamPage,
});

const nameButton =
  "rounded-sm text-left font-semibold text-foreground outline-none hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const smallPill = cn(
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold text-foreground hover:bg-foreground/10 md:h-9",
  press,
);
const smallQuiet = cn(
  "inline-flex h-11 items-center justify-center rounded-full px-4 text-sm font-semibold text-destructive hover:bg-destructive/10 md:h-9",
  press,
);

/** Clicks on buttons, links and menus inside a row shouldn't also open the row. */
const stop = (e: MouseEvent) => e.stopPropagation();

function TeamPage() {
  const team = useTeam();
  const me = useCurrentAdmin();
  const router = useRouter();
  const navigate = Route.useNavigate();
  const { member: memberId } = Route.useSearch();

  // The drawer follows ?member=. Keep the last person while it slides out.
  const [shownId, setShownId] = useState(memberId);
  useEffect(() => {
    if (memberId) setShownId(memberId);
  }, [memberId]);
  const drawerMember = team.members.find((m) => m.id === shownId);
  const drawerOpen = !!memberId && team.members.some((m) => m.id === memberId);
  const openedHere = useRef(false);
  const openMember = (id: string) => {
    openedHere.current = true;
    void navigate({ search: { member: id } });
  };
  const closeMember = () => {
    // Opened from the list: step back, so the browser's Back button and this close agree.
    if (openedHere.current) {
      openedHere.current = false;
      router.history.back();
    } else void navigate({ search: {}, replace: true });
  };

  // One task window at a time. It stays mounted while closing so it can animate out.
  const [task, setTask] = useState<TeamTask | null>(null);
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskKey, setTaskKey] = useState(0);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteKey, setInviteKey] = useState(0);
  const startTask = (t: TeamTask) => {
    setTask(t);
    setTaskKey((k) => k + 1);
    setTaskOpen(true);
  };
  const startInvite = () => {
    setInviteKey((k) => k + 1);
    setInviteOpen(true);
  };
  const act = (member: TeamMember) => (action: TeamAction) =>
    action === "open" ? openMember(member.id) : startTask({ kind: action, member });

  const sorted = sortMembers(team.members);
  const onTeam = sorted.filter((m) => m.status !== "invited");
  const waiting = sorted.filter((m) => m.status === "invited");

  return (
    <>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-10">
        <div className="min-w-0">
          <h1 className="text-[32px] font-medium leading-[1.02] tracking-[-0.05em] text-foreground md:text-[40px]">
            Team
          </h1>
          <p className="mt-2 text-[15px] text-muted-foreground">{teamSummary(team)}</p>
        </div>
        <button
          type="button"
          onClick={startInvite}
          className={cn(primaryButton, "w-full sm:w-auto")}
        >
          <UserPlus className="size-5" aria-hidden /> Invite someone
        </button>
      </header>

      {/* ── On the team ── */}
      <section aria-labelledby="members-heading">
        <h2
          id="members-heading"
          className="mb-3 text-[20px] font-medium tracking-[-0.035em] text-foreground"
        >
          On the team
        </h2>

        {/* Desktop: a table. The whole row opens the person; the name is the keyboard target. */}
        <div className="hidden overflow-hidden rounded-3xl border bg-card md:block">
          <table className="w-full text-sm">
            <caption className="sr-only">Team members</caption>
            <thead>
              <tr className="border-b">
                <th
                  scope="col"
                  className="h-12 pl-6 pr-3 text-left text-xs font-medium text-muted-foreground"
                >
                  Name
                </th>
                <th
                  scope="col"
                  className="h-12 px-3 text-left text-xs font-medium text-muted-foreground"
                >
                  Role
                </th>
                <th
                  scope="col"
                  className="h-12 px-3 text-left text-xs font-medium text-muted-foreground"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="h-12 px-3 text-left text-xs font-medium text-muted-foreground"
                >
                  Last active
                </th>
                <th scope="col" className="h-12 w-16 pl-3 pr-5">
                  <span className="sr-only">More</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {onTeam.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => openMember(m.id)}
                  className={cn(
                    "cursor-pointer border-b transition-colors duration-150 last:border-0 hover:bg-muted/40",
                    m.status === "deactivated" && "text-muted-foreground",
                    m.id === memberId && "bg-muted/50",
                  )}
                >
                  <td className="py-3.5 pl-6 pr-3">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Avatar
                        name={m.name}
                        seed={m.email}
                        className={cn(
                          "size-10",
                          m.status === "deactivated" && "opacity-50 grayscale",
                        )}
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            stop(e);
                            openMember(m.id);
                          }}
                          className={cn(
                            nameButton,
                            "text-[15px]",
                            m.status === "deactivated" && "text-muted-foreground",
                          )}
                        >
                          {m.name}
                        </button>
                        {m.id === me.id && <You />}
                        <p
                          className="max-w-72 truncate text-[13px] text-muted-foreground"
                          title={m.email}
                        >
                          {m.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <RolePill role={m.role} />
                  </td>
                  <td className="px-3 py-3.5">
                    <StatusChip status={m.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-muted-foreground">
                    {m.lastActiveAt ? (
                      <time dateTime={m.lastActiveAt} title={dateTime(m.lastActiveAt)}>
                        {ago(m.lastActiveAt)}
                      </time>
                    ) : (
                      "Never"
                    )}
                  </td>
                  <td className="py-3.5 pl-3 pr-5 text-right" onClick={stop}>
                    <MemberMenu team={team} meId={me.id} member={m} onAction={act(m)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Phones: cards. */}
        <ul className="grid gap-3 md:hidden">
          {onTeam.map((m) => (
            <li
              key={m.id}
              className="flex items-center gap-1 rounded-3xl border bg-card py-1 pl-1 pr-2"
            >
              <button
                type="button"
                onClick={() => openMember(m.id)}
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-3.5 rounded-[1.25rem] p-3 text-left hover:bg-muted/40",
                  press,
                )}
              >
                <Avatar
                  name={m.name}
                  seed={m.email}
                  className={cn("size-12", m.status === "deactivated" && "opacity-50 grayscale")}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate text-[16px] font-semibold",
                      m.status === "deactivated" ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {m.name}
                    {m.id === me.id && <You />}
                  </span>
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {m.email}
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <RolePill role={m.role} className="h-6" />
                    <StatusChip status={m.status} />
                  </span>
                </span>
              </button>
              <MemberMenu team={team} meId={me.id} member={m} onAction={act(m)} />
            </li>
          ))}
        </ul>
      </section>

      {/* ── Waiting to join ── */}
      {waiting.length > 0 && (
        <section aria-labelledby="waiting-heading" className="mt-10">
          <h2
            id="waiting-heading"
            className="text-[20px] font-medium tracking-[-0.035em] text-foreground"
          >
            Waiting to join{" "}
            <span className="text-muted-foreground tabular-nums">{waiting.length}</span>
          </h2>
          <p className="mb-3 mt-1 text-sm text-muted-foreground">
            Invited, but they haven't set up their account yet.
          </p>
          <ul className="grid gap-3 lg:grid-cols-2">
            {waiting.map((m) => {
              const can = memberActions(team, me.id, m.id);
              return (
                <li key={m.id} className="rounded-3xl border bg-card p-4 md:p-5">
                  <div className="flex items-start gap-3.5">
                    <Avatar name={m.name} seed={m.email} className="size-12" />
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => openMember(m.id)}
                        className={cn(nameButton, "text-[16px]")}
                      >
                        {m.name}
                      </button>
                      <p className="truncate text-[13px] text-muted-foreground" title={m.email}>
                        {m.email}
                      </p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-muted-foreground">
                        <RolePill role={m.role} className="h-6" />
                        <span>
                          Invited {shortDate(m.invitedAt)} by {memberName(team, m.invitedBy)}
                        </span>
                      </p>
                    </div>
                    <MemberMenu
                      team={team}
                      meId={me.id}
                      member={m}
                      onAction={act(m)}
                      className="-mr-1 -mt-1"
                    />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 border-t pt-4 [&>*]:flex-1 sm:[&>*]:flex-none">
                    {can.resendInvite && (
                      <button
                        type="button"
                        className={smallPill}
                        onClick={() => startTask({ kind: "resend", member: m })}
                      >
                        <Mail className="size-4" aria-hidden /> Resend invite
                      </button>
                    )}
                    {can.cancelInvite && (
                      <button
                        type="button"
                        className={smallQuiet}
                        onClick={() => startTask({ kind: "cancel", member: m })}
                      >
                        Cancel invite
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ── Roles ── */}
      <div className="mt-10">
        <RolesSection members={team.members} />
      </div>

      <div className="mt-8 space-y-1 text-[13px] text-pretty text-muted-foreground">
        <p>
          You can't change your own role or deactivate yourself, and there's always at least one
          active owner.
        </p>
        <p>
          {dbConfigured ? (
            "Invites don't send email yet. Ask them to sign in with the invited email address and they join the team."
          ) : (
            <>
              Sample data. Invites don't send email yet.{" "}
              <button
                type="button"
                onClick={resetTeam}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-sm font-semibold text-foreground underline underline-offset-4 md:min-h-0",
                  press,
                )}
              >
                Reset team
              </button>
            </>
          )}
        </p>
      </div>

      <MemberDrawer
        team={team}
        meId={me.id}
        member={drawerMember}
        open={drawerOpen}
        onOpenChange={(o) => {
          if (!o) closeMember();
        }}
        onTask={startTask}
      />
      <InviteModal key={`invite-${inviteKey}`} open={inviteOpen} onOpenChange={setInviteOpen} />
      <TeamTaskModal
        key={`task-${taskKey}`}
        task={task}
        meId={me.id}
        open={taskOpen}
        onOpenChange={setTaskOpen}
      />
    </>
  );
}
