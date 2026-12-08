import { useState, type ReactNode } from "react";
import { createFileRoute, Link, type LinkProps } from "@tanstack/react-router";
import { ChevronRight, CircleCheck, LayoutDashboard, Route as RouteIcon } from "lucide-react";
import {
  adminHead,
  BarChart,
  boxCls,
  EmptyState,
  PageHeader,
  PageSection,
  pillLink,
  rowLinkCls,
  SegmentedControl,
  ShareBar,
  StatCell,
  StatStrip,
} from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/admin-format";
import { isStale, useListingDb } from "@/lib/admin-listings";
import { addDays, sourceLabel, useAdminDb, userStatus, type AdminDb } from "@/lib/admin-users";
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

const greeting = (hour: number) =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
const shortDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const daysIn = (r: { from: string; to: string }) =>
  Math.round((Date.parse(r.to) - Date.parse(r.from)) / DAY) + 1;
const prevMonth = (month: string) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
};

/* ── Period ── */

type PeriodId = "month" | "last" | "90" | "custom";
type Period = {
  range: { from: string; to: string };
  prev: { from: string; to: string };
  title: string;
  vs: string;
};

const periods: { id: PeriodId; label: string }[] = [
  { id: "month", label: "This month" },
  { id: "last", label: "Last month" },
  { id: "90", label: "90 days" },
  { id: "custom", label: "Custom" },
];

