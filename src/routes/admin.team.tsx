import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Check, Minus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, Avatar, CellStack, Field, fieldSelectCls, focusRing, Notice, PageHeader, SectionHeader, StatusPill,
  TableCard, Td, Th, THead, Tr, type Tone,
} from "@/components/admin-ui";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  acceptInvite, allPermissions, changeRole, deactivateError, deactivateMember, inviteError, inviteMember, memberName,
  permissionLabel, reactivateMember, resetTeam, roleChangeError, roleLabel, rolePermissions, roles, roleSummary,
  useCurrentAdmin, useTeam, type Role, type TeamMember, type TeamResult,
} from "@/lib/admin-team";
import { fmtDate, fmtDateTime } from "@/lib/admin-users";

export const Route = createFileRoute("/admin/team")({
  head: () => adminHead("Team", "Who's on the team, their roles and what each role can do."),
  component: TeamPage,
});

const statusText: Record<TeamMember["status"], string> = { active: "Active", invited: "Invited", deactivated: "Deactivated" };
const statusTone: Record<TeamMember["status"], Tone> = { active: "success", invited: "info", deactivated: "neutral" };

type Open = null | "invite" | { role: TeamMember } | { deactivate: TeamMember } | { reactivate: TeamMember } | { accept: TeamMember };

