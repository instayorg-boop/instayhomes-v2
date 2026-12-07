// The Team page's task windows: invite someone, change a role, and the yes/no confirmations
// (resend, mark accepted, cancel invite, deactivate, reactivate). Each is a centred window on
// desktop and a bottom drawer on phones (ResponsiveModal).
import {
  AlertTriangle,
  Mail,
  MailCheck,
  RotateCcw,
  UserMinus,
  UserPlus,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/account-menu";
import {
  dangerButton,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
  softField,
} from "@/components/admin-overlay";
import { RoleOptions, type TeamTask } from "@/components/admin-team-parts";
import { cn } from "@/lib/utils";
import {
  acceptInvite,
  changeRole,
  deactivateError,
  deactivateMember,
  inviteError,
  inviteMember,
  reactivateMember,
  resendInvite,
  roleChangeError,
  roleLabel,
  useTeam,
  type Role,
  type TeamResult,
} from "@/lib/admin-team";

/** Shows the result as a toast and returns whether it worked. */
function done(result: TeamResult, message: string) {
  if (result.ok) toast.success(message);
  else toast.error(result.error);
  return result.ok;
}

function RoundIcon({
  icon: Icon,
  tone = "brand",
}: {
  icon: LucideIcon;
  tone?: "brand" | "danger" | "neutral";
}) {
  return (
    <span
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-full",
        tone === "brand" && "bg-primary/10 text-primary",
        tone === "danger" && "bg-destructive/10 text-destructive",
        tone === "neutral" && "bg-muted text-foreground",
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

function FormError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      role="alert"
      className="mt-2 flex items-start gap-1.5 text-sm font-medium text-destructive"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{children}</span>
    </p>
  );
}

function BlockedNote({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl bg-destructive/10 p-4 text-sm text-foreground"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
      <span className="text-pretty">{children}</span>
    </div>
  );
}

function ReasonField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-sm font-semibold">
        Reason{" "}
        <span className="font-normal text-muted-foreground">
          (optional, shown in the activity log)
        </span>
      </span>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        className={cn(softField, "mt-2 resize-none")}
      />
    </label>
  );
}

/* ── Invite someone ── */

type InviteErrors = { name?: string; email?: string; form?: string };

export function InviteModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const team = useTeam();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("support");
  const [errors, setErrors] = useState<InviteErrors>({});

  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const err = inviteError(team, { name, email, role });
    if (err) {
      // Put the message next to the field it is about.
      if (/name/i.test(err) && !name.trim()) return setErrors({ name: err });
      if (/email/i.test(err)) return setErrors({ email: err });
      return setErrors({ form: err });
    }
    setBusy(true);
    const result = await inviteMember({ name, email, role });
    setBusy(false);
    if (!result.ok) return setErrors({ form: result.error });
    toast.success(`Invited ${result.member.name} as ${roleLabel[role]}`);
    onOpenChange(false);
  };

  const fieldCls = (bad?: string) =>
    cn(softField, "mt-2", bad && "border-destructive/60 bg-destructive/5");

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<RoundIcon icon={UserPlus} />}
      title="Invite someone"
      description="Add a person to the admin and choose what they can do."
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button type="submit" form="team-invite" className={primaryButton} disabled={busy}>
            Send invite
          </button>
        </>
      }
    >
      <form id="team-invite" onSubmit={submit} noValidate className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label htmlFor="inv-name" className="block">
            <span className="text-sm font-semibold">Name</span>
            <input
              id="inv-name"
              value={name}
              autoComplete="off"
              placeholder="e.g. Taonga P."
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "inv-name-error" : undefined}
              onChange={(e) => {
                setName(e.target.value);
                setErrors({});
              }}
              className={fieldCls(errors.name)}
            />
            {errors.name && <FormError id="inv-name-error">{errors.name}</FormError>}
          </label>
          <label htmlFor="inv-email" className="block">
            <span className="text-sm font-semibold">Email</span>
            <input
              id="inv-email"
              type="email"
              inputMode="email"
              autoComplete="off"
              value={email}
              placeholder="name@instayhomes.com"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "inv-email-error" : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors({});
              }}
              className={fieldCls(errors.email)}
            />
            {errors.email && <FormError id="inv-email-error">{errors.email}</FormError>}
          </label>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Role</p>
          <RoleOptions
            label="Role"
            value={role}
            onChange={(r) => {
              setRole(r);
              setErrors({});
            }}
            className="md:grid-cols-2"
          />
        </div>
        {errors.form && <FormError>{errors.form}</FormError>}
        <p className="flex items-start gap-2.5 rounded-2xl bg-muted/70 p-4 text-sm text-pretty text-muted-foreground">
          <Mail className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden />
          <span>
            They'll get an email with a link to set up their account. Until then they show under
            "Waiting to join".{" "}
            <span className="font-medium text-foreground">No email is sent yet.</span>
          </span>
        </p>
      </form>
    </ResponsiveModal>
  );
}

/* ── Change role ── */

