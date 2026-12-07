// Small pieces shared by the Team page, its member drawer and its task windows: role and status
// pills, the role option cards, the "more" menu and the yes/no marks of the permissions matrix.
import {
  Check,
  Mail,
  MailCheck,
  MoreHorizontal,
  PanelRightOpen,
  RotateCcw,
  ShieldCheck,
  UserMinus,
  UserX,
  Minus,
} from "lucide-react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import type { ReactNode } from "react";
import { press } from "@/components/admin-overlay";
import { StatusPill } from "@/components/admin-ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  allPermissions,
  memberActions,
  rolePermissions,
  roleLabel,
  roles,
  roleSummary,
  type MemberStatus,
  type Role,
  type TeamMember,
  type TeamState,
} from "@/lib/admin-team";

/** Something to do to one person. Each opens a task window, except "open" (the drawer). */
export type TeamTask =
  | { kind: "role"; member: TeamMember; role?: Role }
  | { kind: "resend" | "accept" | "cancel" | "deactivate" | "reactivate"; member: TeamMember };
export type TeamAction = "open" | TeamTask["kind"];

/* ── Pills ── */

const statusInfo: Record<MemberStatus, { label: string; tone: string }> = {
  active: { label: "Active", tone: "success" },
  invited: { label: "Invited, waiting", tone: "warning" },
  deactivated: { label: "Deactivated", tone: "neutral" },
};

/** A member's status as the same flat badge used across the admin. */
export function StatusChip({ status, className }: { status: MemberStatus; className?: string }) {
  const s = statusInfo[status];
  return <StatusPill status={s.tone} label={s.label} {...(className ? { className } : {})} />;
}

export function RolePill({ role, className }: { role: Role; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center whitespace-nowrap rounded-md bg-muted px-2 text-xs font-semibold text-foreground",
        className,
      )}
    >
      {roleLabel[role]}
    </span>
  );
}

/** "(you)" after the signed-in person's name. */
export const You = () => (
  <span className="ml-1.5 text-[13px] font-normal text-muted-foreground">(you)</span>
);

/* ── Role option cards (a radio group that looks like the public site's option list) ── */

export function RoleOptions({
  value,
  onChange,
  current,
  disabled,
  label,
  className,
}: {
  value: Role;
  onChange: (role: Role) => void;
  /** Marked "Current" (their role today). */
  current?: Role;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  return (
    <RadioGroupPrimitive.Root
      aria-label={label}
      value={value}
      onValueChange={(v) => onChange(v as Role)}
      disabled={disabled}
      className={cn("grid gap-2", className)}
    >
      {roles.map((r) => {
        const on = r === value;
        return (
          <RadioGroupPrimitive.Item
            key={r}
            value={r}
            className={cn(
              "group flex min-h-16 w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-left",
              "transition-[scale,background-color,border-color,box-shadow] duration-150 ease-out active:scale-[0.99] disabled:active:scale-100",
              "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              on
                ? "border-foreground bg-muted/40 shadow-[inset_0_0_0_1px_var(--color-foreground)]"
                : "hover:border-foreground/30 hover:bg-muted/30",
              "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-border disabled:hover:bg-transparent",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150",
                on ? "border-foreground bg-foreground text-background" : "border-foreground/25",
              )}
            >
              {on && (
                <Check className="size-3 animate-in zoom-in-75 duration-150" strokeWidth={3} />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[15px] font-semibold text-foreground">{roleLabel[r]}</span>
                {current === r && (
                  <span className="rounded-md bg-foreground/10 px-1.5 py-0.5 text-[11px] font-semibold text-foreground">
                    Current
                  </span>
                )}
                <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                  {rolePermissions[r].length} of {allPermissions.length}
                </span>
              </span>
              <span className="mt-0.5 block text-pretty text-sm text-muted-foreground">
                {roleSummary[r]}
              </span>
            </span>
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}

/* ── Yes / no marks ── */

export function Mark({ yes, className }: { yes: boolean; className?: string }) {
  return yes ? (
    <span
      className={cn(
        "relative inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-300",
        className,
      )}
    >
      <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
      <span className="sr-only">Yes</span>
    </span>
  ) : (
    <span
      className={cn(
        "relative inline-flex size-6 shrink-0 items-center justify-center text-muted-foreground/60",
        className,
      )}
    >
      <Minus className="size-4" aria-hidden />
      <span className="sr-only">No</span>
    </span>
  );
}

/* ── The "more" menu for one person ── */

const iconButton = cn(
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-muted data-[state=open]:bg-muted md:size-9",
  press,
);

const itemCls =
  "min-h-10 gap-3 rounded-lg px-2.5 py-2 text-[14px] font-medium [&>svg]:size-[18px] [&>svg]:text-muted-foreground focus:[&>svg]:text-foreground";

export function MemberMenu({
  team,
  meId,
  member,
  onAction,
  showOpen = true,
  className,
}: {
  team: TeamState;
  meId: string;
  member: TeamMember;
  onAction: (action: TeamAction) => void;
  showOpen?: boolean;
  className?: string;
}) {
  const can = memberActions(team, meId, member.id);
  const items: {
    action: TeamAction;
    label: string;
    icon: ReactNode;
    danger?: boolean;
    show: boolean;
  }[] = [
    { action: "role", label: "Change role", icon: <ShieldCheck />, show: can.changeRole },
    { action: "resend", label: "Resend invite", icon: <Mail />, show: can.resendInvite },
    {
      action: "accept",
      label: "Mark invite accepted (demo)",
      icon: <MailCheck />,
      show: can.acceptInvite,
    },
    { action: "reactivate", label: "Reactivate", icon: <RotateCcw />, show: can.reactivate },
    {
      action: "cancel",
      label: "Cancel invite",
      icon: <UserX />,
      danger: true,
      show: can.cancelInvite,
    },
    {
      action: "deactivate",
      label: "Deactivate",
      icon: <UserMinus />,
      danger: true,
      show: can.deactivate,
    },
  ];
  const shown = items.filter((i) => i.show);
  const safe = shown.filter((i) => !i.danger);
  const danger = shown.filter((i) => i.danger);
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`More for ${member.name}`}
        className={cn(iconButton, className)}
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="min-w-56 rounded-2xl border-border/60 p-1.5 shadow-soft duration-150 ease-out data-[state=closed]:duration-100"
      >
        {showOpen && (
          <DropdownMenuItem className={itemCls} onSelect={() => onAction("open")}>
            <PanelRightOpen /> See details
          </DropdownMenuItem>
        )}
        {safe.map((i) => (
          <DropdownMenuItem key={i.action} className={itemCls} onSelect={() => onAction(i.action)}>
            {i.icon} {i.label}
          </DropdownMenuItem>
        ))}
        {danger.length > 0 && (showOpen || safe.length > 0) && (
          <DropdownMenuSeparator className="mx-1.5 my-1.5 bg-border/70" />
        )}
        {danger.map((i) => (
          <DropdownMenuItem
            key={i.action}
            className={cn(
              itemCls,
              "text-destructive focus:text-destructive [&>svg]:text-destructive focus:[&>svg]:text-destructive",
            )}
            onSelect={() => onAction(i.action)}
          >
            {i.icon} {i.label}
          </DropdownMenuItem>
        ))}
        {!showOpen && shown.length === 0 && (
          <p className="px-2.5 py-2 text-sm text-muted-foreground">Nothing to change here.</p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
