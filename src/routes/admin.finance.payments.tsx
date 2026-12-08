import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, Undo2, UserRound } from "@/components/admin-icons";
import { adminHead, MoneyPair, StatusPill } from "@/components/admin-ui";
import { OptionPills, ring } from "@/components/admin-users-kit";
import { UserTasks, type UserTask } from "@/components/admin-users-tasks";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import {
  cardCls,
  cardList,
  DateRangeMenu,
  EmptyBox,
  FiltersButton,
  FiltersModal,
  KeyNumbers,
  MenuItem,
  nameLink,
  onPlainClick,
  PageHead,
  pickFromSearch,
  pickRange,
  RowMenu,
  SearchField,
  ShowingLine,
  stop,
  tableWrap,
  thCls,
  thRight,
  rowCls,
  allTime,
  useParamDrawer,
  type DatePick,
} from "@/components/admin-finance-kit";
import {
  PaymentDrawer,
  paymentStatus,
  paymentStatusLabel,
} from "@/components/admin-finance-payment-drawer";
import { ChipMenu } from "@/components/admin-users-kit";
import {
  methodLabel,
  sourceLabel,
  useAdminDb,
  type AdminUser,
  type Payment,
  type PaymentMethod,
  type Source,
} from "@/lib/admin-users";
import {
  discountOf,
  filterPayments,
  fmtDay,
  money,
  moneyBoth,
  moneyIn,
  type PaymentFilter,
} from "@/lib/admin-finance";
import { planName } from "@/lib/admin-format";
import { usePromos } from "@/lib/admin-partners";
import { plans, type PlanId } from "@/lib/plus";
import { isSource } from "@/lib/admin-traffic";
import { useCan } from "@/lib/admin-team";
import { cn } from "@/lib/utils";

type Search = {
  from?: string | undefined;
  to?: string | undefined;
  source?: Source | undefined;
  promo?: string | undefined;
  plan?: PlanId | undefined;
  payment?: string | undefined;
};
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
const isDate = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;

export const Route = createFileRoute("/admin/finance/payments")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    from: isDate(s["from"]),
    to: isDate(s["to"]),
    source: typeof s["source"] === "string" && isSource(s["source"]) ? s["source"] : undefined,
    promo: str(s["promo"]),
    plan: plans.some((p) => p.id === s["plan"]) ? (s["plan"] as PlanId) : undefined,
    payment: str(s["payment"]),
  }),
  head: () => adminHead("Money in", "Every payment, online and manual, with filters and totals."),
  component: MoneyIn,
});

// "succeeded" is the default view: everything that went through, refunded or not.
type StatusView = "succeeded" | "kept" | "refunded" | "failed" | "abandoned" | "everything";
const statusViews: { value: StatusView; label: string }[] = [
  { value: "succeeded", label: "Went through" },
  { value: "kept", label: "Paid, not refunded" },
  { value: "refunded", label: "Refunded" },
  { value: "failed", label: "Failed" },
  { value: "abandoned", label: "Didn't finish" },
  { value: "everything", label: "Every attempt" },
];
const matchesView = (p: Payment, v: StatusView) =>
  v === "everything"
    ? true
    : v === "succeeded"
      ? p.status === "succeeded"
      : v === "kept"
        ? p.status === "succeeded" && !p.refundedAt
        : v === "refunded"
          ? p.status === "succeeded" && !!p.refundedAt
          : p.status === v;

