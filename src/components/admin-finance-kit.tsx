// Pieces shared by the Money pages (Finance, Money in, Money out, Promo codes, Partners, Traffic
// sources), in the same public-site style as the Users and Team pages: soft filled fields, round
// pills, rounded-3xl cards, one toolbar row, flat badges and "⋯" menus.
import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  Copy,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  X,
  type AdminIcon,
} from "@/components/admin-icons";
import { toast } from "sonner";
import { primaryButton, press, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import { iconPill, ring } from "@/components/admin-users-kit";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  ALL_TIME,
  fmtDay,
  money,
  monthLabel,
  monthRange,
  monthsBetween,
  readFileAsDataUrl,
  RECEIPT_WARN_BYTES,
  TODAY,
  addMonths,
  type PerCurrency,
  type Range,
} from "@/lib/admin-finance";
import type { Currency } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export { MenuItem } from "@/components/admin-users-drawer";

/** The ease every custom animation on these pages uses. */
export const easeOut = [0.23, 1, 0.32, 1] as const;

/** Clicks on buttons, links and menus inside a row shouldn't also open the row. */
export const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/** A link inside a row or drawer that opens another record. */
export const quietLink = cn(
  "rounded-sm font-semibold text-foreground underline-offset-4 hover:underline",
  ring,
);
export const nameLink = cn(
  "block truncate rounded-sm text-left font-semibold underline-offset-4 hover:underline",
  ring,
);

/* ── Page header ── */

export function PageHead({
  title,
  sub,
  back,
  actions,
}: {
  title: ReactNode;
  sub?: ReactNode;
  back?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && <div className="mb-2">{back}</div>}
        <h1 className="text-[30px] font-medium leading-tight tracking-[-0.045em] md:text-[36px]">
          {title}
        </h1>
        {sub && <p className="mt-1 text-pretty text-[15px] text-muted-foreground">{sub}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap gap-2 [&>*]:min-w-36 [&>*]:flex-1 [&>*]:whitespace-nowrap md:[&>*]:min-w-0 md:[&>*]:flex-none">
          {actions}
        </div>
      )}
    </div>
  );
}

/** Header buttons: a little smaller than the window buttons. */
export const headPrimary = cn(primaryButton, "h-11 px-5 text-sm");
export const headSecondary = cn(secondaryButton, "h-11 px-5 text-sm");

/* ── Toolbar ── */

export function SearchField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="relative min-w-0 flex-1 md:max-w-80">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        className="h-11 w-full rounded-full border border-transparent bg-muted pl-11 pr-10 text-[15px] outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-muted-foreground/80 focus:border-foreground/20 focus:bg-background focus:shadow-[0_0_0_4px_var(--color-muted)] md:h-10 md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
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
  );
}

export function FiltersButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={count > 0 ? `Filters, ${count} on` : "Filters"}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-full border bg-background text-[13px] font-medium md:size-auto md:h-10 md:px-4",
        count > 0 && "border-foreground",
        press,
      )}
    >
      <SlidersHorizontal className="size-4" aria-hidden />{" "}
      <span className="hidden md:inline">Filters</span>
      {count > 0 && (
        <span className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] font-semibold tabular-nums text-background">
          {count}
        </span>
      )}
    </button>
  );
}

/** The Filters window: option pills, two columns on desktop. */
export function FiltersModal({
  open,
  onOpenChange,
  onClear,
  shown,
  noun,
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onClear: () => void;
  shown: number;
  noun: [string, string];
  children: ReactNode;
}) {
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Filters"
      description="Narrow the list down. Changes apply straight away."
      footer={
        <>
          <button type="button" onClick={onClear} className={secondaryButton}>
            Clear
          </button>
          <button type="button" onClick={() => onOpenChange(false)} className={primaryButton}>
            Show {shown} {shown === 1 ? noun[0] : noun[1]}
          </button>
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-2 md:gap-x-10">{children}</div>
    </ResponsiveModal>
  );
}

/** "Showing 3 of 12 · Clear" under the toolbar, when something narrows the list. */
export function ShowingLine({
  shown,
  total,
  onClear,
  children,
}: {
  shown: number;
  total: number;
  onClear?: (() => void) | null;
  children?: ReactNode;
}) {
  return (
    <p className="mt-3 text-[13px] text-muted-foreground" aria-live="polite">
      {onClear ? (
        <>
          Showing {shown} of {total} ·{" "}
          <button
            type="button"
            onClick={onClear}
            className={cn(
              "rounded-sm font-semibold text-foreground underline underline-offset-4",
              ring,
            )}
          >
            Clear
          </button>
        </>
      ) : (
        children
      )}
    </p>
  );
}

