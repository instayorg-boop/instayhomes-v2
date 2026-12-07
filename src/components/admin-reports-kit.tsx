// Small pieces shared by the Overview, Reports, Blog posts and Activity log pages, in the same
// public-site style as the Users page: one toolbar row (search, one chip menu, Filters), lists that
// are tables on desktop and cards on phones, and drawers that follow a URL search param.
import {
  CalendarDays,
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { press } from "@/components/admin-overlay";
import { ring } from "@/components/admin-users-kit";
import { cn } from "@/lib/utils";

/** Clicks on buttons, links and menus inside a row shouldn't also open the row. */
export const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/** A plain click (not cmd/ctrl/shift, not middle button): handle it here instead of following the link. */
export const plainClick = (e: MouseEvent) =>
  !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;

/** The page title, a grey line under it and the page's buttons on the right (full width on phones). */
export function OpsHeader({
  title,
  sub,
  eyebrow,
  children,
}: {
  title: ReactNode;
  sub?: ReactNode;
  eyebrow?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow}
        <h1 className="text-[30px] font-medium leading-tight tracking-[-0.045em] md:text-[36px]">
          {title}
        </h1>
        {sub && <p className="mt-1 text-pretty text-[15px] text-muted-foreground">{sub}</p>}
      </div>
      {children && <div className="flex gap-2 [&>*]:flex-1 md:[&>*]:flex-none">{children}</div>}
    </div>
  );
}

/** The round grey search field at the start of the toolbar. */
export function SearchField({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  placeholder: string;
}) {
  return (
    <div className="relative min-w-0 flex-1 md:max-w-96">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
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

/** "Filters" with a count of what's on. Opens a ResponsiveModal. Icon only on phones. */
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

/** The grey line under the toolbar: a hint, or how many match and a Clear button. */
export function ToolbarNote({
  shown,
  total,
  filtered,
  hint,
  onClear,
}: {
  shown: number;
  total: number;
  filtered: boolean;
  hint?: ReactNode;
  onClear: () => void;
}) {
  if (!filtered && !hint) return null;
  return (
    <p className="mt-3 text-[13px] text-muted-foreground" aria-live="polite">
      {filtered ? (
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
        hint
      )}
    </p>
  );
}

/** A quiet box for an empty list, with a Clear filters button when filters hide everything. */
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

/** The grey sample-data line at the foot of a page. */
export function SampleNote({
  children,
  onReset,
  resetLabel = "Reset sample data",
}: {
  children: ReactNode;
  onReset?: () => void;
  resetLabel?: string;
}) {
  return (
    <p className="mt-6 text-[13px] text-muted-foreground">
      {children}{" "}
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className={cn(
            "rounded-sm font-semibold text-foreground underline underline-offset-4",
            ring,
          )}
        >
          {resetLabel}
        </button>
      )}
    </p>
  );
}

/** The table shell every list uses on desktop. */
export const tableBox = "mt-4 hidden overflow-hidden rounded-3xl border bg-card md:block";
export const thCls = "h-11 px-3 text-left font-medium first:pl-5 last:pr-5";
export const rowCls =
  "cursor-pointer border-b transition-colors duration-150 last:border-0 hover:bg-muted/50 [&>td]:align-middle";
export const menuContentCls = "min-w-56 rounded-2xl border-0 p-1.5 shadow-soft";

/** A heading inside a drawer. */
export function Section({
  title,
  children,
  action,
  className,
}: {
  title: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[17px] font-medium tracking-[-0.03em]">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** One label and value in a drawer's facts list (inside a <dl>). */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

/** A round tinted icon for a task window's header. */
export function RoundIcon({
  icon: Icon,
  tone = "bg-primary/10 text-primary",
}: {
  icon: LucideIcon;
  tone?: string;
}) {
  return (
    <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-full", tone)}>
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

/**
 * A drawer that follows a URL search param (?report=, ?entry=). Opening pushes a history entry so the
 * browser's Back closes it; closing a drawer opened from the list steps back the same way. `shown`
 * keeps the last id while the drawer slides out.
 */
export function useSearchDrawer(
  current: string | undefined,
  push: (id: string) => void,
  clear: () => void,
) {
  const router = useRouter();
  const openedHere = useRef(false);
  const [shown, setShown] = useState(current ?? null);
  if (current && current !== shown) setShown(current);
  return {
    shown,
    isOpen: Boolean(current),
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

const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const isoToDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
export const fmtIsoDay = (iso: string) =>
  isoToDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** A date picker as a soft field that opens a calendar. Value is YYYY-MM-DD, or "" for none. */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Pick a date",
  max,
  min,
  clearable,
}: {
  id: string;
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  max?: string;
  min?: string;
  clearable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const disabled = [
    ...(max ? [{ after: isoToDate(max) }] : []),
    ...(min ? [{ before: isoToDate(min) }] : []),
  ];
  return (
    <div className="relative">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          className={cn(
            "flex h-12 w-full items-center gap-3 rounded-2xl border border-transparent bg-muted px-4 text-left text-base hover:bg-foreground/[0.06] data-[state=open]:border-foreground/20 data-[state=open]:bg-background md:h-11 md:text-[15px]",
            clearable && value && "pr-12",
            press,
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className={cn("flex-1 truncate", !value && "text-muted-foreground")}>
            {value ? fmtIsoDay(value) : placeholder}
          </span>
          {!(clearable && value) && (
            <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
          )}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto rounded-2xl border-0 p-2 shadow-soft">
          <Calendar
            mode="single"
            {...(value ? { selected: isoToDate(value) } : {})}
            {...(value || max ? { defaultMonth: isoToDate(value || max!) } : {})}
            disabled={disabled}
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
      {clearable && value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear date"
          className={cn(
            "absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground",
            press,
          )}
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}

/** Saves text as a file. */
export function downloadText(name: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
