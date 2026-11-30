import { useState, type ReactNode } from "react";
import { createFileRoute, Link, type LinkProps } from "@tanstack/react-router";
import { CalendarDays, ChevronDown, ChevronRight } from "lucide-react";
import { adminHead, ShareBar } from "@/components/admin-ui";
import { press, primaryButton, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import { ring } from "@/components/admin-users-kit";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserTasks, type UserTask } from "@/components/admin-users-tasks";
import { PaymentsChart, type WeekBar } from "@/components/admin-overview-chart";
import { NeedsYou } from "@/components/admin-overview-todo";
import { fmtIsoDay, isoToDate, OpsHeader } from "@/components/admin-reports-kit";
import { Calendar } from "@/components/ui/calendar";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatMoney } from "@/lib/admin-sample";
import { useListingDb } from "@/lib/admin-listings";
import { addDays, sourceLabel, useAdminDb, type AdminDb } from "@/lib/admin-users";
import { fmtDay, inRange, isRevenue, monthRange, TODAY, type Range } from "@/lib/admin-finance";
import { useCampaigns, type Campaign } from "@/lib/admin-traffic";
import { useReportsDb } from "@/lib/admin-reports";
import { useCan, useCurrentAdmin } from "@/lib/admin-team";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  head: () => adminHead("Overview", "How Instayhomes is doing this month."),
  component: Overview,
});

const DAY = 24 * 60 * 60 * 1000;

const greeting = (hour: number) => (hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const monthName = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const daysIn = (r: { from: string; to: string }) => Math.round((Date.parse(r.to) - Date.parse(r.from)) / DAY) + 1;
const prevMonth = (month: string) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
};
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* ── Period ── */

type PeriodId = "month" | "last" | "90" | "custom";
type Span = { from: string; to: string };
type Period = { range: Span; prev: Span; title: string; vs: string };

function periodFor(id: PeriodId, custom: Span): Period {
  const thisMonth = TODAY.slice(0, 7);
  const full = (m: string) => monthRange(m) as Span;
  if (id === "month") {
    return { range: { from: `${thisMonth}-01`, to: TODAY }, prev: full(prevMonth(thisMonth)), title: `${monthName(thisMonth)} so far`, vs: `vs ${monthName(prevMonth(thisMonth))}` };
  }
  if (id === "last") {
    const m = prevMonth(thisMonth);
    return { range: full(m), prev: full(prevMonth(m)), title: monthName(m), vs: `vs ${monthName(prevMonth(m))}` };
  }
  const range = id === "90" ? { from: addDays(TODAY, -89), to: TODAY } : custom.from <= custom.to ? custom : { from: custom.to, to: custom.from };
  const n = daysIn(range);
  return {
    range,
    prev: { from: addDays(range.from, -n), to: addDays(range.from, -1) },
    title: id === "90" ? "Last 90 days" : `${shortDay(range.from)} to ${fmtDay(range.to)}`,
    vs: `vs the ${n === 1 ? "day" : `${n} days`} before`,
  };
}

/** Distinct people with access on `day` (YYYY-MM-DD). */
const activeOn = (db: AdminDb, day: string) =>
  new Set(db.subscriptions.filter((s) => s.startsAt <= day && s.endsAt > day && (!s.endedAt || s.endedAt.slice(0, 10) > day)).map((s) => s.userId)).size;