function periodFor(id: PeriodId, custom: { from: string; to: string }): Period {
  const thisMonth = TODAY.slice(0, 7);
  const full = (m: string) => monthRange(m) as { from: string; to: string };
  if (id === "month") {
    return {
      range: { from: `${thisMonth}-01`, to: TODAY },
      prev: full(prevMonth(thisMonth)),
      title: `${monthName(thisMonth)} so far`,
      vs: `vs ${monthName(prevMonth(thisMonth))}`,
    };
  }
  if (id === "last") {
    const m = prevMonth(thisMonth);
    return {
      range: full(m),
      prev: full(prevMonth(m)),
      title: monthName(m),
      vs: `vs ${monthName(prevMonth(m))}`,
    };
  }
  const range =
    id === "90"
      ? { from: addDays(TODAY, -89), to: TODAY }
      : custom.from <= custom.to
        ? custom
        : { from: custom.to, to: custom.from };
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
  new Set(
    db.subscriptions
      .filter(
        (s) => s.startsAt <= day && s.endsAt > day && (!s.endedAt || s.endedAt.slice(0, 10) > day),
      )
      .map((s) => s.userId),
  ).size;

/** "+K1,180 vs October": green when up, red when down. */
function Change({
  now,
  before,
  vs,
  format = String,
}: {
  now: number;
  before: number;
  vs: string;
  format?: (n: number) => string;
}) {
  const d = now - before;
  if (d === 0) return <>Same as {vs.replace(/^vs /, "")}</>;
  return (
    <>
      <span
        className={cn(
          "font-semibold tabular-nums",
          d > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400",
        )}
      >
        {d > 0 ? "+" : "−"}
        {format(Math.abs(d))}
      </span>{" "}
      {vs}
    </>
  );
}

/* ── Where paying users came from ── */

type Origin = {
  key: string;
  label: string;
  tag: string;
  people: Set<string>;
  zmw: number;
  linkProps?: LinkProps;
};

function origins(db: AdminDb, campaigns: Campaign[], range: Range) {
  const byId = new Map(db.users.map((u) => [u.id, u]));
  const linkOf = (userId: string) => {
    const u = byId.get(userId);
    return u
      ? (campaigns.find((c) => c.source === u.source && c.name === u.sourceDetail) ?? null)
      : null;
  };
  const rows = new Map<string, Origin & { linked: number }>();
  // Kwacha only: dollars are never added to kwacha, and Money in already shows them.
  for (const p of db.payments.filter(
    (x) => isRevenue(x) && x.currency === "ZMW" && inRange(x.createdAt, range),
  )) {
    const code = p.promoCode ?? byId.get(p.userId)?.promoCode ?? null;
    const link = linkOf(p.userId);
    const key = code ? `code:${code}` : link ? `link:${link.id}` : "direct";
    const row =
      rows.get(key) ??
      (code
        ? {
            key,
            label: code,
            tag: "Promo code",
            linkProps: { to: "/admin/promos/$code", params: { code } },
          }
        : link
          ? {
              key,
              label: link.name,
              tag: `${sourceLabel[link.source]} link`,
              linkProps: { to: "/admin/traffic/$id", params: { id: link.source } },
            }
          : { key, label: "Direct", tag: "No code or link" });
    const r = { people: new Set<string>(), zmw: 0, linked: 0, ...row };
    if (!r.people.has(p.userId) && code && link) r.linked++;
    r.people.add(p.userId);
    r.zmw += p.amount;
    rows.set(key, r as Origin & { linked: number });
  }
  // A code whose payers all arrived through a tracked link is a link and a code working together.
  const list = [...rows.values()].map((r) =>
    r.key.startsWith("code:") && r.linked === r.people.size ? { ...r, tag: "Link + code" } : r,
  );
  return { list: list.sort((a, b) => b.zmw - a.zmw) };
}

/* ── Page ── */

type Todo = {
  key: string;
  count: number;
  title: string;
  detail: string;
  urgent?: boolean;
  linkProps: LinkProps;
};

function Overview() {
  const db = useAdminDb();
  const reports = useReportsDb();
  const listingDb = useListingDb();
  const campaigns = useCampaigns();
  const can = useCan();
  const me = useCurrentAdmin();
  const [periodId, setPeriodId] = useState<PeriodId>("month");
  const [custom, setCustom] = useState({ from: `${TODAY.slice(0, 7)}-01`, to: TODAY });
  const { range, prev, title, vs } = periodFor(periodId, custom);

  const users = can("users.view");
  const revenue = can("finance.revenue");

  // Headline numbers for the period, each against the period before.
  const zmwIn = (r: Range) =>
    db.payments
      .filter((p) => isRevenue(p) && p.currency === "ZMW" && inRange(p.createdAt, r))
      .reduce((t, p) => t + p.amount, 0);
  const usdIn = db.payments
    .filter((p) => isRevenue(p) && p.currency === "USD" && inRange(p.createdAt, range))
    .reduce((t, p) => t + p.amount, 0);
  const asOf = range.to < TODAY ? range.to : TODAY;
  const activeNow = activeOn(db, asOf);
  const activeBefore = activeOn(db, range.from);
  const firstPaid = new Map<string, string>();
  for (const p of [...db.payments]
    .filter(isRevenue)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    if (!firstPaid.has(p.userId)) firstPaid.set(p.userId, p.createdAt);
  }
  const newPaying = [...firstPaid.values()].filter((at) => inRange(at, range)).length;
  const signups = db.users.filter((u) => inRange(u.signedUpAt, range));
  const signupsPaid = signups.filter((u) => firstPaid.has(u.id)).length;
  const chats = (r: Range) =>
    db.activity.filter((a) => a.kind === "contact" && inRange(a.at, r)).length;

  const stats = [
    revenue && (
      <StatCell
        key="money"
        label="Money in"
        value={formatMoney(zmwIn(range), "ZMW")}
        hint={
          <>
            <Change
              now={zmwIn(range)}
              before={zmwIn(prev)}
              vs={vs}
              format={(n) => formatMoney(n, "ZMW")}
            />
            {usdIn > 0 && ` · plus ${formatMoney(usdIn, "USD")}`}
          </>
        }
        linkProps={{ to: "/admin/finance" }}
      />
    ),
    users && (
      <StatCell
        key="active"
        label="Active subscribers"
        value={activeNow}
        hint={<Change now={activeNow} before={activeBefore} vs={`vs ${shortDay(range.from)}`} />}
        linkProps={{ to: "/admin/users", search: { status: "active" } }}
      />
    ),
    users && (
      <StatCell
        key="paying"
        label="New paying users"
        value={newPaying}
        hint={
          signups.length ? (
            <>
              <span className="font-semibold text-foreground">
                {Math.round((signupsPaid / signups.length) * 100)}%
              </span>{" "}
              of {plural(signups.length, "sign-up")} paid
            </>
          ) : (
            "No sign-ups in this period"
          )
        }
        linkProps={{ to: "/admin/users" }}
      />
    ),
    users && (
      <StatCell
        key="chats"
        label="Landlord chats started"
        value={chats(range)}
        hint={<Change now={chats(range)} before={chats(prev)} vs={vs} />}
        linkProps={{ to: "/admin/activity" }}
      />
    ),
  ].filter(Boolean);

  // What needs someone right now, whatever the period.
  const statuses = db.users.map((u) => userStatus(db, u.id));
  const failed = statuses.filter((s) => s.kind === "payment-failed").length;
  const expiring = statuses.filter((s) => s.kind === "expiring").length;
  const openReports = reports.reports.filter((r) => r.status === "open").length;
  const claims = reports.reports.filter((r) => r.kind === "claim" && r.status === "open").length;
  const stale = listingDb.listings.filter((l) => l.status === "live" && isStale(l)).length;
  const todoCandidates: (Todo | false)[] = [
    users &&
      failed > 0 && {
        key: "failed",
        count: failed,
        title: failed === 1 ? "Payment didn't go through" : "Payments didn't go through",
        detail: "They wanted to pay. Get in touch so they can finish.",
        urgent: true,
        linkProps: { to: "/admin/users", search: { status: "payment-failed" } },
      },
    can("reports") &&
      openReports > 0 && {
        key: "reports",
        count: openReports,
        title: openReports === 1 ? "Open report to look at" : "Open reports to look at",
        detail: claims
          ? `Including ${plural(claims, "money-back claim")}`
          : "Nobody has picked these up yet",
        urgent: claims > 0,
        linkProps: { to: "/admin/reports", search: { status: "open" } },
      },
    can("listings") &&
      stale > 0 && {
        key: "stale",
        count: stale,
        title: stale === 1 ? "Live listing needs checking" : "Live listings need checking",
        detail: "Not confirmed with the landlord for a while",
        linkProps: { to: "/admin/listings" },
      },
    users &&
      expiring > 0 && {
        key: "expiring",
        count: expiring,
        title: expiring === 1 ? "Subscription ends this week" : "Subscriptions end this week",
        detail: "A good moment for a renewal reminder",
        linkProps: { to: "/admin/users", search: { status: "expiring" } },
      },
  ];
  const todos = todoCandidates.filter((t): t is Todo => !!t);
  const canTodo = users || can("reports") || can("listings");

  const from = origins(db, campaigns, range);
  const fromMax = Math.max(1, ...from.list.map((r) => r.zmw));

  // Successful payments per week, ending on the period's last day.
  const weekCount = Math.min(13, Math.max(6, Math.ceil(daysIn(range) / 7)));
  const end = Date.parse(range.to) + DAY;
  const weeks = Array.from({ length: weekCount }, (_, i) => {
    const start = end - (weekCount - i) * 7 * DAY;
    const stop = start + 7 * DAY;
    return {
      label: shortDay(new Date(start).toISOString().slice(0, 10)),
      value: db.payments.filter(
        (p) =>
          p.status === "succeeded" &&
          Date.parse(p.createdAt) >= start &&
          Date.parse(p.createdAt) < stop,
      ).length,
    };
  });
  const weekTotal = weeks.reduce((t, w) => t + w.value, 0);

  const anything = stats.length > 0 || canTodo || revenue;
  return (
    <>
      <PageHeader
        eyebrow={
          <p className="text-[15px] text-muted-foreground">
            {greeting(new Date().getHours())}, {me.name.split(" ")[0]}
          </p>
        }
        title={title}
        action={
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <SegmentedControl
              label="Period"
              items={periods}
              value={periodId}
              onChange={setPeriodId}
            />
            {periodId === "custom" && (
              <div className="flex items-center gap-2">
                <Input
                  type="date"
                  value={custom.from}
                  max={TODAY}
                  onChange={(e) =>
                    e.target.value && setCustom((c) => ({ ...c, from: e.target.value }))
                  }
                  className="h-9 w-40 rounded-full"
                  aria-label="From"
                />
                <span className="text-sm text-muted-foreground">to</span>
                <Input
                  type="date"
                  value={custom.to}
                  max={TODAY}
                  onChange={(e) =>
                    e.target.value && setCustom((c) => ({ ...c, to: e.target.value }))
                  }
                  className="h-9 w-40 rounded-full"
                  aria-label="To"
                />
              </div>
            )}
          </div>
        }
      />

      <div className="space-y-10 lg:space-y-12">
        {stats.length > 0 && <StatStrip>{stats}</StatStrip>}

        {(canTodo || revenue) && (
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-8">
            {canTodo && <TodoSection todos={todos} className={revenue ? "" : "lg:col-span-2"} />}
            {revenue && (
              <PageSection
                order={2}
                title="Where paying users came from"
                description="Tracked links and promo codes, by money in."
                action={
                  <Link to="/admin/traffic" className={pillLink}>
                    Traffic sources
                  </Link>
                }
                className={canTodo ? "" : "lg:col-span-2"}
              >
                <div className={cn(boxCls, "overflow-hidden")}>
                  {from.list.length === 0 ? (
                    <EmptyState
                      icon={RouteIcon}
                      title="No payments in this period"
                      className="py-8"
                    />
                  ) : (
                    <ul className="divide-y">
                      {from.list.map((r) => {
                        const bar = (
                          <ShareBar
                            color="brand"
                            label={
                              <span className="flex min-w-0 items-center gap-2">
                                <span className="truncate font-semibold">{r.label}</span>
                                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                                  {r.tag}
                                </span>
                              </span>
                            }
                            value={r.zmw}
                            max={fromMax}
                            display={
                              <span className="flex items-baseline gap-3">
                                <span className="text-xs font-normal text-muted-foreground">
                                  {plural(r.people.size, "person", "people")}
                                </span>
                                <span className="font-semibold">{formatMoney(r.zmw, "ZMW")}</span>
                              </span>
                            }
                          />
                        );
                        return (
                          <li key={r.key}>
                            {r.linkProps ? (
                              <Link
                                {...r.linkProps}
                                className={cn(rowLinkCls, "block min-h-0 py-3.5")}
                              >
                                {bar}
                              </Link>
                            ) : (
                              <div className="px-5 py-3.5">{bar}</div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </PageSection>
            )}
          </div>
        )}

        {users && (
          <PageSection
            order={3}
            title="Payments per week"
            description={`${plural(weekTotal, "successful payment")} in the ${weekCount} weeks to ${shortDay(range.to)}`}
          >
            <div className={cn(boxCls, "p-5 md:p-6")}>
              {weekTotal === 0 ? (
                <EmptyState icon={LayoutDashboard} title="No payments yet" className="py-8" />
              ) : (
                <BarChart
                  label={`Successful payments per week, ${weekCount} weeks to ${shortDay(range.to)}`}
                  data={weeks}
                  highlightLast
                  height={180}
                />
              )}
            </div>
          </PageSection>
        )}

        {!anything && (
          <div className={boxCls}>
            <EmptyState icon={LayoutDashboard} title="Nothing to show for your role">
              Use the menu to get to the pages you work on.
            </EmptyState>
          </div>
        )}
      </div>
    </>
  );
}

/** What needs someone right now. Only lists things above zero, so an empty list means all clear. */
function TodoSection({ todos, className }: { todos: Todo[]; className: string }) {
  return (
    <PageSection
      order={1}
      title="Needs you"
      description={
        todos.length
          ? `${plural(todos.length, "thing")} to deal with, right now`
          : "Right now, whatever the period"
      }
      className={className}
    >
      {todos.length === 0 ? (
        <div className={cn(boxCls, "flex min-h-16 items-center gap-4 px-5 py-4")}>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CircleCheck className="size-[18px]" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-foreground">All caught up</span>
            <span className="block text-sm text-pretty text-muted-foreground">
              No failed payments, open reports or listings to check.
            </span>
          </span>
        </div>
      ) : (
        <ul className={cn(boxCls, "divide-y overflow-hidden")}>
          {todos.map((t) => (
            <li key={t.key}>
              <Link {...t.linkProps} className={rowLinkCls}>
                <TodoCount count={t.count} urgent={t.urgent} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-foreground">{t.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">{t.detail}</span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground transition-[translate] duration-150 ease-out group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageSection>
  );
}

/** The round bubble on a to-do row, carrying the count: red for money or claims at stake, amber otherwise. */
function TodoCount({ count, urgent }: { count: ReactNode; urgent?: boolean | undefined }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold tabular-nums",
        urgent
          ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
          : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
      )}
    >
      {count}
    </span>
  );
}
