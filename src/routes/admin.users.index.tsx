import { useRef, useState } from "react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import {
  CalendarPlus,
  Check,
  Download,
  Eye,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { adminHead, StatusPill } from "@/components/admin-ui";
import { primaryButton, press, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import { UserDrawer, MenuItem } from "@/components/admin-users-drawer";
import {
  ChipMenu,
  iconPill,
  OptionPills,
  reminderText,
  ring,
  WhatsAppLink,
} from "@/components/admin-users-kit";
import { UserTasks, type UserTask } from "@/components/admin-users-tasks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCan, useCurrentAdmin } from "@/lib/admin-team";
import {
  fmtShortDate,
  needsFollowUp,
  resetAdminDb,
  sourceLabel,
  statusLabel,
  todayIso,
  useAdminDb,
  userPlan,
  userStatus,
  usersToCsv,
  type AdminDb,
  type AdminUser,
  type Source,
  type UserStatus,
} from "@/lib/admin-users";
import { plans, type PlanId } from "@/lib/plus";
import { universityById } from "@/lib/universities";
import { cn } from "@/lib/utils";

// Ordered by urgency: the people to follow up come first.
const statusIds = ["all", "payment-failed", "expiring", "signed-up", "active", "expired"] as const;
type TabId = (typeof statusIds)[number];
type Search = { status?: Exclude<TabId, "all">; user?: string };

export const Route = createFileRoute("/admin/users/")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    if (statusIds.includes(s["status"] as TabId) && s["status"] !== "all")
      out.status = s["status"] as Exclude<TabId, "all">;
    if (typeof s["user"] === "string" && s["user"]) out.user = s["user"];
    return out;
  },
  head: () => adminHead("Users", "Everyone who has signed up, and where each person stands."),
  component: Users,
});

const tabs: { id: TabId; label: string; hint?: string }[] = [
  { id: "all", label: "Everyone" },
  {
    id: "payment-failed",
    label: "Payment failed",
    hint: "They wanted to pay. Follow these up first.",
  },
  { id: "expiring", label: "Expiring soon", hint: "7 days or less of access left." },
  { id: "signed-up", label: "Never paid" },
  { id: "active", label: "Active" },
  { id: "expired", label: "Expired" },
];

type Sort = "newest" | "oldest" | "ending" | "name";
const sortOptions: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest sign-ups" },
  { value: "oldest", label: "Oldest sign-ups" },
  { value: "ending", label: "Access ending first" },
  { value: "name", label: "Name A–Z" },
];
const sourceOptions: { value: "all" | Source; label: string }[] = [
  { value: "all", label: "Anywhere" },
  ...(Object.entries(sourceLabel) as [Source, string][]).map(([value, label]) => ({
    value,
    label,
  })),
];
const planOptions: { value: "all" | PlanId | "none"; label: string }[] = [
  { value: "all", label: "Any plan" },
  ...plans.map((p) => ({ value: p.id, label: p.name })),
  { value: "none", label: "No plan yet" },
];

type RowData = {
  u: AdminUser;
  status: UserStatus;
  plan: ReturnType<typeof userPlan>;
  endedOn: string | null;
};

/** When someone's access last stopped (ran out, or was ended early). */
function lastEnd(db: AdminDb, userId: string): string | null {
  const ends = db.subscriptions
    .filter((x) => x.userId === userId)
    .map((x) => (x.endedAt && x.endedAt < x.endsAt ? x.endedAt : x.endsAt));
  return ends.sort().at(-1) ?? null;
}