/** "+K1,180 vs October": green when up, red when down. */
function Change({ now, before, vs, format = String }: { now: number; before: number; vs: string; format?: (n: number) => string }) {
  const d = now - before;
  if (d === 0) return <>Same as {vs.replace(/^vs /, "")}</>;
  return (
    <>
      <span className={cn("font-semibold tabular-nums", d > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
        {d > 0 ? "+" : "−"}
        {format(Math.abs(d))}
      </span>{" "}
      {vs}
    </>
  );
}

/* ── Where paying users came from ── */

type Origin = { key: string; label: string; tag: string; people: Set<string>; zmw: number; linkProps?: LinkProps };

function origins(db: AdminDb, campaigns: Campaign[], range: Range) {
  const byId = new Map(db.users.map((u) => [u.id, u]));
  const linkOf = (userId: string) => {
    const u = byId.get(userId);
    return u ? (campaigns.find((c) => c.source === u.source && c.name === u.sourceDetail) ?? null) : null;
  };
  const rows = new Map<string, Origin & { linked: number }>();
  // Kwacha only: dollars are never added to kwacha, and Money in already shows them.
  for (const p of db.payments.filter((x) => isRevenue(x) && x.currency === "ZMW" && inRange(x.createdAt, range))) {
    const code = p.promoCode ?? byId.get(p.userId)?.promoCode ?? null;
    const link = linkOf(p.userId);
    const key = code ? `code:${code}` : link ? `link:${link.id}` : "direct";
    const row =
      rows.get(key) ??
      (code
        ? { key, label: code, tag: "Promo code", linkProps: { to: "/admin/promos/$code", params: { code } } }
        : link
          ? { key, label: link.name, tag: `${sourceLabel[link.source]} link`, linkProps: { to: "/admin/traffic/$id", params: { id: link.source } } }
          : { key, label: "Direct", tag: "No code or link" });
    const r = { people: new Set<string>(), zmw: 0, linked: 0, ...row };
    if (!r.people.has(p.userId) && code && link) r.linked++;
    r.people.add(p.userId);
    r.zmw += p.amount;
    rows.set(key, r as Origin & { linked: number });
  }
  // A code whose payers all arrived through a tracked link is a link and a code working together.
  const list = [...rows.values()].map((r) => (r.key.startsWith("code:") && r.linked === r.people.size ? { ...r, tag: "Link + code" } : r));
  return list.sort((a, b) => b.zmw - a.zmw);
}

/* ── Page ── */

function Overview() {
  const db = useAdminDb();
  const reports = useReportsDb();
  const listingDb = useListingDb();
  const campaigns = useCampaigns();
  const can = useCan();
  const me = useCurrentAdmin();
  const [periodId, setPeriodId] = useState<PeriodId>("month");
  const [custom, setCustom] = useState<Span>({ from: `${TODAY.slice(0, 7)}-01`, to: TODAY });
  const [customOpen, setCustomOpen] = useState(false);
  const [userTask, setUserTask] = useState<UserTask | null>(null);
  const { range, prev, title, vs } = periodFor(periodId, custom);

  const users = can("users.view");
  const revenue = can("finance.revenue");
  const canTodo = users || can("reports") || can("listings");

  // Headline numbers for the period, each against the period before.
  const zmwIn = (r: Range) => db.payments.filter((p) => isRevenue(p) && p.currency === "ZMW" && inRange(p.createdAt, r)).reduce((t, p) => t + p.amount, 0);
  const usdIn = db.payments.filter((p) => isRevenue(p) && p.currency === "USD" && inRange(p.createdAt, range)).reduce((t, p) => t + p.amount, 0);
  const asOf = range.to < TODAY ? range.to : TODAY;
  const activeNow = activeOn(db, asOf);
  const activeBefore = activeOn(db, range.from);
  const firstPaid = new Map<string, string>();
  for (const p of [...db.payments].filter(isRevenue).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    if (!firstPaid.has(p.userId)) firstPaid.set(p.userId, p.createdAt);
  }
  const newPaying = (r: Range) => [...firstPaid.values()].filter((at) => inRange(at, r)).length;
  const signups = db.users.filter((u) => inRange(u.signedUpAt, range));
  const signupsPaid = signups.filter((u) => firstPaid.has(u.id)).length;
  const chats = (r: Range) => db.activity.filter((a) => a.kind === "contact" && inRange(a.at, r)).length;

  const stats = [
    revenue && {
      key: "money", label: "Money in", value: formatMoney(zmwIn(range), "ZMW"), link: { to: "/admin/finance" } as LinkProps,
      hint: <><Change now={zmwIn(range)} before={zmwIn(prev)} vs={vs} format={(n) => formatMoney(n, "ZMW")} />{usdIn > 0 && ` · plus ${formatMoney(usdIn, "USD")}`}</>,
    },
    users && {
      key: "paying", label: "New paying users", value: newPaying(range), link: { to: "/admin/users" } as LinkProps,
      hint: <>
        <Change now={newPaying(range)} before={newPaying(prev)} vs={vs} />
        {signups.length > 0 && <span className="block">{Math.round((signupsPaid / signups.length) * 100)}% of {plural(signups.length, "sign-up")} paid</span>}
      </>,
    },
    users && {
      key: "active", label: "Have access now", value: activeNow, link: { to: "/admin/users", search: { status: "active" } } as LinkProps,
      hint: <Change now={activeNow} before={activeBefore} vs={`vs ${shortDay(range.from)}`} />,
    },
    users && {
      key: "chats", label: "Landlord chats started", value: chats(range), link: { to: "/admin/activity" } as LinkProps,
      hint: <Change now={chats(range)} before={chats(prev)} vs={vs} />,
    },
  ].filter((s): s is Exclude<typeof s, false> => Boolean(s));

  const from = origins(db, campaigns, range);
  const fromMax = Math.max(1, ...from.map((r) => r.zmw));

  // Payments per week, ending on the period's last day: went through vs didn't.
  const weekCount = Math.min(13, Math.max(6, Math.ceil(daysIn(range) / 7)));
  const end = Date.parse(range.to) + DAY;
  const weeks: WeekBar[] = Array.from({ length: weekCount }, (_, i) => {
    const start = end - (weekCount - i) * 7 * DAY;
    const stop = start + 7 * DAY;
    const inWeek = db.payments.filter((p) => Date.parse(p.createdAt) >= start && Date.parse(p.createdAt) < stop);
    const first = new Date(start).toISOString().slice(0, 10);
    return {
      label: shortDay(first),
      range: `${shortDay(first)} to ${shortDay(new Date(stop - DAY).toISOString().slice(0, 10))}`,
      ok: inWeek.filter((p) => p.status === "succeeded").length,
      failed: inWeek.filter((p) => p.status !== "succeeded").length,
    };
  });
  const okTotal = weeks.reduce((t, w) => t + w.ok, 0);
  const failTotal = weeks.reduce((t, w) => t + w.failed, 0);

  const periodOptions: { value: PeriodId; label: string }[] = [
    { value: "month", label: "This month" },
    { value: "last", label: "Last month" },
    { value: "90", label: "Last 90 days" },
    { value: "custom", label: periodId === "custom" ? title : "Pick dates…" },
  ];
  const pickPeriod = (id: PeriodId) => (id === "custom" ? setCustomOpen(true) : setPeriodId(id));

  return (
    <>
      <OpsHeader
        eyebrow={<p className="mb-1 text-[15px] text-muted-foreground">{greeting(new Date().getHours())}, {me.name.split(" ")[0]}</p>}
        title="Overview"
        sub={canTodo ? "What needs you today, and how things are going." : "How things are going."}
      />

      <div className="space-y-10 md:space-y-12">
        {canTodo && (
          <Block title="Needs you" description="Right now, whatever the period.">
            <NeedsYou db={db} reports={reports} listings={listingDb} can={can} me={me.name} onUserTask={setUserTask} />
          </Block>
        )}

        {(stats.length > 0 || revenue || users) && (
          <Block
            title={title}
            description={`Compared with ${vs.replace(/^vs /, "")}.`}
            action={<PeriodMenu value={periodId} onChange={pickPeriod} options={periodOptions} />}
          >
            <div className="space-y-4">
              {stats.length > 0 && (
                <div className={cn("grid grid-cols-2 gap-3 md:gap-4", stats.length >= 4 ? "lg:grid-cols-4" : stats.length === 3 ? "lg:grid-cols-3" : "")}>
                  {stats.map((s) => (
                    <Link key={s.key} {...s.link} className={cn("group flex min-w-0 flex-col rounded-3xl border bg-card p-4 transition-[background-color,scale] duration-150 ease-out hover:bg-muted/40 active:scale-[0.98] md:p-5", ring)}>
                      <span className="flex items-center justify-between gap-2 text-[13px] font-medium text-muted-foreground">
                        {s.label}
                        <ChevronRight className="size-4 shrink-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100" aria-hidden />
                      </span>
                      <span className="mt-2 text-[26px] font-medium leading-none tracking-[-0.04em] wrap-anywhere md:text-[30px]">{s.value}</span>
                      <span className="mt-2 text-pretty text-xs text-muted-foreground">{s.hint}</span>
                    </Link>
                  ))}
                </div>
              )}

              {(users || revenue) && (
                <div className={cn("grid items-start gap-4", users && revenue && "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]")}>
                  {users && (
                    <section aria-labelledby="ov-payments" className="min-w-0 rounded-3xl border bg-card p-5 md:p-6">
                      <h3 id="ov-payments" className="text-[17px] font-medium tracking-[-0.03em]">Payments per week</h3>
                      <p className="mb-5 mt-0.5 text-[13px] text-muted-foreground">
                        {plural(okTotal, "payment")} went through and {failTotal} didn't, in the {weekCount} weeks to {shortDay(range.to)}
                      </p>
                      <PaymentsChart data={weeks} label={`Payments per week, ${weekCount} weeks to ${shortDay(range.to)}`} />
                    </section>
                  )}
                  {revenue && (
                    <section aria-labelledby="ov-from" className="min-w-0 rounded-3xl border bg-card">
                      <div className="flex items-start justify-between gap-3 px-5 pt-5 md:px-6 md:pt-6">
                        <div className="min-w-0">
                          <h3 id="ov-from" className="text-[17px] font-medium tracking-[-0.03em]">Where paying users came from</h3>
                          <p className="mt-0.5 text-[13px] text-muted-foreground">Promo codes and tracked links, by money in</p>
                        </div>
                      </div>
                      {from.length === 0 ? (
                        <p className="px-5 py-6 text-sm text-muted-foreground md:px-6">No payments in this period.</p>
                      ) : (
                        <ul className="mt-3 pb-2">
                          {from.map((r) => {
                            const bar = (
                              <ShareBar
                                color="brand"
                                label={
                                  <span className="flex min-w-0 items-center gap-2">
                                    <span className="truncate font-semibold">{r.label}</span>
                                    <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">{r.tag}</span>
                                  </span>
                                }
                                value={r.zmw}
                                max={fromMax}
                                display={
                                  <span className="flex items-baseline gap-3">
                                    <span className="text-xs font-normal text-muted-foreground">{plural(r.people.size, "person", "people")}</span>
                                    <span className="font-semibold">{formatMoney(r.zmw, "ZMW")}</span>
                                  </span>
                                }
                              />
                            );
                            return (
                              <li key={r.key}>
                                {r.linkProps ? (
                                  <Link {...r.linkProps} className={cn("block px-5 py-3 transition-colors duration-150 hover:bg-muted/50 md:px-6", ring)}>{bar}</Link>
                                ) : <div className="px-5 py-3 md:px-6">{bar}</div>}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      <Link to="/admin/traffic" className={cn("group flex min-h-12 items-center justify-between rounded-b-3xl border-t px-5 text-sm font-semibold transition-colors duration-150 hover:bg-muted/60 md:px-6", ring)}>
                        Traffic sources
                        <ChevronRight className="size-4 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5" aria-hidden />
                      </Link>
                    </section>
                  )}
                </div>
              )}
            </div>
          </Block>
        )}

        {!canTodo && stats.length === 0 && !revenue && (
          <div className="rounded-3xl border px-5 py-6 text-sm text-muted-foreground">Nothing to show for your role here. Use the menu to get to the pages you work on.</div>
        )}
      </div>

      <CustomRange open={customOpen} onOpenChange={setCustomOpen} value={custom} onApply={(r) => { setCustom(r); setPeriodId("custom"); }} />
      <UserTasks task={userTask} onClose={() => setUserTask(null)} />
    </>
  );
}

/** The period picker: a pill showing the period, opening a small menu. */
function PeriodMenu({ value, onChange, options }: { value: PeriodId; onChange: (v: PeriodId) => void; options: { value: PeriodId; label: string }[] }) {
  const current = options.find((o) => o.value === value)!;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Period: ${current.label}. Change`} className={cn("inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border bg-background px-4 text-[13px] font-medium hover:border-foreground/40 max-md:h-11", press)}>
        <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
        {current.label}
        <ChevronDown className="size-3.5 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56 rounded-2xl border-0 p-1.5 shadow-soft">
        <DropdownMenuLabel className="px-3 text-xs font-medium text-muted-foreground">Period</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as PeriodId)}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value} onSelect={() => { if (o.value === "custom") onChange("custom"); }} className="min-h-10 rounded-xl pl-8 pr-3 text-sm">
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Block({ title, description, action, children }: { title: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-balance text-xl font-medium tracking-[-0.035em] md:text-[22px]">{title}</h2>
          {description && <p className="mt-0.5 text-pretty text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Pick a custom date range: two months side by side on desktop, one on phones. */
function CustomRange({ open, onOpenChange, value, onApply }: { open: boolean; onOpenChange: (o: boolean) => void; value: Span; onApply: (r: Span) => void }) {
  const isMobile = useIsMobile();
  const [from, setFrom] = useState<Date | undefined>(isoToDate(value.from));
  const [to, setTo] = useState<Date | undefined>(isoToDate(value.to));
  const ready = Boolean(from);
  const span = from ? { from: toIso(from), to: toIso(to ?? from) } : null;
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Pick dates"
      description={span ? `${fmtIsoDay(span.from)} to ${fmtIsoDay(span.to)}` : "Tap the first day, then the last."}
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>Cancel</button>
          <button type="button" disabled={!ready} onClick={() => { if (span) { onApply(span); onOpenChange(false); } }} className={primaryButton}>Show these dates</button>
        </>
      }
    >
      <div className="flex justify-center">
        <Calendar
          mode="range"
          numberOfMonths={isMobile ? 1 : 2}
          defaultMonth={isoToDate(addDays(value.to, isMobile ? 0 : -31))}
          selected={{ from, to }}
          onSelect={(r) => { setFrom(r?.from); setTo(r?.to); }}
          disabled={{ after: isoToDate(TODAY) }}
          className="[--cell-size:2.6rem] md:[--cell-size:2.4rem]"
        />
      </div>
    </ResponsiveModal>
  );
}