export function EmptyBox({
  children,
  onClear,
}: {
  children: ReactNode;
  onClear?: (() => void) | null;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border px-5 py-4 text-sm">
      <span className="text-muted-foreground">{children}</span>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className={cn(
            "min-h-10 rounded-full px-2 font-semibold underline underline-offset-4",
            press,
          )}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

/* ── Tables (desktop) ── */

export const tableWrap = "mt-4 hidden overflow-hidden rounded-3xl border bg-card md:block";
export const thCls =
  "h-11 px-3 text-left text-xs font-medium text-muted-foreground first:pl-5 last:pr-5";
export const thRight = cn(thCls, "text-right");
export const rowCls =
  "cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/50 [&>td]:px-3 [&>td]:py-3.5 [&>td]:align-middle [&>td:first-child]:pl-5 [&>td:last-child]:pl-3 [&>td:last-child]:pr-4";
export const cardList = "mt-4 space-y-3 md:hidden";
export const cardCls = "relative rounded-3xl border bg-card p-4";

/** A name inside a row: a real link for keyboard users and new tabs; a plain click opens the drawer. */
export function onPlainClick(open: () => void) {
  return (e: MouseEvent) => {
    stop(e);
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      open();
    }
  };
}

/** "⋯" menu for a row or card. Clicks inside don't reach the row. */
export function RowMenu({
  label,
  children,
  soft,
}: {
  label: string;
  children: ReactNode;
  soft?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onClick={stop}
        onKeyDown={stop}
        aria-label={label}
        className={cn(iconPill, soft && "bg-muted hover:bg-foreground/10")}
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-56 rounded-2xl border-0 p-1.5 shadow-soft"
        onClick={stop}
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── Key numbers: a few big figures in one soft card ── */

export type KeyNumber = { label: string; value: ReactNode; hint?: ReactNode; attention?: boolean };
export function KeyNumbers({
  items,
  className,
  compact,
}: {
  items: KeyNumber[];
  className?: string;
  compact?: boolean;
}) {
  const cols = compact
    ? items.length >= 3
      ? "grid-cols-3"
      : "grid-cols-2"
    : items.length >= 4
      ? "grid-cols-2 lg:grid-cols-4"
      : items.length === 3
        ? "sm:grid-cols-3"
        : items.length === 2
          ? "sm:grid-cols-2"
          : "";
  return (
    <dl
      className={cn(
        "grid",
        compact ? "gap-2" : "gap-px overflow-hidden rounded-3xl bg-border/70",
        cols,
        className,
      )}
    >
      {items.map((k) => (
        <div
          key={k.label}
          className={cn(
            "min-w-0 bg-muted/60",
            compact ? "rounded-2xl px-4 py-4" : "px-5 py-5 md:px-6 md:py-6",
          )}
        >
          <dt className="text-[13px] font-medium text-muted-foreground">{k.label}</dt>
          <dd
            className={cn(
              "mt-1.5 font-medium leading-tight tracking-[-0.04em] tabular-nums",
              compact ? "text-[20px]" : "text-[24px] md:text-[28px]",
              k.attention && "text-amber-800 dark:text-amber-300",
            )}
          >
            {k.value}
          </dd>
          {k.hint && (
            <dd className="mt-1 text-pretty text-[13px] text-muted-foreground">{k.hint}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

/**
 * Kwacha and dollars side by side, for amounts that can go below zero (profit, owed). The shared
 * MoneyPair writes -50 as "K-50"; this uses the finance `money` helper. Both zero shows "K0".
 */
export function SignedMoneyPair({ value, className }: { value: PerCurrency; className?: string }) {
  if (!value.ZMW && !value.USD)
    return <span className={cn("tabular-nums", className)}>{money(0, "ZMW")}</span>;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5 tabular-nums", className)}>
      {!!value.ZMW && <span>{money(value.ZMW, "ZMW")}</span>}
      {!!value.ZMW && !!value.USD && (
        <span className="text-muted-foreground" aria-label="and">
          ·
        </span>
      )}
      {!!value.USD && <span>{money(value.USD, "USD")}</span>}
    </span>
  );
}

/* ── Drawer pieces ── */

export function Section({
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
        <h3 className="text-[17px] font-medium tracking-[-0.03em]">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Facts({ children }: { children: ReactNode }) {
  return <dl className="space-y-2.5 text-sm">{children}</dl>;
}
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

export function RoundIcon({
  icon: Icon,
  tone = "bg-primary/10 text-primary",
}: {
  icon: AdminIcon;
  tone?: string;
}) {
  return (
    <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-full", tone)}>
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

/** Small list rows inside a drawer (payouts, people, links). */
export const miniList = "divide-y rounded-2xl border";
export const miniRow = "flex items-center gap-3 px-4 py-3 text-sm";

export function ErrorNote({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {children}
    </p>
  );
}
export function WarnNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {children}
    </p>
  );
}

/* ── The drawer follows a search param; opening pushes history, so Back closes it ── */

export function useParamDrawer(
  current: string | undefined,
  push: (id: string) => void,
  clear: () => void,
) {
  const router = useRouter();
  const openedHere = useRef(false);
  // Keep the last record while the drawer slides out.
  const [shown, setShown] = useState<string | null>(current ?? null);
  if (current && current !== shown) setShown(current);
  return {
    shown,
    open: (id: string) => {
      openedHere.current = true;
      push(id);
    },
    close: () => {
      if (openedHere.current) {
        openedHere.current = false;
        router.history.back();
      } else clear();
    },
  };
}

/* ── Copy with a tick ── */

export function useCopy() {
  return (text: string, what: string) => {
    void navigator.clipboard?.writeText(text).then(
      () => toast.success(`${what} copied`),
      () => toast.error("Couldn't copy"),
    );
  };
}

/** A copy button whose icon turns into a tick for a moment. */
export function CopyButton({
  text,
  label,
  what,
  className,
  children,
}: {
  text: string;
  label: string;
  what: string;
  className?: string;
  children?: ReactNode;
}) {
  const copy = useCopy();
  const reduce = useReducedMotion();
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onClick = (e: MouseEvent) => {
    stop(e);
    copy(text, what);
    setDone(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1400);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={children ? undefined : label}
      className={cn(
        children
          ? "inline-flex h-11 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-foreground/10 md:h-9"
          : iconPill,
        press,
        className,
      )}
    >
      <span className="relative grid size-4 place-items-center">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={done ? "done" : "copy"}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0.1 } }
                : {
                    opacity: 0,
                    scale: 0.6,
                    filter: "blur(2px)",
                    transition: { duration: 0.12, ease: easeOut },
                  }
            }
            transition={{ duration: 0.2, ease: easeOut }}
            className="grid place-items-center"
          >
            {done ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <Copy className="size-4" aria-hidden />
            )}
          </motion.span>
        </AnimatePresence>
      </span>
      {children}
    </button>
  );
}

/* ── A small segmented switch with a sliding fill ── */

export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  id,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  id: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full bg-muted p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative h-10 rounded-full px-4 text-[13px] font-medium transition-[color] duration-150 md:h-8 md:px-3.5",
              ring,
              on ? "text-background" : "text-foreground/80 hover:text-foreground",
            )}
          >
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-full bg-foreground"
                transition={reduce ? { duration: 0 } : { duration: 0.25, ease: easeOut }}
                aria-hidden
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ── Pick several: pills that fill dark with a tick (toggle buttons) ── */

export function TogglePills<T extends string>({
  label,
  values,
  onChange,
  options,
  hint,
}: {
  label: string;
  values: T[];
  onChange: (v: T[]) => void;
  options: { value: T; label: ReactNode; note?: ReactNode }[];
  hint?: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-2 flex w-full items-baseline justify-between gap-3 text-sm font-semibold">
        {label}{" "}
        {hint && <span className="text-[13px] font-normal text-muted-foreground">{hint}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = values.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(on ? values.filter((x) => x !== o.value) : [...values, o.value])
              }
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-left text-sm font-medium md:min-h-10",
                press,
                on ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10",
              )}
            >
              {on && <Check className="-ml-0.5 size-4 shrink-0" aria-hidden />}
              <span>
                {o.label}
                {o.note && (
                  <span
                    className={cn(
                      "ml-1.5 text-xs",
                      on ? "text-background/70" : "text-muted-foreground",
                    )}
                  >
                    {o.note}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ── Money and currency fields ── */

export function MoneyInput({
  id,
  currency,
  value,
  onChange,
  invalid,
}: {
  id: string;
  currency: Currency;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
}) {
  return (
    <div className="relative">
      <span
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted-foreground"
        aria-hidden
      >
        {currency === "ZMW" ? "K" : "$"}
      </span>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
        aria-invalid={invalid || undefined}
        className={cn(softFieldCls, "h-12 pl-9 tabular-nums")}
      />
    </div>
  );
}
export const softFieldCls =
  "block w-full rounded-2xl border border-transparent bg-muted px-4 py-3 text-base outline-none transition-[background-color,border-color,box-shadow] duration-150 ease-out placeholder:text-muted-foreground/80 focus:border-foreground/20 focus:bg-background focus:shadow-[0_0_0_4px_var(--color-muted)]";

export const currencyOptions: { value: Currency; label: string }[] = [
  { value: "ZMW", label: "Kwacha (K)" },
  { value: "USD", label: "Dollars ($)" },
];

/** Parses "1,250" or "1 250.50". NaN when it isn't a number. */
export const parseAmount = (s: string) => (s.trim() ? Number(s.replace(/[,\s]/g, "")) : NaN);

/* ── Dates ── */

const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
const lastDate = fromIso(TODAY);

/** One date: a soft field that opens a calendar. Value is YYYY-MM-DD. Days after today are off. */
export function DayField({
  id,
  value,
  onChange,
  allowFuture,
}: {
  id: string;
  value: string;
  onChange: (iso: string) => void;
  allowFuture?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        className={cn(
          "flex h-12 w-full items-center gap-3 rounded-2xl border border-transparent bg-muted px-4 text-left text-base hover:bg-foreground/[0.06] data-[state=open]:border-foreground/20 data-[state=open]:bg-background",
          press,
        )}
      >
        <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1 truncate whitespace-nowrap tabular-nums">
          {value ? fmtDay(value) : "Pick a date"}
        </span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-2xl border-0 p-2 shadow-soft">
        <Calendar
          mode="single"
          selected={value ? fromIso(value) : undefined}
          defaultMonth={value ? fromIso(value) : lastDate}
          disabled={allowFuture ? undefined : { after: lastDate }}
          onSelect={(d) => {
            if (d) {
              onChange(toIso(d));
              setOpen(false);
            }
          }}
          className="[--cell-size:2.5rem]"
        />
      </PopoverContent>
    </Popover>
  );
}

/** A date range: "all", a month ("2026-11") or "custom" from/to. */
export type DatePick = { preset: string; from: string; to: string };
export const allTime: DatePick = { preset: "all", from: "", to: "" };
export const thisMonth: DatePick = { preset: TODAY.slice(0, 7), from: "", to: "" };
export const pickRange = (p: DatePick): Range =>
  p.preset === "all"
    ? ALL_TIME
    : p.preset === "custom"
      ? { from: p.from || null, to: p.to || null }
      : monthRange(p.preset);
const longMonth = (m: string) =>
  new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
export const pickLabel = (p: DatePick) =>
  p.preset === "all"
    ? "All time"
    : p.preset === "custom"
      ? `${p.from ? fmtDay(p.from) : "Start"} – ${p.to ? fmtDay(p.to) : "today"}`
      : longMonth(p.preset);
/** From a URL's ?from=&to=, else the fallback. */
export const pickFromSearch = (
  from: string | undefined,
  to: string | undefined,
  fallback: DatePick,
): DatePick => (from || to ? { preset: "custom", from: from ?? "", to: to ?? "" } : fallback);

/** The date control in the toolbar: quick months on the left, a range calendar on the right. Icon only on phones unless `wide`. */
export function DateRangeMenu({
  value,
  onChange,
  wide,
}: {
  value: DatePick;
  onChange: (p: DatePick) => void;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ from: Date | undefined; to: Date | undefined } | undefined>(
    undefined,
  );
  const months = monthsBetween(addMonths(TODAY.slice(0, 7), -11), TODAY).reverse();
  const on = value.preset !== "all";
  const choose = (p: DatePick) => {
    onChange(p);
    setOpen(false);
  };
  const label = pickLabel(value);
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o)
          setDraft(
            value.preset === "custom" && value.from
              ? { from: fromIso(value.from), to: value.to ? fromIso(value.to) : undefined }
              : undefined,
          );
      }}
    >
      <PopoverTrigger
        aria-label={`Dates: ${label}`}
        className={cn(
          "inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border text-[13px] font-medium md:h-10 md:w-auto md:px-4",
          wide ? "px-4" : "w-11",
          press,
          on
            ? "border-foreground bg-foreground text-background"
            : "bg-background hover:border-foreground/40",
        )}
      >
        <CalendarDays className="size-4" aria-hidden />
        <span className={cn(!wide && "hidden md:inline")}>{label}</span>
        <ChevronDown
          className={cn("size-3.5 opacity-70", !wide && "hidden md:block")}
          aria-hidden
        />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={16}
        className="w-auto max-w-[calc(100vw-2rem)] rounded-3xl border-0 p-2 shadow-soft"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <div
            className="flex gap-1 overflow-x-auto p-1 sm:w-44 sm:flex-col sm:overflow-visible"
            role="group"
            aria-label="Quick dates"
          >
            {[
              { preset: "all", label: "All time" },
              ...months.map((m) => ({ preset: m, label: monthLabel(m) })),
            ].map((o) => {
              const sel = value.preset === o.preset;
              return (
                <button
                  key={o.preset}
                  type="button"
                  aria-pressed={sel}
                  onClick={() => choose({ preset: o.preset, from: "", to: "" })}
                  className={cn(
                    "flex min-h-10 shrink-0 items-center justify-between gap-2 rounded-xl px-3 text-left text-sm",
                    press,
                    sel ? "bg-foreground font-semibold text-background" : "hover:bg-muted",
                  )}
                >
                  {o.label}
                  {sel && <Check className="hidden size-4 sm:block" aria-hidden />}
                </button>
              );
            })}
          </div>
          <div className="border-t pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
            <p className="px-3 pt-2 text-[13px] font-semibold">Or pick dates</p>
            <Calendar
              mode="range"
              selected={draft?.from ? { from: draft.from, to: draft.to } : undefined}
              defaultMonth={draft?.from ?? lastDate}
              disabled={{ after: lastDate }}
              onSelect={(r) => setDraft(r ? { from: r.from, to: r.to } : undefined)}
              className="[--cell-size:2.5rem]"
            />
            <div className="flex items-center justify-between gap-3 px-3 pb-2">
              <span className="text-[13px] tabular-nums text-muted-foreground">
                {draft?.from
                  ? `${fmtDay(toIso(draft.from))} – ${draft.to ? fmtDay(toIso(draft.to)) : "…"}`
                  : "Tap a start and an end"}
              </span>
              <button
                type="button"
                disabled={!draft?.from}
                onClick={() =>
                  draft?.from &&
                  choose({
                    preset: "custom",
                    from: toIso(draft.from),
                    to: toIso(draft.to ?? draft.from),
                  })
                }
                className={cn(
                  "inline-flex h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background hover:bg-foreground/85",
                  press,
                )}
              >
                Use these dates
              </button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ── Receipt photo: a styled picker over a hidden file input ── */

export function ReceiptPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  const [warning, setWarning] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const pick = async (file: File | undefined) => {
    setWarning("");
    if (!file) return;
    if (!file.type.startsWith("image/")) return setWarning("Pick a photo (JPG or PNG).");
    if (file.size > RECEIPT_WARN_BYTES)
      setWarning(
        `This photo is ${(file.size / 1024 / 1024).toFixed(1)} MB. Receipts are kept in this browser, which only holds a few MB, so it may not save. A smaller photo or a screenshot works better.`,
      );
    try {
      onChange(await readFileAsDataUrl(file));
    } catch {
      setWarning("Couldn't read that file.");
    }
  };
  return (
    <div className="space-y-3">
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {value ? (
        <div className="flex items-center gap-3 rounded-2xl bg-muted p-2 pr-3">
          <img src={value} alt="Receipt preview" className="size-16 rounded-xl object-cover" />
          <span className="min-w-0 flex-1 text-sm font-medium">Photo added</span>
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={cn(
              "inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold hover:bg-foreground/10 md:h-9",
              press,
            )}
          >
            Change
          </button>
          <button
            type="button"
            onClick={() => onChange(null)}
            className={cn(
              "inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold text-destructive hover:bg-destructive/10 md:h-9",
              press,
            )}
          >
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={cn(
            "flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-foreground/20 bg-muted/40 px-4 py-4 text-sm hover:border-foreground/40 hover:bg-muted",
            press,
          )}
        >
          <Camera className="size-5 text-muted-foreground" aria-hidden />
          <span className="font-semibold">Add a receipt photo</span>
          <span className="text-[13px] text-muted-foreground">JPG or PNG, optional</span>
        </button>
      )}
      {warning && <WarnNote>{warning}</WarnNote>}
    </div>
  );
}

/* ── One task window at a time. It stays mounted while it animates closed; each opening gets a fresh form. ── */

export function useTask<T>() {
  const [task, setTask] = useState<T | null>(null);
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  return {
    task,
    open,
    key,
    start: (t: T) => {
      setTask(t);
      setKey((k) => k + 1);
      setOpen(true);
    },
    onOpenChange: (o: boolean) => setOpen(o),
  };
}
