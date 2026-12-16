import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Eye, Paperclip, Pencil, Plus, Trash2 } from "@/components/admin-icons";
import { adminHead, MoneyPair } from "@/components/admin-ui";
import { ChipMenu, OptionPills, ring } from "@/components/admin-users-kit";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import {
  allTime,
  cardCls,
  cardList,
  DateRangeMenu,
  EmptyBox,
  FiltersButton,
  FiltersModal,
  headPrimary,
  MenuItem,
  nameLink,
  onPlainClick,
  PageHead,
  pickRange,
  RowMenu,
  rowCls,
  SearchField,
  ShowingLine,
  stop,
  tableWrap,
  thCls,
  thRight,
  useParamDrawer,
  useTask,
  type DatePick,
} from "@/components/admin-finance-kit";
import {
  categories,
  DeleteExpenseModal,
  ExpenseDrawer,
  ExpenseModal,
} from "@/components/admin-finance-expense-parts";
import {
  categoryLabel,
  expensesByCategory,
  expensesIn,
  expenseTotals,
  fmtDay,
  money,
  paidByLabel,
  usedPayers,
  usedProjects,
  useExpenses,
  type Expense,
  type ExpenseCategory,
} from "@/lib/admin-finance";
import { usePartners } from "@/lib/admin-partners";
import { sources } from "@/lib/admin-traffic";
import { sourceLabel, type Source } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

type Search = { expense?: string | undefined };

export const Route = createFileRoute("/admin/finance/expenses")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    expense: typeof s["expense"] === "string" && s["expense"] ? s["expense"] : undefined,
  }),
  head: () =>
    adminHead("Money out", "Everything the business spends: transport, food, merch, ads and more."),
  component: MoneyOut,
});

type Sort = "newest" | "oldest" | "biggest";
type Task =
  { kind: "add" } | { kind: "edit"; expense: Expense } | { kind: "delete"; expense: Expense };