export function RoleModal({
  member,
  initialRole,
  meId,
  open,
  onOpenChange,
}: {
  member: TeamTask["member"];
  initialRole?: Role | undefined;
  meId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const team = useTeam();
  const [role, setRole] = useState<Role>(initialRole ?? member.role);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const err = roleChangeError(team, meId, member.id, role);
    if (err) return setError(err);
    setBusy(true);
    const result = await changeRole(member.id, role, reason);
    setBusy(false);
    if (done(result, `${member.name} is now ${roleLabel[role]}`)) onOpenChange(false);
  };
  const changed = role !== member.role;
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      icon={<Avatar name={member.name} seed={member.email} className="size-12" />}
      title={`Change ${member.name}'s role`}
      description={
        changed
          ? `From ${roleLabel[member.role]} to ${roleLabel[role]}. It takes effect straight away.`
          : `They're ${roleLabel[member.role]} now. Pick a new role.`
      }
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button
            type="submit"
            form="team-role"
            className={primaryButton}
            disabled={!changed || busy}
          >
            {changed ? `Make ${roleLabel[role].toLowerCase()}` : "Change role"}
          </button>
        </>
      }
    >
      <form id="team-role" onSubmit={submit} className="space-y-6">
        <RoleOptions
          label="New role"
          value={role}
          current={member.role}
          onChange={(r) => {
            setRole(r);
            setError("");
          }}
          className="md:grid-cols-2"
        />
        <ReasonField id="role-reason" value={reason} onChange={setReason} />
        {error && <FormError>{error}</FormError>}
      </form>
    </ResponsiveModal>
  );
}

/* ── Yes / no confirmations ── */

type ConfirmCopy = {
  icon: LucideIcon;
  tone: "brand" | "danger" | "neutral";
  title: string;
  description: string;
  confirm: string;
  reason: boolean;
  note?: string;
  success: string;
  run: (reason: string) => Promise<TeamResult>;
};

function confirmCopy(task: Exclude<TeamTask, { kind: "role" }>): ConfirmCopy {
  const m = task.member;
  switch (task.kind) {
    case "resend":
      return {
        icon: Mail,
        tone: "brand",
        title: `Resend ${m.name}'s invite?`,
        reason: false,
        description: `No email is sent yet. We'll note it in the activity log; ask them to sign in with ${m.email}.`,
        confirm: "Resend invite",
        note: "They join the team as soon as they set up their account.",
        success: `Invite sent again to ${m.email}`,
        run: () => resendInvite(m.id),
      };
    case "accept":
      return {
        icon: MailCheck,
        tone: "neutral",
        title: `Mark ${m.name}'s invite as accepted?`,
        reason: false,
        description: `Demo only. They become active as ${roleLabel[m.role]}.`,
        confirm: "Mark accepted",
        note: `They can sign in straight away and do what a ${roleLabel[m.role]} can.`,
        success: `${m.name} is now active`,
        run: () => acceptInvite(m.id),
      };
    case "cancel":
      return {
        icon: UserX,
        tone: "danger",
        title: `Cancel ${m.name}'s invite?`,
        reason: true,
        description: "They won't be able to join with this invite. You can restore it later.",
        confirm: "Cancel invite",
        success: `${m.name}'s invite is cancelled`,
        run: (r) => deactivateMember(m.id, r),
      };
    case "deactivate":
      return {
        icon: UserMinus,
        tone: "danger",
        title: `Deactivate ${m.name}?`,
        reason: true,
        description:
          "They won't be able to sign in to the admin. Their past changes stay in the activity log, and you can reactivate them later.",
        confirm: "Deactivate",
        success: `${m.name} can no longer sign in`,
        run: (r) => deactivateMember(m.id, r),
      };
    case "reactivate":
      return {
        icon: RotateCcw,
        tone: "brand",
        title: `Reactivate ${m.name}?`,
        reason: true,
        description: m.lastActiveAt
          ? `They'll be able to sign in again as ${roleLabel[m.role]}.`
          : "They never accepted their invite, so it goes back to waiting.",
        confirm: "Reactivate",
        success: `${m.name} is back`,
        run: (r) => reactivateMember(m.id, r),
      };
  }
}

export function ConfirmModal({
  task,
  meId,
  open,
  onOpenChange,
}: {
  task: Exclude<TeamTask, { kind: "role" }>;
  meId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const team = useTeam();
  const [reason, setReason] = useState("");
  const copy = confirmCopy(task);
  const blocked =
    task.kind === "cancel" || task.kind === "deactivate"
      ? deactivateError(team, meId, task.member.id)
      : null;
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await copy.run(reason);
    setBusy(false);
    if (done(result, copy.success)) onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={<RoundIcon icon={copy.icon} tone={copy.tone} />}
      title={copy.title}
      description={copy.description}
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={() => onOpenChange(false)}>
            {blocked ? "Close" : "Keep as is"}
          </button>
          <button
            type="submit"
            form="team-confirm"
            disabled={!!blocked || busy}
            className={copy.tone === "danger" ? dangerButton : primaryButton}
          >
            {copy.confirm}
          </button>
        </>
      }
    >
      <form id="team-confirm" onSubmit={submit} className="space-y-4">
        {blocked ? (
          <BlockedNote>{blocked}</BlockedNote>
        ) : copy.reason ? (
          <ReasonField id="confirm-reason" value={reason} onChange={setReason} />
        ) : (
          <p className="text-sm text-pretty text-muted-foreground">{copy.note}</p>
        )}
      </form>
    </ResponsiveModal>
  );
}

/** Whichever task window is asked for. Keep it mounted while closing so it can animate out. */
export function TeamTaskModal({
  task,
  meId,
  open,
  onOpenChange,
}: {
  task: TeamTask | null;
  meId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!task) return null;
  if (task.kind === "role")
    return (
      <RoleModal
        member={task.member}
        initialRole={task.role}
        meId={meId}
        open={open}
        onOpenChange={onOpenChange}
      />
    );
  return <ConfirmModal task={task} meId={meId} open={open} onOpenChange={onOpenChange} />;
}