function MoneyIn() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const db = useAdminDb();
  const promos = usePromos();
  const can = useCan();

  const [pick, setPick] = useState<DatePick>(() => pickFromSearch(search.from, search.to, allTime));
  const [q, setQ] = useState("");
  const [view, setView] = useState<StatusView>("succeeded");
  const [plan, setPlan] = useState<PaymentFilter["plan"]>(search.plan ?? "all");
  const [method, setMethod] = useState<PaymentFilter["method"]>("all");
  const [promo, setPromo] = useState(search.promo ?? "all");
  const [source, setSource] = useState<PaymentFilter["source"]>(search.source ?? "all");
  const [channel, setChannel] = useState<PaymentFilter["channel"]>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [task, setTask] = useState<UserTask | null>(null);

  const drawer = useParamDrawer(
    search.payment,
    (id) => void navigate({ search: (prev) => ({ ...prev, payment: id }) }),
    () => void navigate({ search: ({ payment: _p, ...rest }) => rest, replace: true }),
  );

  const range = pickRange(pick);
  const filter = { range, plan, method, promo, source, channel };
  const inDates = filterPayments(db, { range, includeFailed: true });
  const narrowed = filterPayments(db, { ...filter, includeFailed: true });
  const t = moneyIn(narrowed);
  const users = new Map(db.users.map((u) => [u.id, u]));
  const needle = q.trim().toLowerCase().replace(/\s/g, "");
  const rows = narrowed.filter((p) => {
    if (!matchesView(p, view)) return false;
    if (!needle) return true;
    const u = users.get(p.userId);
    return [
      u?.name ?? "",
      u?.phone ?? "",
      u?.email ?? "",
      p.reference ?? "",
      p.promoCode ?? "",
    ].some((f) => f.toLowerCase().replace(/\s/g, "").includes(needle));
  });
  const count = (v: StatusView) => narrowed.filter((p) => matchesView(p, v)).length;

  const codes = [
    ...new Set([
      ...promos.map((p) => p.code),
      ...db.payments.map((p) => p.promoCode).filter((c): c is string => !!c),
    ]),
  ].sort();
  const filterCount = [
    plan !== "all",
    method !== "all",
    promo !== "all",
    source !== "all",
    channel !== "all",
  ].filter(Boolean).length;
  const clearFilters = () => {
    setPlan("all");
    setMethod("all");
    setPromo("all");
    setSource("all");
    setChannel("all");
  };
  const clearAll = () => {
    clearFilters();
    setQ("");
    setView("succeeded");
  };
  const filtered = filterCount > 0 || Boolean(needle) || view !== "succeeded";

  const goTo = useNavigate();
  const rowProps = {
    users,
    canRefund: can("users.manage"),
    onOpen: drawer.open,
    onRefund: (id: string) => setTask({ kind: "refund", paymentId: id }),
    onPerson: (userId: string) => void goTo({ to: "/admin/users", search: { user: userId } }),
  };

  return (
    <>
      <PageHead
        back={
          <Link
            to="/admin/finance"
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground",
              ring,
            )}
          >
            <ArrowLeft className="size-4" aria-hidden /> Finance
          </Link>
        }
        title="Money in"
        sub="Every payment, online and manual. Kwacha and dollars are kept apart."
      />

      <KeyNumbers
        items={[
          {
            label: "Revenue",
            value: <MoneyPair zmw={t.net.ZMW} usd={t.net.USD} empty={money(0, "ZMW")} />,
            hint: `${t.paid} payment${t.paid === 1 ? "" : "s"} · ${moneyBoth(t.gross)} before refunds`,
          },
          {
            label: "Refunds",
            value: <MoneyPair zmw={t.refunds.ZMW} usd={t.refunds.USD} empty={money(0, "ZMW")} />,
            hint: `${t.refunded} payment${t.refunded === 1 ? "" : "s"}`,
          },
          {
            label: "Promo discounts",
            value: (
              <MoneyPair zmw={t.discounts.ZMW} usd={t.discounts.USD} empty={money(0, "ZMW")} />
            ),
            hint: `${t.withPromo} payment${t.withPromo === 1 ? "" : "s"} with a code`,
          },
        ]}
      />

      <div className="mt-8 flex items-center gap-2">
        <SearchField value={q} onChange={setQ} label="Search name, phone or reference" />
        <ChipMenu
          label="Status"
          value={view}
          onChange={setView}
          options={statusViews.map((v) => ({
            value: v.value,
            label: `${v.label} · ${count(v.value)}`,
          }))}
          allValue="succeeded"
        />
        <DateRangeMenu value={pick} onChange={setPick} />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      <ShowingLine
        shown={rows.length}
        total={inDates.filter((p) => p.status === "succeeded").length}
        onClear={filtered ? clearAll : null}
      >
        {t.failed + t.abandoned > 0
          ? `${t.failed} failed and ${t.abandoned} unfinished attempts are hidden. Pick them under Status.`
          : null}
      </ShowingLine>

      <FiltersModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onClear={clearFilters}
        shown={rows.length}
        noun={["payment", "payments"]}
      >
        <OptionPills
          label="Plan"
          value={plan}
          onChange={setPlan}
          options={[
            { value: "all", label: "Any plan" },
            ...plans.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <OptionPills
          label="Online or manual"
          value={channel}
          onChange={setChannel}
          options={[
            { value: "all", label: "Both" },
            { value: "online", label: "Online" },
            { value: "manual", label: "Manual" },
          ]}
        />
        <OptionPills
          label="Paid with"
          value={method}
          onChange={setMethod}
          options={[
            { value: "all", label: "Any method" },
            ...(Object.keys(methodLabel) as PaymentMethod[]).map((m) => ({
              value: m,
              label: methodLabel[m],
            })),
          ]}
        />
        <OptionPills
          label="Came from"
          value={source}
          onChange={setSource}
          options={[
            { value: "all", label: "Anywhere" },
            ...(Object.keys(sourceLabel) as Source[]).map((s) => ({
              value: s,
              label: sourceLabel[s],
            })),
          ]}
        />
        <OptionPills
          label="Promo code"
          className="md:col-span-2"
          value={promo}
          onChange={setPromo}
          options={[
            { value: "all", label: "Any" },
            { value: "none", label: "No code" },
            ...codes.map((c) => ({ value: c, label: <span className="font-mono">{c}</span> })),
          ]}
        />
      </FiltersModal>

      {rows.length === 0 ? (
        <EmptyBox onClear={filtered ? clearAll : null}>
          {filtered
            ? "No payments match these filters."
            : db.payments.length === 0
              ? "No payments yet."
              : "No payments in these dates."}
        </EmptyBox>
      ) : (
        <>
          <ul className={cardList} aria-label="Payments">
            {rows.map((p) => (
              <PaymentCard key={p.id} p={p} {...rowProps} />
            ))}
          </ul>
          <div className={tableWrap}>
            <table className="w-full text-sm" aria-label="Payments">
              <thead>
                <tr className="border-b">
                  <th scope="col" className={thCls}>
                    Person
                  </th>
                  <th scope="col" className={thCls}>
                    Plan
                  </th>
                  <th scope="col" className={thRight}>
                    Amount
                  </th>
                  <th scope="col" className={thCls}>
                    Paid with
                  </th>
                  <th scope="col" className={thCls}>
                    Status
                  </th>
                  <th scope="col" className={thCls}>
                    Date
                  </th>
                  <th scope="col" className={thCls}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <PaymentRow key={p.id} p={p} search={search} {...rowProps} />
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[13px] text-pretty text-muted-foreground">
            Revenue after refunds{" "}
            <span className="font-semibold text-foreground">
              <MoneyPair zmw={t.net.ZMW} usd={t.net.USD} empty={money(0, "ZMW")} />
            </span>
            . Refunds count in the month the payment was made. Discounts are the plan price minus
            what was paid.
          </p>
        </>
      )}

      <PaymentDrawer
        paymentId={drawer.shown}
        open={Boolean(search.payment)}
        onOpenChange={(o) => {
          if (!o) drawer.close();
        }}
        onRefund={(id) => setTask({ kind: "refund", paymentId: id })}
      />
      <UserTasks task={task} onClose={() => setTask(null)} />
    </>
  );
}