function TeamPage() {
  const team = useTeam();
  const me = useCurrentAdmin();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const order: Record<TeamMember["status"], number> = { active: 0, invited: 1, deactivated: 2 };
  const members = [...team.members].sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Team"
        sub={`${team.members.filter((m) => m.status === "active").length} active, ${team.members.filter((m) => m.status === "invited").length} invited`}
        action={<ActionButton onClick={() => setOpen("invite")}><UserPlus className="size-4" aria-hidden /> Invite someone</ActionButton>}
      />

      <TableCard
        label="Team members"
        minWidth={880}
        footer={
          <>
            You can't change your own role or deactivate yourself, and there's always at least one active owner.
            <span className="mt-1 block">
              Sample data. Invites don't send email yet.{" "}
              <button type="button" onClick={resetTeam} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>Reset team</button>
            </span>
          </>
        }
      >
        <THead>
          <Th>Name</Th><Th>Role</Th><Th>Status</Th><Th>Invited</Th><Th>Last active</Th><Th><span className="sr-only">Actions</span></Th>
        </THead>
        <tbody>
          {members.map((m) => {
            const self = m.id === me.id;
            return (
              <Tr key={m.id}>
                <Td>
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={m.name} size="sm" />
                    <CellStack
                      className="max-w-60"
                      primary={<>{m.name}{self && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}</>}
                      secondary={<span title={m.email}>{m.email}</span>}
                    />
                  </div>
                </Td>
                <Td><StatusPill status="outline" label={roleLabel[m.role]} dot={false} /></Td>
                <Td><StatusPill status={statusTone[m.status]} label={statusText[m.status]} /></Td>
                <Td>
                  <span className="whitespace-nowrap tabular-nums">{fmtDate(m.invitedAt)}</span>
                  <span className="block text-xs text-muted-foreground">{m.invitedBy ? `by ${memberName(team, m.invitedBy)}` : "Founder"}</span>
                </Td>
                <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{m.lastActiveAt ? fmtDateTime(m.lastActiveAt) : "Never"}</Td>
                <Td>
                  <div className="flex flex-wrap justify-end gap-2">
                    {m.status === "invited" && <ActionButton size="sm" variant="outline" onClick={() => setOpen({ accept: m })}>Mark invite accepted</ActionButton>}
                    {m.status !== "deactivated" && !self && <ActionButton size="sm" variant="outline" onClick={() => setOpen({ role: m })}>Change role</ActionButton>}
                    {m.status !== "deactivated" && !self && (
                      <ActionButton size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => setOpen({ deactivate: m })}>
                        {m.status === "invited" ? "Cancel invite" : "Deactivate"}
                      </ActionButton>
                    )}
                    {m.status === "deactivated" && <ActionButton size="sm" variant="outline" onClick={() => setOpen({ reactivate: m })}>Reactivate</ActionButton>}
                  </div>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </TableCard>

      <section className="mt-8" aria-labelledby="roles-heading">
        <SectionHeader title={<span id="roles-heading">What each role can do</span>} className="mb-4" />
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((r) => (
            <div key={r} className="rounded-xl border bg-card p-4 shadow-xs">
              <p className="text-sm font-semibold text-foreground">{roleLabel[r]}</p>
              <p className="mt-1 text-sm text-pretty text-muted-foreground">{roleSummary[r]}</p>
              <p className="mt-3 text-xs tabular-nums text-muted-foreground">{rolePermissions[r].length} of {allPermissions.length} permissions</p>
            </div>
          ))}
        </div>
        <TableCard label="Permissions for each role" minWidth={640}>
          <THead>
            <Th>Permission</Th>
            {roles.map((r) => <Th key={r} className="text-center">{roleLabel[r]}</Th>)}
          </THead>
          <tbody>
            {allPermissions.map((p) => (
              <Tr key={p}>
                <Td>{permissionLabel[p]}</Td>
                {roles.map((r) => (
                  <Td key={r} className="text-center">
                    {rolePermissions[r].includes(p) ? (
                      <>
                        <span className="mx-auto flex size-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300">
                          <Check className="size-3.5" aria-hidden />
                        </span>
                        <span className="sr-only">Yes</span>
                      </>
                    ) : (
                      <>
                        <Minus className="mx-auto size-4 text-muted-foreground/60" aria-hidden />
                        <span className="sr-only">No</span>
                      </>
                    )}
                  </Td>
                ))}
              </Tr>
            ))}
          </tbody>
        </TableCard>
      </section>

      <InviteDialog open={open === "invite"} onClose={close} />
      {open && typeof open === "object" && "role" in open && <RoleDialog member={open.role} meId={me.id} onClose={close} />}
      {open && typeof open === "object" && "deactivate" in open && (
        <ConfirmDialog
          title={open.deactivate.status === "invited" ? `Cancel ${open.deactivate.name}'s invite?` : `Deactivate ${open.deactivate.name}?`}
          description={`They won't be able to sign in to the admin. Their past changes stay in the activity log. You can reactivate them later.`}
          blocked={deactivateError(team, me.id, open.deactivate.id)}
          confirm={open.deactivate.status === "invited" ? "Cancel invite" : "Deactivate"}
          destructive
          onClose={close}
          onConfirm={(reason) => done(deactivateMember(open.deactivate.id, reason), `${open.deactivate.name} can no longer sign in`)}
        />
      )}
      {open && typeof open === "object" && "reactivate" in open && (
        <ConfirmDialog
          title={`Reactivate ${open.reactivate.name}?`}
          description={open.reactivate.lastActiveAt ? `They'll be able to sign in again as ${roleLabel[open.reactivate.role]}.` : "They never accepted their invite, so it goes back to waiting."}
          confirm="Reactivate"
          onClose={close}
          onConfirm={(reason) => done(reactivateMember(open.reactivate.id, reason), `${open.reactivate.name} is back`)}
        />
      )}
      {open && typeof open === "object" && "accept" in open && (
        <ConfirmDialog
          title={`Mark ${open.accept.name}'s invite as accepted?`}
          description={`Demo only: there's no email yet. They become active as ${roleLabel[open.accept.role]}.`}
          confirm="Mark accepted"
          noReason
          onClose={close}
          onConfirm={() => done(acceptInvite(open.accept.id), `${open.accept.name} is now active`)}
        />
      )}
    </>
  );
}

/** Shows the result and returns whether it worked. */
function done(result: TeamResult, message: string) {
  if (result.ok) toast.success(message);
  else toast.error(result.error);
  return result.ok;
}

function FormError({ children }: { children: string }) {
  return <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{children}</span></Notice>;
}

function InviteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const team = useTeam();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("support");
  const [error, setError] = useState("");
  const finish = () => { setName(""); setEmail(""); setRole("support"); setError(""); onClose(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err = inviteError(team, { name, email, role });
    if (err) return setError(err);
    const result = inviteMember({ name, email, role });
    if (!result.ok) return setError(result.error);
    toast.success(`Invited ${result.member.name} as ${roleLabel[role]}`);
    finish();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) finish(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite someone to the team</DialogTitle>
          <DialogDescription>They'll get an email to set up their sign-in (not sent yet in this demo).</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name" id="inv-name"><Input id="inv-name" value={name} onChange={(e) => setName(e.target.value)} className="h-10" /></Field>
          <Field label="Email" id="inv-email"><Input id="inv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" placeholder="name@instayhomes.com" /></Field>
          <Field label="Role" id="inv-role" hint={roleSummary[role]}>
            <select id="inv-role" className={fieldSelectCls} value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {roles.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
            </select>
          </Field>
          {error && <FormError>{error}</FormError>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={finish}>Cancel</ActionButton>
            <ActionButton type="submit">Send invite</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RoleDialog({ member, meId, onClose }: { member: TeamMember; meId: string; onClose: () => void }) {
  const team = useTeam();
  const [role, setRole] = useState<Role>(member.role);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err = roleChangeError(team, meId, member.id, role);
    if (err) return setError(err);
    if (done(changeRole(member.id, role, reason), `${member.name} is now ${roleLabel[role]}`)) onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change {member.name}'s role</DialogTitle>
          <DialogDescription>Currently {roleLabel[member.role]}. The change takes effect straight away.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="New role" id="role-new" hint={roleSummary[role]}>
            <select id="role-new" className={fieldSelectCls} value={role} onChange={(e) => { setRole(e.target.value as Role); setError(""); }}>
              {roles.map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
            </select>
          </Field>
          <Field label="Reason (optional)" id="role-reason">
            <Textarea id="role-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
          </Field>
          {error && <FormError>{error}</FormError>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={onClose}>Cancel</ActionButton>
            <ActionButton type="submit" disabled={role === member.role}>Change role</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ConfirmDialog({ title, description, confirm, destructive, blocked, noReason, onClose, onConfirm }: {
  title: string; description: string; confirm: string; destructive?: boolean; blocked?: string | null; noReason?: boolean;
  onClose: () => void; onConfirm: (reason: string) => boolean;
}) {
  const [reason, setReason] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (onConfirm(reason)) onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {blocked ? <FormError>{blocked}</FormError> : !noReason && (
            <Field label="Reason (optional)" id="cd-reason">
              <Textarea id="cd-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
            </Field>
          )}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={onClose}>Cancel</ActionButton>
            <ActionButton type="submit" variant={destructive ? "destructive" : "default"} disabled={!!blocked}>{confirm}</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