function MoneyOut() {
  const expenses = useExpenses();
  const partners = usePartners();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [pick, setPick] = useState<DatePick>(allTime);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<"all" | ExpenseCategory>("all");
  const [source, setSource] = useState<"all" | "none" | Source>("all");
  const [partner, setPartner] = useState("all");
  const [receipt, setReceipt] = useState<"all" | "yes" | "no">("all");
  const [project, setProject] = useState("all");
  const [payer, setPayer] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const task = useTask<Task>();

  const drawer = useParamDrawer(
    search.expense,
    (id) => void navigate({ search: { expense: id } }),
    () => void navigate({ search: {}, replace: true }),
  );

  const inRange = expensesIn(expenses, pickRange(pick));
  const partnerName = (id: string) => partners.find((p) => p.id === id)?.name ?? "Removed partner";
  const needle = q.trim().toLowerCase();
  const rows = inRange
    .filter(
      (e) =>
        (category === "all" || e.category === category) &&
        (source === "all" || (source === "none" ? !e.source : e.source === source)) &&
        (partner === "all" || (partner === "none" ? !e.partnerId : e.partnerId === partner)) &&
        (receipt === "all" || (receipt === "yes") === e.hasReceipt) &&
        (project === "all" || (project === "none" ? !e.project : e.project === project)) &&
        (payer === "all" || (payer === "business" ? !e.paidBy : e.paidBy === payer)) &&
        (!needle ||
          [
            e.note,
            e.campaign ?? "",
            e.project ?? "",
            paidByLabel(e),
            e.createdBy,
            categoryLabel[e.category],
          ].some((f) => f.toLowerCase().includes(needle))),
    )
    .sort((a, b) =>
      sort === "oldest"
        ? a.date.localeCompare(b.date)
        : sort === "biggest"
          ? a.currency !== b.currency
            ? a.currency === "ZMW"
              ? -1
              : 1
            : b.amount - a.amount
          : 0,
    );
  const total = expenseTotals(rows);
  const byCategory = expensesByCategory(inRange);

  const projects = usedProjects(expenses);
  const payers = usedPayers(expenses);
  const filterCount = [
    project !== "all",
    payer !== "all",
    source !== "all",
    partner !== "all",
    receipt !== "all",
    sort !== "newest",
  ].filter(Boolean).length;
  const clearFilters = () => {
    setProject("all");
    setPayer("all");
    setSource("all");
    setPartner("all");
    setReceipt("all");
    setSort("newest");
  };
  const clearAll = () => {
    clearFilters();
    setQ("");
    setCategory("all");
  };
  const filtered = filterCount > 0 || Boolean(needle) || category !== "all";

  const t = task.task;
  const rowProps = {
    partnerName,
    onOpen: drawer.open,
    onEdit: (expense: Expense) => task.start({ kind: "edit", expense }),
    onDelete: (expense: Expense) => task.start({ kind: "delete", expense }),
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
        title="Money out"
        sub="Everything the business spends, for the whole team."
        actions={
          <button type="button" onClick={() => task.start({ kind: "add" })} className={headPrimary}>
            <Plus className="size-4" aria-hidden /> Add expense
          </button>
        }
      />

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="rounded-3xl bg-muted/60 px-5 py-5 md:px-6 md:py-6">
          <p className="text-[13px] font-medium text-muted-foreground">
            Spent{filtered ? " (filtered)" : ""}
          </p>
          <p className="mt-1.5 text-[28px] font-medium leading-tight tracking-[-0.04em] tabular-nums">
            <MoneyPair zmw={total.ZMW} usd={total.USD} empty={money(0, "ZMW")} />
          </p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {rows.length} expense{rows.length === 1 ? "" : "s"} · Kwacha and dollars kept apart
          </p>
        </div>
        <section
          className="rounded-3xl border px-5 py-5 md:px-6 lg:col-span-2"
          aria-labelledby="by-cat"
        >
          <h2 id="by-cat" className="text-[13px] font-medium text-muted-foreground">
            By category, in these dates
          </h2>
          {byCategory.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Nothing in these dates.</p>
          ) : (
            <ul className="mt-2 grid gap-x-8 text-sm sm:grid-cols-2">
              {byCategory.map((c) => (
                <li
                  key={c.key}
                  className="flex items-baseline justify-between gap-3 border-b py-2 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0"
                >
                  <button
                    type="button"
                    onClick={() => setCategory(c.key)}
                    className={cn("rounded-sm text-left underline-offset-4 hover:underline", ring)}
                  >
                    {c.label}
                  </button>
                  <MoneyPair
                    zmw={c.total.ZMW}
                    usd={c.total.USD}
                    className="justify-end font-semibold"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-8 flex items-center gap-2">
        <SearchField value={q} onChange={setQ} label="Search expenses" />
        <ChipMenu
          label="Category"
          value={category}
          onChange={setCategory}
          allValue="all"
          options={[
            { value: "all", label: `Every category · ${inRange.length}` },
            ...categories.map((c) => ({
              value: c,
              label: `${categoryLabel[c]} · ${inRange.filter((e) => e.category === c).length}`,
            })),
          ]}
        />
        <DateRangeMenu value={pick} onChange={setPick} />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      {filtered && <ShowingLine shown={rows.length} total={inRange.length} onClear={clearAll} />}

      <FiltersModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        onClear={clearFilters}
        shown={rows.length}
        noun={["expense", "expenses"]}
      >
        <OptionPills
          label="Sort by"
          value={sort}
          onChange={setSort}
          options={[
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
            { value: "biggest", label: "Biggest first, Kwacha then dollars" },
          ]}
        />
        {projects.length > 0 && (
          <OptionPills
            label="For"
            value={project}
            onChange={setProject}
            options={[
              { value: "all", label: "Anything" },
              { value: "none", label: "Nothing in particular" },
              ...projects.map((p) => ({ value: p, label: p })),
            ]}
          />
        )}
        {payers.length > 0 && (
          <OptionPills
            label="Who paid"
            value={payer}
            onChange={setPayer}
            options={[
              { value: "all", label: "Anyone" },
              { value: "business", label: "Instay (business money)" },
              ...payers.map((p) => ({ value: p, label: p })),
            ]}
          />
        )}
        <OptionPills
          label="Receipt photo"
          value={receipt}
          onChange={setReceipt}
          options={[
            { value: "all", label: "Either" },
            { value: "yes", label: "Has a photo" },
            { value: "no", label: "No photo" },
          ]}
        />
        <OptionPills
          label="Traffic source"
          value={source}
          onChange={setSource}
          options={[
            { value: "all", label: "Any" },
            { value: "none", label: "Not linked" },
            ...sources.map((s) => ({ value: s, label: sourceLabel[s] })),
          ]}
        />
        <OptionPills
          label="Partner"
          value={partner}
          onChange={setPartner}
          options={[
            { value: "all", label: "Any" },
            { value: "none", label: "Not linked" },
            ...partners.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
      </FiltersModal>

      {rows.length === 0 ? (
        <EmptyBox onClear={filtered ? clearAll : null}>
          {filtered
            ? "No expenses match these filters."
            : expenses.length === 0
              ? "No expenses yet."
              : "No expenses in these dates."}
        </EmptyBox>
      ) : (
        <>
          <ul className={cardList} aria-label="Expenses">
            {rows.map((e) => (
              <ExpenseCard key={e.id} e={e} {...rowProps} />
            ))}
          </ul>
          <div className={tableWrap}>
            <table className="w-full text-sm" aria-label="Expenses">
              <thead>
                <tr className="border-b">
                  <th scope="col" className={thCls}>
                    What
                  </th>
                  <th scope="col" className={thRight}>
                    Amount
                  </th>
                  <th scope="col" className={thCls}>
                    For
                  </th>
                  <th scope="col" className={thCls}>
                    Paid by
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
                {rows.map((e) => (
                  <ExpenseRow key={e.id} e={e} {...rowProps} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ExpenseDrawer
        expenseId={drawer.shown}
        open={Boolean(search.expense)}
        onOpenChange={(o) => {
          if (!o) drawer.close();
        }}
        onEdit={rowProps.onEdit}
        onDelete={rowProps.onDelete}
      />
      {t &&
        (t.kind === "delete" ? (
          <DeleteExpenseModal
            key={task.key}
            expense={t.expense}
            open={task.open}
            onOpenChange={(o) => {
              task.onOpenChange(o);
            }}
          />
        ) : (
          <ExpenseModal
            key={task.key}
            expense={t.kind === "edit" ? t.expense : null}
            open={task.open}
            onOpenChange={task.onOpenChange}
          />
        ))}
    </>
  );
}

/* ── Rows and cards ── */

type RowProps = {
  e: Expense;
  partnerName: (id: string) => string;
  onOpen: (id: string) => void;
  onEdit: (e: Expense) => void;
  onDelete: (e: Expense) => void;
};

function linkedTo(e: Expense, partnerName: (id: string) => string) {
  return [
    e.project,
    e.source && `${sourceLabel[e.source]}${e.campaign ? `: ${e.campaign}` : ""}`,
    e.partnerId && partnerName(e.partnerId),
  ]
    .filter(Boolean)
    .join(" · ");
}

function ExpenseMenu({ e, onOpen, onEdit, onDelete }: RowProps) {
  return (
    <RowMenu label={`More for ${e.note}`}>
      <MenuItem icon={Eye} onSelect={() => onOpen(e.id)}>
        Open details
      </MenuItem>
      <MenuItem icon={Pencil} onSelect={() => onEdit(e)}>
        Edit
      </MenuItem>
      <DropdownMenuSeparator />
      <MenuItem icon={Trash2} danger onSelect={() => onDelete(e)}>
        Delete
      </MenuItem>
    </RowMenu>
  );
}

function ExpenseRow(props: RowProps) {
  const { e, partnerName, onOpen } = props;
  const linked = linkedTo(e, partnerName);
  return (
    <tr onClick={() => onOpen(e.id)} className={rowCls}>
      <td className="max-w-80">
        <Link
          to="/admin/finance/expenses"
          search={{ expense: e.id }}
          onClick={onPlainClick(() => onOpen(e.id))}
          className={nameLink}
        >
          {e.note}
        </Link>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {categoryLabel[e.category]}
          {e.hasReceipt && (
            <>
              <span aria-hidden>·</span>
              <Paperclip className="size-3" aria-hidden />
              <span>Receipt</span>
            </>
          )}
        </span>
      </td>
      <td className="whitespace-nowrap text-right font-semibold tabular-nums">
        {money(e.amount, e.currency)}
      </td>
      <td className="max-w-56">
        {linked ? (
          <span className="line-clamp-2">{linked}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="whitespace-nowrap">
        {e.paidBy ?? <span className="text-muted-foreground">{paidByLabel(e)}</span>}
      </td>
      <td className="whitespace-nowrap tabular-nums text-muted-foreground">
        {fmtDay(e.date)}
        <span className="block text-xs">
          {e.createdBy}
          {e.updatedAt ? ", edited" : ""}
        </span>
      </td>
      <td className="text-right" onClick={stop}>
        <ExpenseMenu {...props} />
      </td>
    </tr>
  );
}

function ExpenseCard(props: RowProps) {
  const { e, partnerName, onOpen } = props;
  const linked = linkedTo(e, partnerName);
  return (
    <li className={cardCls}>
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpen(e.id)}
          className={cn(
            "min-w-0 break-words rounded-sm text-left text-base font-semibold after:absolute after:inset-0 after:rounded-3xl",
            ring,
          )}
        >
          {e.note}
        </button>
        <span className="shrink-0 text-base font-semibold tabular-nums">
          {money(e.amount, e.currency)}
        </span>
      </div>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {categoryLabel[e.category]} · {fmtDay(e.date)}
        {e.paidBy ? ` · Paid by ${e.paidBy}` : ""}
        {e.hasReceipt ? " · Receipt" : ""}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-sm">
          {linked || <span className="text-muted-foreground">Nothing in particular</span>}
        </span>
        <div className="relative z-10">
          <ExpenseMenu {...props} />
        </div>
      </div>
    </li>
  );
}