/* ── Rows and cards ── */

type RowProps = {
  p: Payment;
  users: Map<string, AdminUser>;
  canRefund: boolean;
  onOpen: (id: string) => void;
  onRefund: (id: string) => void;
  onPerson: (userId: string) => void;
};

function statusNote(p: Payment) {
  if (p.refundedAt) return `Refunded ${fmtDay(p.refundedAt)}`;
  if (p.status !== "succeeded") return p.failureReason;
  return null;
}

function PaymentMenu({ p, users, canRefund, onOpen, onRefund, onPerson }: RowProps) {
  const u = users.get(p.userId);
  return (
    <RowMenu label={`More for this payment${u ? ` from ${u.name}` : ""}`}>
      <MenuItem icon={Eye} onSelect={() => onOpen(p.id)}>
        Open details
      </MenuItem>
      {u && (
        <MenuItem icon={UserRound} onSelect={() => onPerson(u.id)}>
          Open {u.name.split(" ")[0]}'s details
        </MenuItem>
      )}
      {canRefund && p.status === "succeeded" && !p.refundedAt && (
        <>
          <DropdownMenuSeparator />
          <MenuItem icon={Undo2} danger onSelect={() => onRefund(p.id)}>
            Refund
          </MenuItem>
        </>
      )}
    </RowMenu>
  );
}

