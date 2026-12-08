// Pieces shared by the Inventory pages (Listings, Landlords, Universities), built on the admin kit:
// the one-row toolbar, list notes, drawer sections, fields that replace the browser's own number,
// date, file and checkbox inputs, and a small change feed.
import { IMAGE_ACCEPT } from "@/lib/db/uploads";
import {
  CalendarDays,
  Check,
  ChevronDown,
  FilePlus2,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  type AdminIcon,
} from "@/components/admin-icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { press } from "@/components/admin-overlay";
import {
  buttonCls,
  cardCls,
  EmptyState,
  Feed,
  FeedItem,
  focusRing,
  inputCls,
  PageHeader,
  SearchInput,
  tagCls,
  textareaCls,
  textLink,
} from "@/components/admin-ui";
import { iconPill } from "@/components/admin-users-kit";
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
  return <PageHeader title={title} sub={sub} action={children} />;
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
    <SearchInput
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      label={label}
      className="min-w-0 flex-1 md:max-w-80"
    />
  );
}

export function FiltersButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={count > 0 ? `Filters, ${count} on` : "Filters"}
      className={cn(buttonCls("outline"), "min-w-9 px-2 md:px-3.5", count > 0 && "border-foreground")}
    >
      <SlidersHorizontal className="size-4" aria-hidden />
      <span className="hidden md:inline">Filters</span>
      {count > 0 && (
        <span className="grid size-5 place-items-center rounded-full bg-foreground text-xs font-medium tabular-nums text-background">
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
    <p className="mt-3 text-[13px] tabular-nums text-muted-foreground" aria-live="polite">
      {filtered ? (
        <>
          Showing {shown} of {total} ·{" "}
          <button type="button" onClick={onClear} className={textLink}>
            Clear
          </button>
        </>
      ) : (
        hint
      )}
    </p>
  );
}

/** The empty state for a page's list. `action` shows only when nothing is filtered (the list is empty). */
export function EmptyList({
  filtered,
  onClear,
  children,
  action,
}: {
  filtered: boolean;
  onClear: () => void;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={cn(cardCls, "mt-3")}>
      <EmptyState
        icon={filtered ? Search : FilePlus2}
        title={filtered ? "No results" : "Nothing here yet"}
        action={
          filtered ? (
            <button type="button" onClick={onClear} className={buttonCls("outline", "sm")}>
              Clear filters
            </button>
          ) : (
            action
          )
        }
      >
        {children}
      </EmptyState>
    </div>
  );
}

/** Table shell: a card with a header row. Rows go in `children`. */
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
    <div className={cn(cardCls, "mt-3 hidden overflow-x-auto md:block")}>
      <table className="w-full border-collapse text-sm" aria-label={label}>
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground [&>th]:h-9 [&>th]:whitespace-nowrap [&>th]:p-2 [&>th]:font-medium [&>th:first-child]:pl-4 [&>th:last-child]:pr-4">
            {head}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const rowCls =
  "cursor-pointer border-b transition-colors duration-150 last:border-0 hover:bg-subtle [&>td]:p-2 [&>td]:align-middle [&>td:first-child]:pl-4 [&>td:last-child]:pr-4";
export const nameLinkCls = cn(
  "block truncate rounded-sm font-medium underline-offset-4 hover:underline",
  focusRing,
);
/** The name on a phone card: a button stretched over the whole card. */
export const cardNameCls = cn(
  "min-w-0 break-words rounded-sm text-left text-sm font-medium after:absolute after:inset-0 after:rounded-2xl",
  focusRing,
);

/* ── Drawer pieces ── */

/** A drawer section: split from the one above by a line. */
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
    <section className={cn("border-t pt-4 first:border-t-0 first:pt-0", className)}>
      <div className="mb-3 flex min-h-8 items-center justify-between gap-3">
        <h3 className="type-subtitle">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 text-[13px]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

/** The small round icon beside a drawer or window title. */
export function RoundIcon({
  icon: Icon,
  tone = "bg-tint text-primary",
  size = "md",
}: {
  icon: AdminIcon;
  tone?: string;
  size?: "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        size === "lg" ? "size-8" : "size-9",
        tone,
      )}
    >
      <Icon className={size === "lg" ? "size-4" : "size-5"} aria-hidden />
    </span>
  );
}

/** A tinted box at the top of a drawer: what needs doing next. */
export function NextBox({
  tone,
  icon: Icon,
  title,
  children,
  actions,
}: {
  tone: "warn" | "bad" | "good" | "plain";
  icon: AdminIcon;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const bg = {
    warn: "border-amber-600/25 bg-amber-50",
    bad: "border-red-600/20 bg-red-50",
    good: "border-emerald-600/20 bg-emerald-50",
    plain: "border-transparent bg-subtle",
  }[tone];
  return (
    <section aria-label="Next step" className={cn("rounded-xl border p-3", bg)}>
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0">
          <h3 className="text-sm font-medium">{title}</h3>
          {children && (
            <div className="mt-1 text-[13px] text-pretty text-muted-foreground">{children}</div>
          )}
        </div>
      </div>
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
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
    <Feed>
      {entries.map((e) => (
        <FeedItem
          key={e.id}
          meta={
            <>
              {e.by} · <span className="tabular-nums">{fmtShortDateTime(e.at)}</span>
            </>
          }
        >
          <p className="text-pretty">{e.summary}</p>
          {e.reason && (
            <p className="mt-0.5 text-[13px] text-pretty text-muted-foreground">
              Reason: {e.reason}
            </p>
          )}
        </FeedItem>
      ))}
    </Feed>
  );
}

/** Small flat tags, e.g. amenities. */
export function Chips({ items, empty = "None" }: { items: string[]; empty?: string }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((x) => (
        <li key={x} className={tagCls}>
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
    <div className="mb-1.5 flex items-baseline justify-between gap-3">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {children}
        </label>
      ) : (
        <span className="text-sm font-medium">{children}</span>
      )}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

/** A labelled text field. */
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
      <input id={id} {...input} className={inputCls} />
      {note && <p className="mt-1.5 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

/**
 * A number typed into a text field (no browser spinners). Keeps what you type, so "-15." isn't lost,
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
      className={cn(inputCls, "tabular-nums", className)}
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
  const btn = cn(iconPill, "text-foreground");
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex h-9 items-center gap-1 rounded-full border bg-background px-0.5"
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
          "relative grid h-8 place-items-center overflow-hidden font-medium tabular-nums",
          size === "lg" ? "w-10 text-base" : "w-8 text-sm",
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
        "relative flex min-h-14 items-center gap-3 rounded-xl border p-3 transition-[scale,background-color,border-color] duration-150 ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
        disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer active:scale-[0.98]",
        checked ? "border-primary bg-subtle" : !disabled && "hover:border-foreground/25",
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
          "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
          checked ? "border-primary bg-primary text-primary-foreground" : "bg-background",
        )}
      >
        {checked && <Check className="size-3" weight="bold" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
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

/** A field that opens a calendar. Empty means "Available now". */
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
        className={cn(inputCls, "flex items-center gap-2 text-left data-[state=open]:border-primary")}
      >
        <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
        <span className="flex-1 truncate">{label}</span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-xl p-2 shadow-lg">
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
            className={cn(buttonCls("ghost", "sm"), "w-full")}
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
        className={textareaCls}
      />
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChange(s)}
              className={cn(
                "inline-flex min-h-8 items-center rounded-full border bg-background px-3 text-[13px] hover:border-foreground/25",
                press,
              )}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p id={errId} role="alert" className="mt-1.5 text-[13px] text-destructive">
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