function Users() {
  const db = useAdminDb();
  const can = useCan();
  const me = useCurrentAdmin();
  const search = Route.useSearch();
  const tab: TabId = search.status ?? "all";
  const navigate = useNavigate({ from: Route.fullPath });
  const router = useRouter();

  const [q, setQ] = useState("");
  const [source, setSource] = useState<"all" | Source>("all");
  const [plan, setPlan] = useState<"all" | PlanId | "none">("all");
  const [uni, setUni] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [task, setTask] = useState<UserTask | null>(null);

  // The drawer follows ?user=. Opening pushes a history entry, so Back closes it.
  const openedHere = useRef(false);
  const [shownUser, setShownUser] = useState(search.user ?? null);
  if (search.user && search.user !== shownUser) setShownUser(search.user);
  const openUser = (id: string) => {
    openedHere.current = true;
    void navigate({ search: (prev) => ({ ...prev, user: id }) });
  };
  const closeUser = () => {
    if (openedHere.current) {
      openedHere.current = false;
      router.history.back();
    } else {
      void navigate({ search: ({ user: _user, ...rest }) => rest, replace: true });
    }
  };
  const setTab = (id: TabId) =>
    void navigate({
      search: ({ status: _status, ...prev }) => (id === "all" ? prev : { ...prev, status: id }),
      replace: true,
    });

  const all: RowData[] = db.users.map((u) => {
    const status = userStatus(db, u.id);
    return {
      u,
      status,
      plan: userPlan(db, u.id, status),
      endedOn: status.current ? null : lastEnd(db, u.id),
    };
  });
  const count = (id: TabId) =>
    id === "all" ? all.length : all.filter((r) => r.status.kind === id).length;
  const haveAccess = all.filter((r) => r.status.current).length;
  const followUp = all.filter((r) => needsFollowUp(r.status.kind)).length;

  const uniOptions = [
    { value: "all", label: "Any university" },
    ...[...new Set(db.users.map((u) => u.universityId).filter((x): x is string => Boolean(x)))]
      .map((id) => ({ value: id, label: universityById(id)?.short ?? id }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    { value: "none", label: "Not given" },
  ];

  const needle = q.trim().toLowerCase().replace(/\s/g, "");
  const rows = all
    .filter(
      (r) =>
        (tab === "all" || r.status.kind === tab) &&
        (source === "all" || r.u.source === source) &&
        (plan === "all" || (plan === "none" ? !r.plan : r.plan?.plan === plan)) &&
        (uni === "all" || (uni === "none" ? !r.u.universityId : r.u.universityId === uni)) &&
        (!needle ||
          [r.u.name, r.u.email, r.u.phone, r.u.promoCode ?? ""].some((f) =>
            f.toLowerCase().replace(/\s/g, "").includes(needle),
          )),
    )
    .sort((a, b) => {
      if (sort === "oldest") return a.u.signedUpAt.localeCompare(b.u.signedUpAt);
      if (sort === "name") return a.u.name.localeCompare(b.u.name);
      if (sort === "ending") {
        const ae = a.status.current?.endsAt,
          be = b.status.current?.endsAt;
        if (ae && be) return ae.localeCompare(be);
        if (ae || be) return ae ? -1 : 1;
      }
      return b.u.signedUpAt.localeCompare(a.u.signedUpAt);
    });
  const filterCount = [source !== "all", plan !== "all", uni !== "all", sort !== "newest"].filter(
    Boolean,
  ).length;
  const filtered = Boolean(needle) || filterCount > 0 || tab !== "all";
  const clearFilters = () => {
    setQ("");
    setSource("all");
    setPlan("all");
    setUni("all");
    setSort("newest");
    setTab("all");
  };
  const hint = tabs.find((t) => t.id === tab)?.hint;

  const exportCsv = () => {
    const csv = usersToCsv(
      db,
      rows.map((r) => r.u.id),
      (id) => universityById(id)?.name ?? "",
    );
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `instayhomes-users-${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rowProps = { db, can, from: me.name, onOpen: openUser, onTask: setTask };

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-[30px] font-medium leading-tight tracking-[-0.045em] md:text-[36px]">
            Users
          </h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            <span className="tabular-nums">{all.length}</span> signed up ·{" "}
            <span className="tabular-nums">{haveAccess}</span> have access now ·{" "}
            {followUp > 0 ? (
              <span className="font-semibold text-foreground">
                <span className="tabular-nums">{followUp}</span> to follow up
              </span>
            ) : (
              "nobody to follow up"
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className={cn(secondaryButton, "h-11 flex-1 px-5 text-sm md:flex-none")}
          >
            <Download className="size-4" aria-hidden /> Export CSV
          </button>
          {can("users.grant") && (
            <button
              type="button"
              onClick={() => setTask({ kind: "give", userId: null })}
              className={cn(primaryButton, "h-11 flex-1 px-5 text-sm md:flex-none")}
            >
              <Plus className="size-4" aria-hidden />{" "}
              <span>
                Give access<span className="hidden md:inline"> manually</span>
              </span>
            </button>
          )}
        </div>
      </div>

      {/* One row: search, status, and everything else behind Filters */}
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1 md:max-w-96">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search users"
            aria-label="Search users"
            className="h-11 w-full rounded-full border border-transparent bg-muted pl-11 pr-10 text-[15px] outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-muted-foreground/80 focus:border-foreground/20 focus:bg-background focus:shadow-[0_0_0_4px_var(--color-muted)] md:h-10 md:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className={cn(
                "absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground md:size-8",
                press,
              )}
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
        <ChipMenu
          label="Status"
          value={tab}
          onChange={setTab}
          options={tabs.map((t) => ({ value: t.id, label: `${t.label} · ${count(t.id)}` }))}
          allValue="all"
        />
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          aria-haspopup="dialog"
          aria-label={filterCount > 0 ? `Filters, ${filterCount} on` : "Filters"}
          className={cn(
            "inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-full border bg-background text-[13px] font-medium md:size-auto md:h-10 md:px-4",
            filterCount > 0 && "border-foreground",
            press,
          )}
        >
          <SlidersHorizontal className="size-4" aria-hidden />{" "}
          <span className="hidden md:inline">Filters</span>
          {filterCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] font-semibold tabular-nums text-background">
              {filterCount}
            </span>
          )}
        </button>
      </div>
      {(hint || filtered) && (
        <p className="mt-3 text-[13px] text-muted-foreground" aria-live="polite">
          {filtered ? (
            <>
              Showing {rows.length} of {all.length} ·{" "}
              <button
                type="button"
                onClick={clearFilters}
                className={cn(
                  "rounded-sm font-semibold text-foreground underline underline-offset-4",
                  ring,
                )}
              >
                Clear
              </button>
            </>
          ) : (
            hint
          )}
        </p>
      )}

      {/* Filters: a window on desktop, a bottom drawer on phones */}
      <ResponsiveModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        size="sm"
        title="Filters"
        description="Narrow the list down. Changes apply straight away."
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setSource("all");
                setPlan("all");
                setUni("all");
                setSort("newest");
              }}
              className={secondaryButton}
            >
              Clear
            </button>
            <button type="button" onClick={() => setFiltersOpen(false)} className={primaryButton}>
              Show {rows.length} {rows.length === 1 ? "person" : "people"}
            </button>
          </>
        }
      >
        <div className="grid gap-6 md:grid-cols-2 md:gap-x-10">
          <OptionPills label="Sort by" value={sort} onChange={setSort} options={sortOptions} />
          <OptionPills
            label="Came from"
            value={source}
            onChange={setSource}
            options={sourceOptions}
          />
          <OptionPills label="Plan" value={plan} onChange={setPlan} options={planOptions} />
          <OptionPills label="University" value={uni} onChange={setUni} options={uniOptions} />
        </div>
      </ResponsiveModal>

      {/* The list */}
      {rows.length === 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border px-5 py-4 text-sm">
          <span className="text-muted-foreground">
            {filtered ? "Nobody matches these filters." : "Nobody is in this group right now."}
          </span>
          {filtered && (
            <button
              type="button"
              onClick={clearFilters}
              className={cn(
                "min-h-10 rounded-full px-2 font-semibold underline underline-offset-4",
                press,
              )}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="mt-4 space-y-3 md:hidden" aria-label="Users">
            {rows.map((r) => (
              <UserCard key={r.u.id} row={r} {...rowProps} />
            ))}
          </ul>
          <div className="mt-4 hidden overflow-hidden rounded-3xl border bg-card md:block">
            <table className="w-full text-sm" aria-label="Users">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th scope="col" className="h-11 px-5 font-medium">
                    Name
                  </th>
                  <th scope="col" className="h-11 px-3 font-medium">
                    Email
                  </th>
                  <th scope="col" className="h-11 px-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="h-11 px-3 font-medium">
                    Came from
                  </th>
                  <th scope="col" className="h-11 px-3 font-medium">
                    Signed up
                  </th>
                  <th scope="col" className="h-11 px-5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <UserRow key={r.u.id} row={r} search={search} {...rowProps} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="mt-6 text-[13px] text-muted-foreground">
        Sample data. Changes you make are kept in this browser only.{" "}
        <button
          type="button"
          onClick={resetAdminDb}
          className={cn(
            "rounded-sm font-semibold text-foreground underline underline-offset-4",
            ring,
          )}
        >
          Reset sample data
        </button>
      </p>

      <UserDrawer
        userId={shownUser}
        open={Boolean(search.user)}
        onOpenChange={(o) => {
          if (!o) closeUser();
        }}
        onTask={setTask}
      />
      <UserTasks task={task} onClose={() => setTask(null)} />
    </>
  );
}

/* ── Rows and cards ── */

type RowProps = {
  row: RowData;
  db: AdminDb;
  can: (p: "users.grant" | "users.manage") => boolean;
  from: string;
  onOpen: (id: string) => void;
  onTask: (t: UserTask) => void;
};

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/** The short line under the status pill. */
function statusNote({ status, u, endedOn }: RowData): string | null {
  if (status.current) return `${status.daysLeft} day${status.daysLeft === 1 ? "" : "s"} left`;
  if (status.kind === "payment-failed") return status.lastFailed?.failureReason ?? null;
  if (status.kind === "expired") return endedOn ? `Ended ${fmtShortDate(endedOn)}` : null;
  const days = Math.floor((Date.now() - Date.parse(u.signedUpAt)) / 86_400_000);
  return days <= 0 ? "Joined today" : `Joined ${days} day${days === 1 ? "" : "s"} ago`;
}

function RowMenu({
  row,
  can,
  onOpen,
  onTask,
}: Pick<RowProps, "row" | "can" | "onOpen" | "onTask">) {
  const { u, status } = row;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onClick={stop}
        onKeyDown={stop}
        aria-label={`More for ${u.name}`}
        className={iconPill}
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-56 rounded-2xl border-0 p-1.5 shadow-soft"
        onClick={stop}
      >
        <MenuItem icon={Eye} onSelect={() => onOpen(u.id)}>
          Open details
        </MenuItem>
        {can("users.grant") && !status.current && (
          <MenuItem
            icon={status.kind === "expired" ? RotateCcw : Check}
            onSelect={() => onTask({ kind: "give", userId: u.id })}
          >
            {status.kind === "expired" ? "Renew access" : "Give access"}
          </MenuItem>
        )}
        {can("users.grant") && status.current && (
          <MenuItem icon={CalendarPlus} onSelect={() => onTask({ kind: "extend", userId: u.id })}>
            Extend access
          </MenuItem>
        )}
        {can("users.manage") && status.current && (
          <>
            <DropdownMenuSeparator />
            <MenuItem icon={X} danger onSelect={() => onTask({ kind: "end", userId: u.id })}>
              Revoke access
            </MenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserRow({ row, search, from, ...rest }: RowProps & { search: Search }) {
  const { u, status } = row;
  const note = statusNote(row);
  return (
    <tr
      onClick={() => rest.onOpen(u.id)}
      className="cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/50 [&>td]:align-middle"
    >
      <td className="py-3.5 pl-5 pr-3">
        <div className="flex min-w-0 items-center">
          <div className="min-w-0">
            <Link
              to="/admin/users"
              search={{ ...search, user: u.id }}
              onClick={(e) => {
                stop(e);
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  rest.onOpen(u.id);
                }
              }}
              className={cn(
                "block truncate rounded-sm font-semibold underline-offset-4 hover:underline",
                ring,
              )}
            >
              {u.name}
            </Link>
            <span className="block truncate text-xs text-muted-foreground tabular-nums">
              {u.phone}
            </span>
          </div>
        </div>
      </td>
      <td className="max-w-64 truncate px-3 py-3.5 text-muted-foreground">{u.email}</td>
      <td className="px-3 py-3.5">
        <StatusPill status={status.kind} label={statusLabel[status.kind]} />
        {note && (
          <span className="mt-1 block max-w-44 truncate text-xs text-muted-foreground" title={note}>
            {note}
          </span>
        )}
      </td>
      <td className="px-3 py-3.5">
        <span className="block">{sourceLabel[u.source]}</span>
        {u.promoCode && (
          <span className="mt-1 inline-block rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold">
            {u.promoCode}
          </span>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-3.5 tabular-nums text-muted-foreground">
        {fmtShortDate(u.signedUpAt)}
      </td>
      <td className="py-3.5 pl-3 pr-4">
        <div className="flex items-center justify-end gap-1">
          <WhatsAppLink
            phone={u.phone}
            text={reminderText(u, status, from)}
            iconOnly
            label={`Message ${u.name} on WhatsApp`}
            onClick={stop}
          />
          <RowMenu row={row} can={rest.can} onOpen={rest.onOpen} onTask={rest.onTask} />
        </div>
      </td>
    </tr>
  );
}

function UserCard({ row, from, ...rest }: RowProps) {
  const { u, status } = row;
  const note = statusNote(row);
  return (
    <li className="relative rounded-3xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {/* The name opens the drawer; it stretches over the whole card. The pill drops below a long name rather than cutting it off. */}
        <button
          type="button"
          onClick={() => rest.onOpen(u.id)}
          className={cn(
            "min-w-0 break-words rounded-sm text-left text-base font-semibold after:absolute after:inset-0 after:rounded-3xl",
            ring,
          )}
        >
          {u.name}
        </button>
        <StatusPill status={status.kind} label={statusLabel[status.kind]} className="shrink-0" />
      </div>
      <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{u.email}</p>
      <p className="truncate text-[13px] text-muted-foreground tabular-nums">{u.phone}</p>
      {note && (
        <p
          className={cn(
            "mt-1.5 text-sm",
            status.kind === "payment-failed" ? "text-red-700 dark:text-red-300" : "text-foreground",
          )}
        >
          {note}
        </p>
      )}
      <div className="relative z-10 mt-4 flex gap-2">
        <WhatsAppLink phone={u.phone} text={reminderText(u, status, from)} className="flex-1">
          WhatsApp
        </WhatsAppLink>
        <RowMenu row={row} can={rest.can} onOpen={rest.onOpen} onTask={rest.onTask} />
      </div>
    </li>
  );
}
