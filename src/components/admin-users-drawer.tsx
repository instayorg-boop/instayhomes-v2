// One person, opened from the Users list in a drawer (side panel on desktop, tall bottom drawer
// on phones). Everything the old user page had: contact, access, payments with refunds,
// what they've done on the site, notes and team changes, now in one History timeline.
import {
  AlertTriangle,
  Ban,
  Bookmark,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Flag,
  History as HistoryIcon,
  Mail,
  MoreHorizontal,
  Phone,
  RotateCcw,
  StickyNote,
  Undo2,
  UserRound,
  type AdminIcon,
} from "@/components/admin-icons";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  buttonCls,
  DefinitionList,
  focusRing,
  MoneyPair,
  Notice,
  Row,
  SegmentedControl,
  StatusPill,
  tagCls,
  textareaCls,
  type Tone,
} from "@/components/admin-ui";
import { DetailDrawer } from "@/components/admin-overlay";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import {
  actionLabel,
  iconPill,
  pillInk,
  pillSoft,
  reminderText,
  WhatsAppLink,
} from "@/components/admin-users-kit";
import type { UserTask } from "@/components/admin-users-tasks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { formatMoney, planName } from "@/lib/admin-format";
import { useCan, useCurrentAdmin } from "@/lib/admin-team";
import {
  addNote,
  fmtDate,
  fmtShortDate,
  fmtShortDateTime,
  hasStarted,
  methodLabel,
  primaryAction,
  sourceLabel,
  statusLabel,
  telUrl,
  useAdminDb,
  userHistory,
  userStatus,
  userTotals,
  type AdminDb,
  type AdminUser,
  type HistoryGroup,
  type HistoryItem,
  type UserStatus,
} from "@/lib/admin-users";
import { PLUS_DAYS } from "@/lib/plus";
import { universityById } from "@/lib/universities";
import { cn } from "@/lib/utils";

