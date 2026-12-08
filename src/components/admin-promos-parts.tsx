// Promo codes: one code in a drawer (?code=UNZA25), the new-code window (landscape on desktop,
// two columns) and the pause window.
import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDownLeft, Pause, Play, Shuffle, Ticket } from "@/components/admin-icons";
import { toast } from "sonner";
import { buttonCls, inputCls, MoneyPair, ShareBar, StatusPill } from "@/components/admin-ui";
import {
  DetailDrawer,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
} from "@/components/admin-overlay";
import {
  CopyButton,
  DayField,
  ErrorNote,
  Fact,
  Facts,
  KeyNumbers,
  miniList,
  quietLink,
  RoundIcon,
  Section,
  TogglePills,
} from "@/components/admin-finance-kit";
import { Label, OptionPills, pillSoft } from "@/components/admin-users-kit";
import { fmtDay } from "@/lib/admin-finance";
import { partnerForCode, usePartners, type Partner } from "@/lib/admin-partners";
import { formatMoney, planName } from "@/lib/admin-format";
import {
  generatePromoCode,
  promoDiscount,
  promoStats,
  promoStatus,
  promoStatusLabel,
  validatePromo,
  PROMO_TODAY,
  type Promo,
  type PromoStatus,
} from "@/lib/admin-promos";
import { useCan } from "@/lib/admin-team";
import { plans, type PlanId } from "@/lib/plus";
import { cn } from "@/lib/utils";

const tone: Record<PromoStatus, string> = {
  active: "success",
  paused: "warning",
  ended: "neutral",
  scheduled: "info",
};
export function PromoPill({ p, className }: { p: Promo; className?: string }) {
  const s = promoStatus(p);
  return (
    <StatusPill
      status={tone[s]}
      label={promoStatusLabel[s]}
      {...(className ? { className } : {})}
    />
  );
}

export const partnerOf = (partners: Partner[], p: Promo) =>
  partnerForCode(partners, p.code) ?? partners.find((x) => x.id === p.partnerId) ?? null;

/* ── Drawer ── */