function Amount({ p }: { p: Payment }) {
  const struck = p.refundedAt || p.status !== "succeeded";
  return (
    <span
      className={cn(
        "whitespace-nowrap tabular-nums",
        struck ? "text-muted-foreground line-through" : "font-semibold",
      )}
    >
      {money(p.amount, p.currency)}
    </span>
  );
}

function PaymentRow({ search, ...props }: RowProps & { search: Search }) {
  const { p, users, onOpen } = props;
  const u = users.get(p.userId);
  const status = paymentStatus(p);
  const note = statusNote(p);
  return (
    <tr onClick={() => onOpen(p.id)} className={rowCls}>
      <td>
        <Link
          to="/admin/finance/payments"
          search={{ ...search, payment: p.id }}
          onClick={onPlainClick(() => onOpen(p.id))}
          className={nameLink}
        >
          {u?.name ?? p.userId}
        </Link>
        <span className="block truncate text-xs tabular-nums text-muted-foreground">
          {u?.phone}
        </span>
      </td>
      <td>
        <span className="block whitespace-nowrap">{planName(p.plan)}</span>
        {p.promoCode && (
          <span className="mt-1 inline-block rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold">
            {p.promoCode}
            {discountOf(p) > 0 ? ` · ${money(discountOf(p), p.currency)} off` : ""}
          </span>
        )}
      </td>
      <td className="text-right">
        <Amount p={p} />
      </td>
      <td>
        <span className="block whitespace-nowrap">{methodLabel[p.method]}</span>
        <span className="block text-xs text-muted-foreground">
          {p.channel === "manual" ? `Manual${p.recordedBy ? `, ${p.recordedBy}` : ""}` : "Online"}
        </span>
      </td>
      <td>
        <StatusPill status={status} label={paymentStatusLabel[status] ?? status} />
        {note && (
          <span className="mt-1 block max-w-44 truncate text-xs text-muted-foreground" title={note}>
            {note}
          </span>
        )}
      </td>
      <td className="whitespace-nowrap tabular-nums text-muted-foreground">
        {fmtDay(p.createdAt)}
      </td>
      <td className="text-right" onClick={stop}>
        <PaymentMenu {...props} />
      </td>
    </tr>
  );
}

function PaymentCard(props: RowProps) {
  const { p, users, onOpen } = props;
  const u = users.get(p.userId);
  const status = paymentStatus(p);
  const note = statusNote(p);
  return (
    <li className={cardCls}>
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpen(p.id)}
          className={cn(
            "min-w-0 break-words rounded-sm text-left text-base font-semibold after:absolute after:inset-0 after:rounded-3xl",
            ring,
          )}
        >
          {u?.name ?? p.userId}
        </button>
        <span className="shrink-0 text-base">
          <Amount p={p} />
        </span>
      </div>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {planName(p.plan)} · {methodLabel[p.method]} · {fmtDay(p.createdAt)}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <StatusPill status={status} label={paymentStatusLabel[status] ?? status} />
          {p.promoCode && (
            <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold">
              {p.promoCode}
            </span>
          )}
          {note && <span className="min-w-0 truncate text-xs text-muted-foreground">{note}</span>}
        </div>
        <div className="relative z-10">
          <PaymentMenu {...props} />
        </div>
      </div>
    </li>
  );
}