export function UserDrawer({
  userId,
  open,
  onOpenChange,
  onTask,
}: {
  userId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: UserTask) => void;
}) {
  const db = useAdminDb();
  const u = userId ? db.users.find((x) => x.id === userId) : undefined;
  if (!u) {
    return (
      <DetailDrawer
        open={open && Boolean(userId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this person"
        icon={<RoundIcon icon={UserRound} />}
      >
        <p className="text-sm text-muted-foreground">
          They may have been removed, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  return (
    <UserDetails
      key={u.id}
      db={db}
      user={u}
      open={open}
      onOpenChange={onOpenChange}
      onTask={onTask}
    />
  );
}

function RoundIcon({ icon: Icon, className }: { icon: AdminIcon; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-soft",
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

function UserDetails({
  db,
  user: u,
  open,
  onOpenChange,
  onTask,
}: {
  db: AdminDb;
  user: AdminUser;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: UserTask) => void;
}) {
  const can = useCan();
  const me = useCurrentAdmin();
  const status = userStatus(db, u.id);
  const uni = universityById(u.universityId);
  const action = primaryAction(status.kind);
  const canAct =
    action === "extend" ? can("users.grant") && Boolean(status.current) : can("users.grant");
  const runAction = () =>
    onTask(action === "extend" ? { kind: "extend", userId: u.id } : { kind: "give", userId: u.id });

  const sub = [u.phone, uni?.short, `Signed up ${fmtShortDate(u.signedUpAt)}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <DetailDrawer open={open} onOpenChange={onOpenChange} title={u.name} description={sub}>
      <div className="divide-y [&>*]:py-4 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
        {/* Status, the quick buttons and what to do next */}
        <div className="space-y-3">
          <StatusPill status={status.kind} label={statusLabel[status.kind]} />
          <div className="flex flex-wrap items-center gap-2">
            <WhatsAppLink phone={u.phone} className="flex-1 md:flex-none" />
            <a href={telUrl(u.phone)} className={cn(pillSoft, "flex-1 md:flex-none")}>
              <Phone className="size-4" aria-hidden /> Call
            </a>
            {/* The Next step box right below carries this action, so it is only shown here when that box can't. */}
            {action && canAct && status.kind === "payment-failed" && !status.lastFailed && (
              <button type="button" onClick={runAction} className={pillInk}>
                {action === "extend" ? (
                  <CalendarPlus className="size-4" aria-hidden />
                ) : action === "renew" ? (
                  <RotateCcw className="size-4" aria-hidden />
                ) : (
                  <Check className="size-4" aria-hidden />
                )}
                {actionLabel[action]}
              </button>
            )}
            <MoreMenu user={u} status={status} onTask={onTask} skip={action} />
          </div>
          <NextStep
            user={u}
            status={status}
            from={me.name}
            onTask={can("users.grant") ? onTask : null}
          />
        </div>

        <Access db={db} userId={u.id} status={status} />

        <Section title="Details">
          <DefinitionList>
            <Row label="Phone">
              <a
                href={telUrl(u.phone)}
                className={cn("rounded-sm underline-offset-4 hover:underline", focusRing)}
              >
                {u.phone}
              </a>
            </Row>
            <Row label="Email">
              <a
                href={`mailto:${u.email}`}
                className={cn("break-all rounded-sm underline-offset-4 hover:underline", focusRing)}
              >
                {u.email}
              </a>
            </Row>
            {uni && <Row label="University">{`${uni.name}, ${uni.city}`}</Row>}
            <Row label="Paid in total">
              <MoneyPair
                zmw={userTotals(db, u.id).ZMW}
                usd={userTotals(db, u.id).USD}
                empty="Nothing yet"
              />
            </Row>
          </DefinitionList>
        </Section>

        <Section title="Came from">
          <DefinitionList>
            <Row label="Source">{sourceLabel[u.source]}</Row>
            {u.sourceDetail && <Row label="Campaign">{u.sourceDetail}</Row>}
            {u.promoCode && (
              <Row label="Promo code">
                <Link
                  to="/admin/promos/$code"
                  params={{ code: u.promoCode }}
                  className={cn(tagCls, "font-mono text-foreground hover:underline", focusRing)}
                >
                  {u.promoCode}
                </Link>
              </Row>
            )}
          </DefinitionList>
        </Section>

        <History
          db={db}
          user={u}
          onRefund={
            can("users.manage") ? (paymentId) => onTask({ kind: "refund", paymentId }) : null
          }
          canNote={can("users.grant")}
        />
      </div>
    </DetailDrawer>
  );
}

function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="type-subtitle">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/* ── More menu ── */

function MoreMenu({
  user: u,
  status,
  onTask,
  skip,
}: {
  user: AdminUser;
  status: UserStatus;
  onTask: (t: UserTask) => void;
  skip: string | null;
}) {
  const can = useCan();
  const copy = (text: string, what: string) => {
    void navigator.clipboard?.writeText(text).then(
      () => toast.success(`${what} copied`),
      () => toast.error("Couldn't copy"),
    );
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`More for ${u.name}`} className={cn(iconPill, "border")}>
        <MoreHorizontal className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        {can("users.grant") && skip !== "give" && skip !== "renew" && (
          <MenuItem icon={Check} onSelect={() => onTask({ kind: "give", userId: u.id })}>
            Give access
          </MenuItem>
        )}
        {can("users.grant") && status.current && skip !== "extend" && (
          <MenuItem icon={CalendarPlus} onSelect={() => onTask({ kind: "extend", userId: u.id })}>
            Extend access
          </MenuItem>
        )}
        <MenuItem icon={Copy} onSelect={() => copy(u.phone, "Phone number")}>
          Copy phone number
        </MenuItem>
        <MenuItem
          icon={Mail}
          onSelect={() => {
            window.location.href = `mailto:${u.email}`;
          }}
        >
          Send an email
        </MenuItem>
        {can("users.manage") && status.current && (
          <>
            <DropdownMenuSeparator />
            <MenuItem icon={Ban} danger onSelect={() => onTask({ kind: "end", userId: u.id })}>
              Revoke access
            </MenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MenuItem({
  icon: Icon,
  children,
  onSelect,
  danger,
}: {
  icon: AdminIcon;
  children: ReactNode;
  onSelect: () => void;
  danger?: boolean;
}) {
  return (
    <DropdownMenuItem
      onSelect={onSelect}
      className={cn(
        "min-h-9 gap-2.5 px-2.5 text-sm",
        danger && "text-destructive focus:bg-destructive/10 focus:text-destructive",
      )}
    >
      <Icon className="size-4" aria-hidden /> {children}
    </DropdownMenuItem>
  );
}

/* ── Next step ── */

function NextStep({
  user: u,
  status,
  from,
  onTask,
}: {
  user: AdminUser;
  status: UserStatus;
  from: string;
  onTask: ((t: UserTask) => void) | null;
}) {
  const text = reminderText(u, status, from);
  const first = u.name.split(" ")[0];
  let tone: Tone = "neutral";
  let icon: AdminIcon = CreditCard;
  let title: string;
  let body: ReactNode;
  let remind = "Send a message";
  let act: { label: string; task: UserTask } | null = null;

  if (status.kind === "payment-failed" && status.lastFailed) {
    const f = status.lastFailed;
    tone = "danger";
    icon = AlertTriangle;
    title = "Their payment didn't go through";
    body = (
      <>
        {first} tried to pay <b className="font-medium">{formatMoney(f.amount, f.currency)}</b> for{" "}
        {planName(f.plan)} on {fmtShortDate(f.createdAt)}
        {f.failureReason ? <>: {f.failureReason.toLowerCase()}.</> : "."} They wanted to pay, so a
        quick message usually helps.
      </>
    );
    remind = "Send payment reminder";
    act = { label: "They paid another way", task: { kind: "give", userId: u.id } };
  } else if (status.kind === "expiring" && status.current) {
    tone = "warning";
    icon = Clock;
    title = `${status.daysLeft} day${status.daysLeft === 1 ? "" : "s"} of access left`;
    body = (
      <>
        Access ends {fmtDate(status.current.endsAt)}. Ask if they've found a place, or add days if a
        landlord let them down.
      </>
    );
    remind = "Remind them to renew";
    act = { label: "Extend", task: { kind: "extend", userId: u.id } };
  } else if (status.kind === "expired") {
    icon = RotateCcw;
    title = "Their access has ended";
    body = (
      <>
        A reminder about renewing could bring {first} back. If they pay you directly, renew it here.
      </>
    );
    remind = "Remind them to renew";
    act = { label: "Renew", task: { kind: "give", userId: u.id } };
  } else if (status.kind === "signed-up") {
    title = "Signed up but hasn't tried to pay";
    body = (
      <>A friendly message can help. If they pay by mobile money or cash, give them access here.</>
    );
    remind = "Send a nudge";
    act = { label: "Give access", task: { kind: "give", userId: u.id } };
  } else {
    tone = "success";
    icon = CheckCircle2;
    title = "All good";
    body = (
      <>
        {first} has access until {status.current ? fmtDate(status.current.endsAt) : "—"}. Nothing to
        do for now.
      </>
    );
  }
  const Icon = icon;
  const showButtons = status.kind !== "active";

  return (
    <section aria-label="Next step">
      <Notice tone={tone} className="items-start py-3">
        <div className="flex items-start gap-3">
          <Icon className="mt-0.5 size-4 shrink-0 text-foreground/70" aria-hidden />
          <div className="min-w-0">
            <h3 className="type-subtitle text-foreground">{title}</h3>
            <p className="mt-1 text-pretty text-foreground/80">{body}</p>
            {showButtons && (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <WhatsAppLink phone={u.phone} text={text}>
                  {remind}
                </WhatsAppLink>
                {act && onTask && (
                  <button type="button" onClick={() => onTask(act.task)} className={pillSoft}>
                    {act.label}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </Notice>
    </section>
  );
}

/* ── Access ── */

function Access({ db, userId, status }: { db: AdminDb; userId: string; status: UserStatus }) {
  const s = status.current;
  if (!s) {
    const last = db.subscriptions
      .filter((x) => x.userId === userId)
      .sort((a, b) => b.endsAt.localeCompare(a.endsAt))[0];
    const ended = last
      ? last.endedAt && last.endedAt < last.endsAt
        ? last.endedAt
        : last.endsAt
      : null;
    return (
      <Section title="Access">
        <p className="text-sm text-muted-foreground">
          {last && ended ? (
            <>
              No access now. {planName(last.plan)} ended {fmtShortDate(ended)}
              {last.endedAt ? " (ended early)" : ""}.
            </>
          ) : (
            "No access yet."
          )}
        </p>
      </Section>
    );
  }
  const started = hasStarted(s);
  const used = Math.min(PLUS_DAYS, Math.max(0, PLUS_DAYS - status.daysLeft));
  const pct = started ? Math.round((used / PLUS_DAYS) * 100) : 0;
  return (
    <Section
      title="Access"
      action={<span className="text-[13px] font-medium">{planName(s.plan)}</span>}
    >
      <div className="rounded-xl border p-3">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium tabular-nums">
            {started
              ? `${status.daysLeft} day${status.daysLeft === 1 ? "" : "s"} left`
              : `Starts ${fmtShortDate(s.startsAt)}`}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {fmtShortDate(s.startsAt)} – {fmtShortDate(s.endsAt)}
          </span>
        </div>
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-subtle"
          role="progressbar"
          aria-label="Days of access used"
          aria-valuemin={0}
          aria-valuemax={PLUS_DAYS}
          aria-valuenow={used}
        >
          <div
            className={cn(
              "h-full rounded-full",
              status.kind === "expiring" ? "bg-warning" : "bg-success",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </Section>
  );
}

/* ── History ── */

const groups: { id: "all" | HistoryGroup; label: string }[] = [
  { id: "all", label: "All" },
  { id: "payments", label: "Payments" },
  { id: "homes", label: "Homes" },
  { id: "team", label: "Team and notes" },
];

function History({
  db,
  user: u,
  onRefund,
  canNote,
}: {
  db: AdminDb;
  user: AdminUser;
  onRefund: ((paymentId: string) => void) | null;
  canNote: boolean;
}) {
  const log = useAuditLog();
  const [filter, setFilter] = useState<"all" | HistoryGroup>("all");
  const items = userHistory(db, entriesFor(log, "users", u.id), u.id);
  const shown = filter === "all" ? items : items.filter((i) => i.group === filter);
  return (
    <Section title="History">
      {canNote && <NoteComposer userId={u.id} />}
      <SegmentedControl
        label="Show"
        value={filter}
        onChange={setFilter}
        className="my-4"
        items={groups.map((g) => ({
          id: g.id,
          label: (
            <>
              {g.label}{" "}
              <span className="ml-0.5 tabular-nums text-muted-foreground">
                {g.id === "all" ? items.length : items.filter((i) => i.group === g.id).length}
              </span>
            </>
          ),
        }))}
      />
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing here yet.</p>
      ) : (
        <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-border">
          {shown.map((item) => (
            <HistoryRow key={item.id} item={item} onRefund={onRefund} />
          ))}
        </ol>
      )}
    </Section>
  );
}

function HistoryRow({
  item,
  onRefund,
}: {
  item: HistoryItem;
  onRefund: ((paymentId: string) => void) | null;
}) {
  let icon: AdminIcon | typeof WhatsAppIcon = HistoryIcon;
  let iconCls = "bg-subtle text-soft";
  let title: ReactNode;
  let detail: ReactNode = null;
  let meta: string = fmtShortDateTime(item.at);
  let action: ReactNode = null;

  if (item.type === "payment") {
    const p = item.payment;
    const how = `${methodLabel[p.method]} · ${p.channel === "manual" ? `manual${p.recordedBy ? `, recorded by ${p.recordedBy}` : ""}` : "online"}`;
    if (p.status === "succeeded") {
      icon = CreditCard;
      iconCls = "bg-emerald-50 text-emerald-800";
      title = (
        <>
          Paid <b className="font-medium">{formatMoney(p.amount, p.currency)}</b> for{" "}
          {planName(p.plan)}
          {p.refundedAt && (
            <span className="ml-2 align-middle">
              <StatusPill status="refunded" label="Refunded" dot={false} />
            </span>
          )}
        </>
      );
      detail = [how, p.promoCode && `code ${p.promoCode}`].filter(Boolean).join(" · ");
      if (p.reference)
        detail = (
          <>
            {detail}
            <span className="block font-mono text-xs">Ref {p.reference}</span>
          </>
        );
      if (onRefund && !p.refundedAt) {
        action = (
          <button
            type="button"
            onClick={() => onRefund(p.id)}
            className={buttonCls("destructive", "sm")}
          >
            <Undo2 className="size-4" aria-hidden /> Refund
          </button>
        );
      }
    } else {
      icon = AlertTriangle;
      iconCls = "bg-red-50 text-red-700";
      title = (
        <>
          {p.status === "abandoned" ? "Didn't finish paying" : "Payment failed"}:{" "}
          <b className="font-medium">{formatMoney(p.amount, p.currency)}</b> for {planName(p.plan)}
        </>
      );
      detail = [p.failureReason, methodLabel[p.method], p.promoCode && `code ${p.promoCode}`]
        .filter(Boolean)
        .join(" · ");
      if (p.reference)
        detail = (
          <>
            {detail}
            <span className="block font-mono text-xs">Ref {p.reference}</span>
          </>
        );
    }
  } else if (item.type === "refund") {
    const p = item.payment;
    icon = Undo2;
    title = (
      <>
        Refunded <b className="font-medium">{formatMoney(p.amount, p.currency)}</b>
      </>
    );
    detail = p.refundReason;
    meta = `${meta} · ${p.refundedBy ?? "Team"}`;
  } else if (item.type === "contact") {
    icon = WhatsAppIcon;
    title = (
      <>
        Contacted the landlord of <b className="font-medium">{item.activity.homeName}</b>
      </>
    );
  } else if (item.type === "save") {
    icon = Bookmark;
    title = (
      <>
        Saved <b className="font-medium">{item.activity.homeName}</b>
      </>
    );
  } else if (item.type === "report") {
    icon = Flag;
    iconCls = "bg-amber-50 text-amber-800";
    title = (
      <>
        Reported <b className="font-medium">{item.activity.homeName}</b>
      </>
    );
    detail = item.activity.detail && `“${item.activity.detail}”`;
  } else if (item.type === "note") {
    icon = StickyNote;
    iconCls = "bg-tint text-primary";
    title = <span className="whitespace-pre-wrap">{item.note.body}</span>;
    meta = `Note by ${item.note.by} · ${meta}`;
  } else if (item.type === "change") {
    title = item.summary;
    detail = item.reason && `Reason: ${item.reason}`;
    meta = `${item.by} · ${meta}`;
  }
  const Icon = icon;
  return (
    <li className="relative flex gap-3">
      <span
        className={cn(
          "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-background",
          iconCls,
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-pretty text-sm">{title}</p>
          {action && <div className="-mt-1 shrink-0">{action}</div>}
        </div>
        {detail && (
          <div className="mt-0.5 text-pretty text-[13px] text-muted-foreground">{detail}</div>
        )}
        <p className="mt-0.5 text-xs text-muted-foreground">{meta}</p>
      </div>
    </li>
  );
}

function NoteComposer({ userId }: { userId: string }) {
  const [body, setBody] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    addNote(userId, body);
    setBody("");
    toast.success("Note added");
  };
  return (
    <form onSubmit={submit}>
      <label htmlFor={`note-${userId}`} className="sr-only">
        New note
      </label>
      <textarea
        id={`note-${userId}`}
        rows={2}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Add a note for the team, e.g. Called on Monday, will pay Friday"
        className={cn(textareaCls, "min-h-16")}
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">Only the team sees notes.</span>
        <button type="submit" disabled={!body.trim()} className={pillInk}>
          Add note
        </button>
      </div>
    </form>
  );
}