export function PromoDrawer({
  promo,
  code,
  open,
  onOpenChange,
  onPause,
  onResume,
}: {
  promo: Promo | null;
  code: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPause: (p: Promo) => void;
  onResume: (p: Promo) => void;
}) {
  const partners = usePartners();
  const can = useCan();
  if (!promo) {
    return (
      <DetailDrawer
        open={open && Boolean(code)}
        onOpenChange={onOpenChange}
        title="We couldn't find this code"
        icon={<RoundIcon icon={Ticket} tone="bg-subtle text-muted-foreground" />}
      >
        <p className="text-sm text-muted-foreground">
          {code ? (
            <>
              <span className="font-mono font-medium text-foreground">{code}</span> doesn't
              exist.{" "}
            </>
          ) : null}
          It may have been removed. Go back to the list to see the codes that exist.
        </p>
      </DetailDrawer>
    );
  }
  const p = promo;
  const s = promoStats(p);
  const status = promoStatus(p);
  const partner = partnerOf(partners, p);
  const split = plans
    .filter((pl) => p.plans.includes(pl.id))
    .map((pl) => ({ id: pl.id, name: pl.name, n: p.uses.filter((u) => u.plan === pl.id).length }));

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={<span className="font-mono">{p.code}</span>}
      description={`${promoDiscount(p)} · ${fmtDay(p.starts)} to ${fmtDay(p.ends)}`}
    >
      <div className="divide-y *:py-4 *:first:pt-0 *:last:pb-0">
        <div className="space-y-3">
          <PromoPill p={p} />
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton
              text={p.code}
              label={`Copy ${p.code}`}
              what={p.code}
              className="flex-1 justify-center md:flex-none"
            >
              Copy code
            </CopyButton>
            {status === "active" || status === "scheduled" ? (
              <button
                type="button"
                onClick={() => onPause(p)}
                className={cn(pillSoft, "flex-1 md:flex-none")}
              >
                <Pause className="size-4" aria-hidden /> Pause
              </button>
            ) : status === "paused" ? (
              <button
                type="button"
                onClick={() => onResume(p)}
                className={cn(pillSoft, "flex-1 md:flex-none")}
              >
                <Play className="size-4" aria-hidden /> Turn back on
              </button>
            ) : null}
            {can("finance.revenue") && (
              <Link
                to="/admin/finance/payments"
                search={{ promo: p.code }}
                className={cn(pillSoft, "flex-1 md:flex-none")}
              >
                <ArrowDownLeft className="size-4" aria-hidden /> Payments
              </Link>
            )}
          </div>
        </div>

        <KeyNumbers
          items={[
            {
              label: "Used",
              value: p.uses.length,
              hint: p.limit ? `of ${p.limit} allowed` : "No limit",
            },
            { label: "People", value: s.subscribers, hint: "Each counted once" },
            {
              label: "Revenue",
              value: <MoneyPair zmw={s.revenueZMW} usd={s.revenueUSD} empty="K0" />,
              hint: "Kept apart",
            },
          ]}
          compact
        />

        <Section title="Details">
          <Facts>
            <Fact label="Discount">{promoDiscount(p)}</Fact>
            <Fact label="Runs">
              {fmtDay(p.starts)} to {fmtDay(p.ends)}
            </Fact>
            <Fact label="Works on">{p.plans.map(planName).join(", ")}</Fact>
            <Fact label="Max uses">{p.limit ?? "No limit"}</Fact>
            <Fact label="Partner">
              {partner ? (
                <Link to="/admin/promos" search={{ partner: partner.id }} className={quietLink}>
                  {partner.name}
                </Link>
              ) : (
                <span className="text-muted-foreground">
                  None. Link one from a partner's Edit window.
                </span>
              )}
            </Fact>
          </Facts>
        </Section>

        {p.uses.length > 0 && split.length > 1 && (
          <Section title="Which plan they chose">
            <ul className="space-y-4">
              {split.map((x) => (
                <li key={x.id}>
                  <ShareBar label={x.name} value={x.n} max={p.uses.length} />
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Who used it">
          {p.uses.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nobody yet. People who pay with this code show here.
            </p>
          ) : (
            <ul className={miniList}>
              {p.uses.map((u) => (
                <li
                  key={u.email + u.date}
                  className="flex items-start justify-between gap-3 px-4 py-3 text-sm"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{u.name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {planName(u.plan)} · {fmtDay(u.date)}
                    </span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatMoney(u.amount, u.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </DetailDrawer>
  );
}

/* ── New code ── */

export function NewPromoModal({
  open,
  onOpenChange,
  existing,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  existing: Promo[];
  onCreate: (p: Promo) => void;
}) {
  const partners = usePartners();
  const [code, setCode] = useState("");
  const [type, setType] = useState<Promo["type"]>("percent");
  const [value, setValue] = useState("10");
  const [picked, setPicked] = useState<PlanId[]>(["self-service"]);
  const [limit, setLimit] = useState("");
  const [starts, setStarts] = useState(PROMO_TODAY);
  const [ends, setEnds] = useState("2026-12-31");
  const [partnerId, setPartnerId] = useState("none");
  const [error, setError] = useState("");
  const formId = "new-promo";
  const clear = () => setError("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = {
      code,
      type,
      value: Number(value),
      plans: picked,
      limit: limit.trim() ? Number(limit) : null,
      starts,
      ends,
    };
    const problem = validatePromo(existing, input);
    if (problem) return setError(problem);
    const partner = partners.find((x) => x.id === partnerId) ?? null;
    onCreate({
      ...input,
      partner: partner?.name ?? null,
      partnerId: partner?.id ?? null,
      active: true,
      uses: [],
    });
    toast.success(`${code} is ready to share`);
    onOpenChange(false);
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="New promo code"
      description="Share it with a partner or on social media. Partners can use it from the date it starts."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} className={primaryButton}>
            Create code
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className="grid gap-x-6 gap-y-4 md:grid-cols-2"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="np-code">Code</Label>
            <div className="flex gap-2">
              <input
                id="np-code"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
                  clear();
                }}
                placeholder="e.g. UNZA25"
                autoComplete="off"
                className={cn(inputCls, "min-w-0 font-mono placeholder:font-sans")}
              />
              <button
                type="button"
                onClick={() => {
                  setCode(generatePromoCode());
                  clear();
                }}
                aria-label="Make up a code"
                className={buttonCls("outline", "icon")}
              >
                <Shuffle className="size-4" aria-hidden />
              </button>
            </div>
          </div>
          <OptionPills
            label="Discount"
            value={type}
            onChange={(t) => {
              setType(t);
              clear();
            }}
            options={[
              { value: "percent", label: "Percent off" },
              { value: "fixed", label: "Kwacha off" },
            ]}
          />
          <div>
            <Label htmlFor="np-value">{type === "percent" ? "Percent off" : "Kwacha off"}</Label>
            <div className="relative">
              {type === "fixed" && (
                <span
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground"
                  aria-hidden
                >
                  K
                </span>
              )}
              <input
                id="np-value"
                inputMode="decimal"
                autoComplete="off"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value.replace(/[^\d.]/g, ""));
                  clear();
                }}
                className={cn(inputCls, "tabular-nums", type === "fixed" && "pl-7")}
              />
              {type === "percent" && (
                <span
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground"
                  aria-hidden
                >
                  %
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <TogglePills
            label="Works on"
            values={picked}
            onChange={(v) => {
              setPicked(v);
              clear();
            }}
            options={plans.map((p) => ({ value: p.id, label: p.name, note: p.price }))}
          />
          <div>
            <Label htmlFor="np-limit" hint="Optional">
              Max uses
            </Label>
            <input
              id="np-limit"
              inputMode="numeric"
              autoComplete="off"
              value={limit}
              onChange={(e) => {
                setLimit(e.target.value.replace(/\D/g, ""));
                clear();
              }}
              placeholder="No limit"
              className={cn(inputCls, "tabular-nums")}
            />
          </div>
        </div>
        <div className="space-y-4 md:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="np-starts">Starts</Label>
              <DayField
                id="np-starts"
                value={starts}
                onChange={(d) => {
                  setStarts(d);
                  clear();
                }}
                allowFuture
              />
            </div>
            <div>
              <Label htmlFor="np-ends">Ends</Label>
              <DayField
                id="np-ends"
                value={ends}
                onChange={(d) => {
                  setEnds(d);
                  clear();
                }}
                allowFuture
              />
            </div>
          </div>
          <OptionPills
            label="Belongs to a partner?"
            value={partnerId}
            onChange={setPartnerId}
            options={[
              { value: "none", label: "No" },
              ...partners.map((x) => ({ value: x.id, label: x.name })),
            ]}
          />
        </div>
        {error && (
          <div className="md:col-span-2">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}
      </form>
    </ResponsiveModal>
  );
}

/* ── Pause ── */

export function PauseModal({
  promo,
  open,
  onOpenChange,
  onConfirm,
}: {
  promo: Promo;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={`Pause ${promo.code}?`}
      description="Nobody can use it until you turn it back on. People who already paid with it keep their discount."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
            className={primaryButton}
          >
            Pause code
          </button>
        </>
      }
    >
      <p className="text-sm text-muted-foreground">
        It's been used {promo.uses.length} time{promo.uses.length === 1 ? "" : "s"}
        {promo.limit ? ` of ${promo.limit}` : ""} and runs until {fmtDay(promo.ends)}.
      </p>
    </ResponsiveModal>
  );
}
