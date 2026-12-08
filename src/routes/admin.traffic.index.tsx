import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDownLeft, Compass, Eye, Link2 } from "@/components/admin-icons";
import { adminHead, MoneyPair } from "@/components/admin-ui";
import { ChipMenu, ring } from "@/components/admin-users-kit";
import {
  allTime,
  cardCls,
  cardList,
  DateRangeMenu,
  EmptyBox,
  headPrimary,
  KeyNumbers,
  MenuItem,
  nameLink,
  onPlainClick,
  PageHead,
  pickRange,
  RowMenu,
  rowCls,
  ShowingLine,
  stop,
  tableWrap,
  thCls,
  thRight,
  useParamDrawer,
  useTask,
  type DatePick,
} from "@/components/admin-finance-kit";
import { RemoveLinkModal, SourceDrawer, TrackedLinkModal } from "@/components/admin-traffic-parts";
import { useAdminDb, type Source } from "@/lib/admin-users";
import { money, useExpenses, zero, type PerCurrency } from "@/lib/admin-finance";
import {
  costLabel,
  isSource,
  pct,
  sourceStats,
  type Campaign,
  type TrafficRow,
} from "@/lib/admin-traffic";
import { useCan } from "@/lib/admin-team";
import { cn } from "@/lib/utils";

type Search = { source?: string | undefined };

export const Route = createFileRoute("/admin/traffic/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    source: typeof s["source"] === "string" && s["source"] ? s["source"] : undefined,
  }),
  head: () =>
    adminHead("Traffic sources", "Where people come from, who pays, and what each source costs."),
  component: Traffic,
});

type View = "all" | "signups" | "spend";
type Task = { kind: "link"; source: Source } | { kind: "remove"; campaign: Campaign };

