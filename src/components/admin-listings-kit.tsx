// Pieces shared by the Inventory pages (Listings, Landlords, Universities) in the public site's
// style: the one-row toolbar, list notes, drawer sections, soft fields that replace the browser's
// own number, date, file and checkbox inputs, and a small change feed.
import { IMAGE_ACCEPT } from "@/lib/db/uploads";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  X,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { press, softField } from "@/components/admin-overlay";
import { ring } from "@/components/admin-users-kit";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { AuditEntry } from "@/lib/admin-audit";
import { fmtShortDateTime } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

/** The site's ease-out curve, for Motion. */
export const easeOut = [0.23, 1, 0.32, 1] as const;

/** Clicks on buttons, links and menus inside a row shouldn't also open the row. */
export const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/** True for a plain left click: modified clicks keep the link's own behaviour (new tab…). */
export const plainClick = (e: {
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  button: number;
}) => !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0;

/* ── Page header and toolbar ── */

export function PageTop({
  title,
  sub,
  children,
}: {
  title: string;
  sub: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="text-[30px] font-medium leading-tight tracking-[-0.045em] md:text-[36px]">
          {title}
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{sub}</p>
      </div>
      {children && (
        <div className="flex gap-2 [&>*]:h-11 [&>*]:flex-1 [&>*]:px-5 [&>*]:text-sm md:[&>*]:flex-none">
          {children}
        </div>
      )}
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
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

/** "Showing 3 of 12 · Clear" under the toolbar, or a hint when nothing is filtered. */
export function ListNote({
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

export function EmptyList({
  filtered,
  onClear,
  children,
}: {
  filtered: boolean;
  onClear: () => void;
  children: ReactNode;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border px-5 py-4 text-sm">
      <span className="text-muted-foreground">{children}</span>
      {filtered && (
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

export function SampleNote({ onReset }: { onReset: () => void }) {
  return (
    <p className="mt-6 text-[13px] text-muted-foreground">
      Sample data. Changes you make are kept in this browser only.{" "}
      <button
        type="button"
        onClick={onReset}
        className={cn(
          "rounded-sm font-semibold text-foreground underline underline-offset-4",
          ring,
        )}
      >
        Reset sample data
      </button>
    </p>
  );
}

/** Table shell: a rounded card with a header row. Rows go in `children`. */
export function ListTable({
  label,
  head,
  children,
}: {
  label: string;
  head: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mt-4 hidden overflow-hidden rounded-3xl border bg-card md:block">
      <table className="w-full text-sm" aria-label={label}>
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground [&>th]:h-11 [&>th]:px-3 [&>th]:font-medium [&>th:first-child]:pl-5 [&>th:last-child]:pr-5">
            {head}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const rowCls =
  "cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/50 [&>td]:px-3 [&>td]:py-3.5 [&>td]:align-middle [&>td:first-child]:pl-5 [&>td:last-child]:pl-3 [&>td:last-child]:pr-4";
export const nameLinkCls = cn(
  "block truncate rounded-sm font-semibold underline-offset-4 hover:underline",
  ring,
);
/** The name on a phone card: a button stretched over the whole card. */
export const cardNameCls = cn(
  "min-w-0 break-words rounded-sm text-left text-base font-semibold after:absolute after:inset-0 after:rounded-3xl",
  ring,
);

/* ── Drawer pieces ── */

export function Section({
  title,
  children,
  action,
  className,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h3 className="text-[17px] font-medium tracking-[-0.03em]">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

export function RoundIcon({
  icon: Icon,
  tone = "bg-primary/10 text-primary",
  size = "md",
}: {
  icon: LucideIcon;
  tone?: string;
  size?: "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        size === "lg" ? "size-12" : "size-10",
        tone,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

/** A coloured box at the top of a drawer: what needs doing next. */
export function NextBox({
  tone,
  icon: Icon,
  title,
  children,
  actions,
}: {
  tone: "warn" | "bad" | "good" | "plain";
  icon: LucideIcon;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const bg = {
    warn: "bg-amber-50 dark:bg-amber-500/10",
    bad: "bg-red-50 dark:bg-red-500/10",
    good: "bg-emerald-50 dark:bg-emerald-500/10",
    plain: "bg-muted/70",
  }[tone];
  return (
    <section aria-label="Next step" className={cn("rounded-3xl p-5", bg)}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0 text-foreground/70" aria-hidden />
        <div className="min-w-0">
          <h3 className="font-semibold">{title}</h3>
          {children && (
            <div className="mt-1 text-pretty text-sm text-foreground/80">{children}</div>
          )}
        </div>
      </div>
      {actions && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">{actions}</div>
      )}
    </section>
  );
}

/** Changes the team made, newest first. */
export function ChangeFeed({
  entries,
  empty = "Nobody on the team has changed anything yet.",
}: {
  entries: AuditEntry[];
  empty?: string;
}) {
  if (entries.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ol className="space-y-4">
      {entries.map((e) => (
        <li key={e.id} className="border-l-2 border-border pl-4">
          <p className="text-pretty text-sm">{e.summary}</p>
          {e.reason && (
            <p className="mt-0.5 text-pretty text-[13px] text-muted-foreground">
              Reason: {e.reason}
            </p>
          )}
          <p className="mt-0.5 text-xs text-muted-foreground">
            {e.by} · {fmtShortDateTime(e.at)}
          </p>
        </li>
      ))}
    </ol>
  );
}

/** Small flat chips, e.g. amenities. */
export function Chips({ items, empty = "None" }: { items: string[]; empty?: string }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((x) => (
        <li key={x} className="rounded-full bg-muted px-3 py-1 text-[13px]">
          {x}
        </li>
      ))}
    </ul>
  );
}

/* ── Fields ── */

export function FieldLabel({
  children,
  htmlFor,
  hint,
}: {
  children: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-sm font-semibold">
          {children}
        </label>
      ) : (
        <span className="text-sm font-semibold">{children}</span>
      )}
      {hint && <span className="text-[13px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

/** A labelled soft text field. */
export function TextField({
  id,
  label,
  hint,
  note,
  className,
  ...input
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  note?: ReactNode;
  className?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <FieldLabel htmlFor={id} hint={hint}>
        {label}
      </FieldLabel>
      <input id={id} {...input} className={cn(softField, "h-12")} />
      {note && <p className="mt-2 text-[13px] text-muted-foreground">{note}</p>}
    </div>
  );
}

/**
 * A number typed into a soft text field (no browser spinners). Keeps what you type, so "-15." isn't lost,
 * and reports a number (or null when empty or not a number).
 */
export function NumberText({
  id,
  value,
  onChange,
  placeholder,
  className,
  label,
  allowNegative = true,
}: {
  id?: string;
  value: number | null;
  onChange: (v: number | null) => void;
  placeholder?: string;
  className?: string;
  label?: string;
  allowNegative?: boolean;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  useEffect(() => {
    const parsed = text.trim() === "" ? null : Number(text);
    if (parsed !== value && !(Number.isNaN(parsed) && value === null))
      setText(value === null ? "" : String(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      id={id}
      inputMode={allowNegative ? "text" : "decimal"}
      autoComplete="off"
      value={text}
      placeholder={placeholder}
      aria-label={label}
      className={cn(softField, "h-12 tabular-nums", className)}
      onChange={(e) => {
        const raw = allowNegative ? e.target.value : e.target.value.replace(/-/g, "");
        setText(raw);
        const n = raw.trim() === "" ? null : Number(raw.replace(",", "."));
        onChange(n === null || Number.isFinite(n) ? n : null);
      }}
    />
  );
}

/** "[-] 3 [+]" for a count of 0 or more. */
export function Counter({
  value,
  onChange,
  label,
  size = "md",
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  size?: "md" | "lg";
}) {
  const reduce = useReducedMotion();
  const btn = cn(
    "flex shrink-0 items-center justify-center rounded-full bg-background text-foreground shadow-[0_0_0_1px_var(--color-border)] hover:bg-foreground/5",
    size === "lg" ? "size-11" : "size-11 md:size-9",
    press,
  );
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center gap-1 rounded-full bg-muted p-1"
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={value === 0}
        aria-label={`One fewer: ${label}`}
        className={btn}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <span
        className={cn(
          "relative grid place-items-center overflow-hidden font-semibold tabular-nums",
          size === "lg" ? "h-11 w-12 text-xl" : "h-9 w-10 text-base",
        )}
        aria-live="polite"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={value}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, y: -8, transition: { duration: 0.12, ease: easeOut } }
            }
            transition={{ duration: 0.2, ease: easeOut }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        aria-label={`One more: ${label}`}
        className={btn}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/** A pill button that opens the file picker. The real file input stays hidden. */
export function FileButton({
  children,
  accept = IMAGE_ACCEPT,
  multiple,
  onFiles,
  className,
}: {
  children: ReactNode;
  accept?: string;
  multiple?: boolean;
  onFiles: (files: FileList) => void;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <button type="button" onClick={() => ref.current?.click()} className={className}>
        {children}
      </button>
    </>
  );
}

/** One on/off choice as a card with a tick. A real checkbox underneath. */
export function ToggleCard({
  checked,
  onChange,
  title,
  sub,
  disabled,
  aside,
}: {
  checked: boolean;
  onChange: (on: boolean) => void;
  title: ReactNode;
  sub?: ReactNode;
  disabled?: boolean;
  aside?: ReactNode;
}) {
  return (
    <label
      className={cn(
        "relative flex min-h-14 items-center gap-3 rounded-2xl border p-4 transition-[scale,background-color,border-color,box-shadow] duration-150 ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
        disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer active:scale-[0.98]",
        checked
          ? "border-foreground bg-foreground/[0.03] shadow-[inset_0_0_0_1px_var(--color-foreground)]"
          : !disabled && "hover:border-foreground/40",
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full transition-[background-color,box-shadow] duration-150",
          checked
            ? "bg-foreground text-background"
            : "bg-background shadow-[inset_0_0_0_1.5px_var(--color-border)]",
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        {sub && <span className="block text-[13px] text-muted-foreground">{sub}</span>}
      </span>
      {aside}
    </label>
  );
}

const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};

/** A soft field that opens a calendar. Empty means "Available now". */
export function DateChoice({
  id,
  value,
  onChange,
  emptyLabel = "Available now",
}: {
  id: string;
  value: string;
  onChange: (iso: string) => void;
  emptyLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const label = value
    ? fromIso(value).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : emptyLabel;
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
        <span className="flex-1 truncate">{label}</span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-2xl border-0 p-2 shadow-soft">
        <Calendar
          mode="single"
          selected={value ? fromIso(value) : undefined}
          defaultMonth={value ? fromIso(value) : new Date()}
          onSelect={(d) => {
            if (d) {
              onChange(toIso(d));
              setOpen(false);
            }
          }}
          className="[--cell-size:2.5rem]"
        />
        <div className="border-t px-1 pt-2">
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className={cn(
              "inline-flex min-h-10 w-full items-center justify-center rounded-full text-sm font-semibold hover:bg-muted",
              press,
            )}
          >
            {emptyLabel}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** A reason textarea with one-tap suggestions. */
export function ReasonField({
  id,
  value,
  onChange,
  suggestions = [],
  placeholder,
  error,
  optional,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  suggestions?: string[];
  placeholder: string;
  error?: string;
  optional?: boolean;
}) {
  const errId = useId();
  return (
    <div>
      <FieldLabel htmlFor={id} hint={optional ? "Optional · goes in the log" : "Goes in the log"}>
        Reason
      </FieldLabel>
      <textarea
        id={id}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        className={cn(softField, "resize-none")}
      />
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChange(s)}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-3 text-[13px] hover:border-foreground/40 md:min-h-8",
                press,
              )}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p id={errId} role="alert" className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Fades and lifts children in, for things that appear after a change (respects reduced motion). */
export function Appear({
  show,
  children,
  className,
}: {
  show: boolean;
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          className={className}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.24, ease: easeOut } }}
          exit={
            reduce
              ? { opacity: 0, transition: { duration: 0.12 } }
              : { opacity: 0, y: 4, transition: { duration: 0.15, ease: easeOut } }
          }
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
