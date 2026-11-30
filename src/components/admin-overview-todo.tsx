// "Needs you" on the Overview: the people and things to act on right now, each with its action
// next to it (WhatsApp reminder, extend, look at a report, confirm a listing), so most follow-ups
// happen without leaving the page. Only groups with something in them are shown.
import { CalendarPlus, Check, CircleCheck, ChevronRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { toast } from "sonner";
import { StatusPill } from "@/components/admin-ui";
import { pillSoft, reminderText, ring, WhatsAppLink } from "@/components/admin-users-kit";
import type { UserTask } from "@/components/admin-users-tasks";
import { formatMoney, planName } from "@/lib/admin-sample";
import { confirmUpToDate, daysSinceUpdate, isStale, type ListingDb } from "@/lib/admin-listings";
import { kindLabel, problemOf, type ReportsDb } from "@/lib/admin-reports";
import { fmtDate, fmtShortDate, userStatus, type AdminDb } from "@/lib/admin-users";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const ease = [0.23, 1, 0.32, 1] as const;

type Can = (p: "users.view" | "users.grant" | "reports" | "listings") => boolean;
type Item = { key: string; title: ReactNode; detail: ReactNode; actions: ReactNode };
type Group = { key: string; title: string; hint: string; urgent: boolean; items: Item[]; all: LinkProps; allLabel: string };

export function NeedsYou({ db, reports, listings, can, me, onUserTask }: {
  db: AdminDb; reports: ReportsDb; listings: ListingDb; can: Can; me: string; onUserTask: (t: UserTask) => void;
}) {
  const groups: Group[] = [];
  const people = db.users.map((u) => ({ u, s: userStatus(db, u.id) }));
  const nameLink = (id: string, name: string) => (
    <Link to="/admin/users" search={{ user: id }} className={cn("rounded-sm underline-offset-4 hover:underline", ring)}>{name}</Link>
  );

  if (can("users.view")) {
    const failed = people.filter((p) => p.s.kind === "payment-failed").sort((a, b) => (b.s.lastFailed?.createdAt ?? "").localeCompare(a.s.lastFailed?.createdAt ?? ""));
    if (failed.length) {
      groups.push({
        key: "failed", title: "Payments that didn't go through", hint: "They wanted to pay. A quick message usually helps.", urgent: true,
        all: { to: "/admin/users", search: { status: "payment-failed" } }, allLabel: "See everyone",
        items: failed.map(({ u, s }) => ({
          key: u.id,
          title: nameLink(u.id, u.name),
          detail: s.lastFailed ? <>{formatMoney(s.lastFailed.amount, s.lastFailed.currency)} for {planName(s.lastFailed.plan)} · {s.lastFailed.failureReason ?? "failed"} · {fmtShortDate(s.lastFailed.createdAt)}</> : "Payment failed",
          actions: (
            <>
              <WhatsAppLink phone={u.phone} text={reminderText(u, s, me)}>Remind</WhatsAppLink>
              {can("users.grant") && <button type="button" onClick={() => onUserTask({ kind: "give", userId: u.id })} className={pillSoft}><Check className="size-4" aria-hidden /> Paid another way</button>}
            </>
          ),
        })),
      });
    }
    const ending = people.filter((p) => p.s.kind === "expiring").sort((a, b) => a.s.daysLeft - b.s.daysLeft);
    if (ending.length) {
      groups.push({
        key: "ending", title: "Access ending this week", hint: "A good moment for a renewal reminder.", urgent: false,
        all: { to: "/admin/users", search: { status: "expiring" } }, allLabel: "See everyone",
        items: ending.map(({ u, s }) => ({
          key: u.id,
          title: nameLink(u.id, u.name),
          detail: <>{s.daysLeft} day{s.daysLeft === 1 ? "" : "s"} left · ends {s.current ? fmtDate(s.current.endsAt) : "soon"}</>,
          actions: (
            <>
              <WhatsAppLink phone={u.phone} text={reminderText(u, s, me)}>Remind</WhatsAppLink>
              {can("users.grant") && <button type="button" onClick={() => onUserTask({ kind: "extend", userId: u.id })} className={pillSoft}><CalendarPlus className="size-4" aria-hidden /> Extend</button>}
            </>
          ),
        })),
      });
    }
  }

  if (can("reports")) {
    const open = reports.reports.filter((r) => r.status === "open").sort((a, b) => Number(b.kind === "claim") - Number(a.kind === "claim") || b.createdAt.localeCompare(a.createdAt));
    if (open.length) {
      const claims = open.filter((r) => r.kind === "claim").length;
      groups.push({
        key: "reports", title: "Open reports", hint: claims ? `Including ${claims} Money-back ${claims === 1 ? "claim" : "claims"}. Nobody has started these.` : "Nobody has started these yet.", urgent: claims > 0,
        all: { to: "/admin/reports", search: { status: "open" } }, allLabel: "See all reports",
        items: open.map((r) => ({
          key: r.id,
          title: <Link to="/admin/reports" search={{ report: r.id }} className={cn("rounded-sm underline-offset-4 hover:underline", ring)}>{r.homeName}</Link>,
          detail: <>{problemOf(r)} · {kindLabel[r.kind]} · {fmtShortDate(r.createdAt)}</>,
          actions: <Link to="/admin/reports" search={{ report: r.id }} className={pillSoft}>Look at it</Link>,
        })),
      });
    }
  }

  if (can("listings")) {
    const stale = listings.listings.filter((l) => l.status === "live" && isStale(l)).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    if (stale.length) {
      groups.push({
        key: "stale", title: "Listings to check", hint: "Live, but not checked with the landlord for a month or more.", urgent: false,
        all: { to: "/admin/listings" }, allLabel: "See listings",
        items: stale.map((l) => ({
          key: l.id,
          title: <Link to="/admin/listings/$id" params={{ id: l.id }} className={cn("rounded-sm underline-offset-4 hover:underline", ring)}>{l.title}</Link>,
          detail: <>{l.area} · last checked {daysSinceUpdate(l)} days ago</>,
          actions: (
            <button type="button" onClick={() => { confirmUpToDate(l.id); toast.success(`${l.title} marked as checked today`); }} className={pillSoft}>
              <Check className="size-4" aria-hidden /> Still correct
            </button>
          ),
        })),
      });
    }
  }

  if (groups.length === 0) {
    return (
      <div className="flex min-h-16 items-center gap-4 rounded-3xl border px-5 py-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CircleCheck className="size-[18px]" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">All caught up</span>
          <span className="block text-pretty text-sm text-muted-foreground">No failed payments, access ending, open reports or listings to check.</span>
        </span>
      </div>
    );
  }
  return (
    <div className={cn("grid items-start gap-4", groups.length > 1 && "lg:grid-cols-2")}>
      {groups.map((g) => <GroupCard key={g.key} group={g} />)}
    </div>
  );
}

function GroupCard({ group: g }: { group: Group }) {
  const reduce = useReducedMotion();
  // Phones show fewer per group, so the page stays short.
  const shown = g.items.slice(0, useIsMobile() ? 2 : 3);
  const more = g.items.length - shown.length;
  return (
    <section aria-labelledby={`needs-${g.key}`} className="min-w-0 rounded-3xl border bg-card">
      <header className="flex items-start gap-3 px-5 pb-3 pt-5">
        <div className="min-w-0 flex-1">
          <h3 id={`needs-${g.key}`} className="flex flex-wrap items-center gap-2 text-[17px] font-medium tracking-[-0.03em]">
            {g.title}
            <StatusPill status={g.urgent ? "danger" : "warning"} label={String(g.items.length)} className="tabular-nums" />
          </h3>
          <p className="mt-0.5 text-pretty text-[13px] text-muted-foreground">{g.hint}</p>
        </div>
      </header>
      <ul className="divide-y border-t">
        <AnimatePresence initial={false}>
          {shown.map((item) => (
            <motion.li
              key={item.key}
              layout={reduce ? false : "position"}
              exit={reduce ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, x: 12, transition: { duration: 0.16, ease } }}
              className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{item.title}</p>
                <p className="truncate text-[13px] text-muted-foreground">{item.detail}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{item.actions}</div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <Link {...g.all} className={cn("group flex min-h-12 items-center justify-between gap-2 rounded-b-3xl border-t px-5 text-sm font-semibold transition-colors duration-150 hover:bg-muted/60", ring)}>
        {more > 0 ? `${more} more · ${g.allLabel.toLowerCase()}` : g.allLabel}
        <ChevronRight className="size-4 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </section>
  );
}