function Traffic() {
  const db = useAdminDb();
  const expenses = useExpenses();
  const can = useCan();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const goTo = useNavigate();
  const [pick, setPick] = useState<DatePick>(allTime);
  const [view, setView] = useState<View>("all");
  const task = useTask<Task>();

  const drawer = useParamDrawer(
    search.source,
    (id) => void navigate({ search: { source: id } }),
    () => void navigate({ search: {}, replace: true }),
  );

  const range = pickRange(pick);
  const all = sourceStats(db, expenses, range);
  const matches = (r: TrafficRow, v: View) =>
    v === "all" || (v === "signups" ? r.signups > 0 : r.spend.ZMW > 0 || r.spend.USD > 0);
  const rows = all.filter((r) => matches(r, view));
  const max = Math.max(1, ...all.map((r) => r.signups));
  const showRevenue = can("finance.revenue");
  const showSpend = can("finance.expenses");
  const signups = all.reduce((t, r) => t + r.signups, 0);
  const payers = all.reduce((t, r) => t + r.payers, 0);
  const spend = all.reduce<PerCurrency>(
    (t, r) => ({ ZMW: t.ZMW + r.spend.ZMW, USD: t.USD + r.spend.USD }),
    zero(),
  );

  const actions = {
    showRevenue,
    showSpend,
    max,
    onOpen: drawer.open,
    onLink: (source: Source) => task.start({ kind: "link", source }),
    onPayments: (source: Source) =>
      void goTo({
        to: "/admin/finance/payments",
        search: { source, from: range.from ?? undefined, to: range.to ?? undefined },
      }),
  };
  const t = task.task;

  return (
    <>
      <PageHead
        title="Traffic sources"
        sub="Where people heard about us, from what they told us at sign-up."
        actions={
          <button
            type="button"
            onClick={() => task.start({ kind: "link", source: "instagram" })}
            className={headPrimary}
          >
            <Link2 className="size-4" aria-hidden /> Build a tracked link
          </button>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <DateRangeMenu value={pick} onChange={setPick} wide />
        <ChipMenu
          label="Show"
          value={view}
          onChange={setView}
          allValue="all"
          options={(
            [
              ["all", "Every source"],
              ["signups", "With sign-ups"],
              ["spend", "With ad spend"],
            ] as const
          )
            .filter(([v]) => v !== "spend" || showSpend)
            .map(([v, l]) => ({
              value: v,
              label: `${l} · ${all.filter((r) => matches(r, v)).length}`,
            }))}
        />
      </div>

      <KeyNumbers
        items={[
          { label: "Sign-ups", value: signups, hint: "In these dates" },
          { label: "Paying subscribers", value: payers, hint: "Of those sign-ups" },
          {
            label: "Conversion",
            value: pct(signups ? payers / signups : null),
            hint: "Paying ÷ sign-ups",
          },
          ...(showSpend
            ? [
                {
                  label: "Ad spend",
                  value: <MoneyPair zmw={spend.ZMW} usd={spend.USD} empty={money(0, "ZMW")} />,
                  hint: "Linked in Money out",
                },
              ]
            : []),
        ]}
      />

      {view !== "all" && (
        <ShowingLine shown={rows.length} total={all.length} onClear={() => setView("all")} />
      )}

      {rows.length === 0 ? (
        <EmptyBox onClear={view !== "all" ? () => setView("all") : null}>
          No sources match.
        </EmptyBox>
      ) : (
        <>
          <ul className={cn(cardList, "mt-5")} aria-label="Traffic sources">
            {rows.map((r) => (
              <SourceCard key={r.key} r={r} {...actions} />
            ))}
          </ul>
          <div className={cn(tableWrap, "mt-5")}>
            <table className="w-full text-sm" aria-label="Traffic sources">
              <thead>
                <tr className="border-b">
                  <th scope="col" className={thCls}>
                    Source
                  </th>
                  <th scope="col" className={thCls}>
                    Sign-ups
                  </th>
                  <th scope="col" className={thRight}>
                    Paying
                  </th>
                  <th scope="col" className={thRight}>
                    Conversion
                  </th>
                  {showRevenue && (
                    <th scope="col" className={thRight}>
                      Revenue
                    </th>
                  )}
                  {showSpend && (
                    <th scope="col" className={thRight}>
                      Ad spend
                    </th>
                  )}
                  {showSpend && (
                    <th scope="col" className={thRight}>
                      Per subscriber
                    </th>
                  )}
                  <th scope="col" className={thCls}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <SourceRow key={r.key} r={r} {...actions} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="mt-5 max-w-3xl text-pretty text-[13px] text-muted-foreground">
        Sign-ups are people who signed up in these dates and named this source. Paying is how many
        of them have paid (refunds don't count).
        {showRevenue && " Revenue is money received in these dates from people who came this way."}
        {showSpend &&
          " Ad spend is expenses in these dates linked to the source in Money out; per subscriber is spend ÷ paying, in each currency."}
      </p>

      <SourceDrawer
        sourceId={drawer.shown}
        range={range}
        open={Boolean(search.source)}
        onOpenChange={(o) => {
          if (!o) drawer.close();
        }}
        onBuildLink={actions.onLink}
        onRemoveLink={(campaign) => task.start({ kind: "remove", campaign })}
      />
      {t?.kind === "link" && (
        <TrackedLinkModal
          key={task.key}
          source={t.source}
          open={task.open}
          onOpenChange={task.onOpenChange}
        />
      )}
      {t?.kind === "remove" && (
        <RemoveLinkModal
          key={task.key}
          campaign={t.campaign}
          open={task.open}
          onOpenChange={task.onOpenChange}
        />
      )}
    </>
  );
}

/* ── Rows and cards ── */

type RowProps = {
  r: TrafficRow;
  showRevenue: boolean;
  showSpend: boolean;
  max: number;
  onOpen: (id: string) => void;
  onLink: (s: Source) => void;
  onPayments: (s: Source) => void;
};

function SourceMenu({ r, showRevenue, onOpen, onLink, onPayments }: RowProps) {
  const id = r.key;
  return (
    <RowMenu label={`More for ${r.label}`}>
      <MenuItem icon={Eye} onSelect={() => onOpen(id)}>
        Open details
      </MenuItem>
      {isSource(id) && (
        <MenuItem icon={Link2} onSelect={() => onLink(id)}>
          Build a tracked link
        </MenuItem>
      )}
      {isSource(id) && showRevenue && (
        <MenuItem icon={ArrowDownLeft} onSelect={() => onPayments(id)}>
          See their payments
        </MenuItem>
      )}
    </RowMenu>
  );
}

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-1 w-24 overflow-hidden rounded-full bg-subtle" aria-hidden>
      <div
        className="h-full rounded-full"
        style={{ width: `${(value / max) * 100}%`, background: "var(--chart-1)" }}
      />
    </div>
  );
}

function SourceRow(props: RowProps) {
  const { r, showRevenue, showSpend, max, onOpen } = props;
  return (
    <tr onClick={() => onOpen(r.key)} className={rowCls}>
      <td>
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted-foreground">
            <Compass className="size-4" aria-hidden />
          </span>
          <Link
            to="/admin/traffic"
            search={{ source: r.key }}
            onClick={onPlainClick(() => onOpen(r.key))}
            className={nameLink}
          >
            {r.label}
          </Link>
        </div>
      </td>
      <td>
        <div className="flex items-center gap-3">
          <span className="w-8 text-right tabular-nums">{r.signups}</span>
          <Bar value={r.signups} max={max} />
        </div>
      </td>
      <td className="text-right tabular-nums">{r.payers}</td>
      <td className="text-right tabular-nums">{pct(r.conversion)}</td>
      {showRevenue && (
        <td className="text-right">
          <MoneyPair
            zmw={r.revenue.ZMW}
            usd={r.revenue.USD}
            empty={money(0, "ZMW")}
            className="justify-end"
          />
        </td>
      )}
      {showSpend && (
        <td className="text-right">
          <MoneyPair
            zmw={r.spend.ZMW}
            usd={r.spend.USD}
            empty={money(0, "ZMW")}
            className="justify-end"
          />
        </td>
      )}
      {showSpend && (
        <td className="whitespace-nowrap text-right text-muted-foreground">{costLabel(r)}</td>
      )}
      <td className="text-right" onClick={stop}>
        <SourceMenu {...props} />
      </td>
    </tr>
  );
}

function SourceCard(props: RowProps) {
  const { r, showRevenue, showSpend, max, onOpen } = props;
  return (
    <li className={cardCls}>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpen(r.key)}
          className={cn(
            "min-w-0 rounded-sm text-left text-sm font-medium after:absolute after:inset-0 after:rounded-2xl",
            ring,
          )}
        >
          {r.label}
        </button>
        <span className="text-sm tabular-nums text-muted-foreground">{pct(r.conversion)} pay</span>
      </div>
      <div className="mt-2 flex items-center gap-3 text-[13px] text-muted-foreground">
        <span className="tabular-nums">
          {r.signups} sign-up{r.signups === 1 ? "" : "s"} · {r.payers} paying
        </span>
        <Bar value={r.signups} max={max} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="min-w-0 text-sm">
          {showRevenue && (
            <MoneyPair
              zmw={r.revenue.ZMW}
              usd={r.revenue.USD}
              empty={money(0, "ZMW")}
              className="font-medium"
            />
          )}
          {showSpend && (r.spend.ZMW || r.spend.USD) ? (
            <span className="text-muted-foreground">
              {" "}
              · spent <MoneyPair zmw={r.spend.ZMW} usd={r.spend.USD} />
            </span>
          ) : null}
        </span>
        <div className="relative z-10">
          <SourceMenu {...props} />
        </div>
      </div>
    </li>
  );
}
