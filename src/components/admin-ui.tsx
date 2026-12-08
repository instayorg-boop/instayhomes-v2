// The admin design kit. Every admin page builds from these pieces so the dashboard reads as one
// product with the public site: DM Sans, tight medium headings, quiet bordered cards, soft chips,
// ink (near-black) buttons and the brand red used only as a small accent. See docs/admin-design.md.
import {
  forwardRef,
  type ComponentProps,
  type ReactNode,
  type ThHTMLAttributes,
  type TdHTMLAttributes,
} from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Minus,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/lib/admin-format";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------------------------------------
 * Head
 * --------------------------------------------------------------------------------------------- */

export const adminHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Instayhomes admin` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Instayhomes admin` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ],
});

/* ------------------------------------------------------------------------------------------------
 * Shared class strings
 * --------------------------------------------------------------------------------------------- */

/** Visible keyboard focus, the same everywhere. */
export const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** A plain text link inside admin content: ink, underlined on hover. Never brand red (fails contrast). */
export const textLink = cn(
  "rounded-sm font-medium text-foreground underline-offset-4 hover:underline",
  focusRing,
);

/** A quieter link, e.g. "See all" in a card header. */
export const mutedLink = cn(
  "rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground",
  focusRing,
);

/** Native <select> in a filter bar (compact). */
export const selectCls = cn(
  "h-9 rounded-lg border bg-background px-3 text-sm text-foreground shadow-xs transition-colors hover:border-foreground/25",
  "focus-visible:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20",
);

/** Native <select> inside a form or dialog (full width, taller). */
export const fieldSelectCls = cn(selectCls, "h-10 w-full");

/** The card surface. Use for anything that sits on the canvas. */
export const cardCls = "rounded-xl border bg-card text-card-foreground shadow-xs";

/** Wrap a card in a Link with this to make the whole card clickable. */
export const cardLinkCls = cn("group block h-full rounded-xl [&>*]:h-full", focusRing);

/* ------------------------------------------------------------------------------------------------
 * Page structure
 * --------------------------------------------------------------------------------------------- */

/**
 * Top of every page. `eyebrow` sits above the title (a BackLink on detail pages), `meta` sits
 * beside the title (status chips), `action` is the page's buttons (put them in a Toolbar).
 */
export function PageHeader({
  title,
  sub,
  action,
  eyebrow,
  meta,
  leading,
}: {
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  eyebrow?: ReactNode;
  meta?: ReactNode;
  /** Something before the title, such as an Avatar on a person's page. */
  leading?: ReactNode;
}) {
  return (
    <header className="mb-6 md:mb-8">
      {eyebrow && <div className="mb-3">{eyebrow}</div>}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          {leading}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="min-w-0 text-[26px] font-medium leading-tight tracking-[-0.035em] text-balance wrap-anywhere text-foreground md:text-[28px]">
                {title}
              </h1>
              {meta}
            </div>
            {sub && <p className="mt-1 text-sm text-pretty text-muted-foreground">{sub}</p>}
          </div>
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </div>
    </header>
  );
}

/** "← All users" above a detail page's title. Takes the same props as a router Link. */
export function BackLink({
  children,
  className,
  ...props
}: LinkProps & { children: ReactNode; className?: string }) {
  return (
    <Link
      {...props}
      className={cn(
        "-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm text-muted-foreground hover:text-foreground",
        focusRing,
        className,
      )}
    >
      <ChevronRight className="size-4 rotate-180" aria-hidden /> {children}
    </Link>
  );
}

/** A heading for a group of content inside a page or card. */
export function SectionHeader({
  title,
  description,
  action,
  as: Heading = "h2",
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-2", className)}>
      <div className="min-w-0">
        <Heading className="text-[15px] font-semibold leading-6 text-foreground">{title}</Heading>
        {description && (
          <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

/**
 * A card with an optional header. `flush` drops the body padding so a table or list can run
 * edge to edge (the header keeps its padding and gets a bottom border).
 */
export function Panel({
  title,
  description,
  children,
  action,
  className,
  flush = false,
  footer,
}: {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
  flush?: boolean;
  footer?: ReactNode;
}) {
  return (
    <section
      className={cn(cardCls, "min-w-0", !flush && "p-5", flush && "overflow-hidden", className)}
    >
      {title && (
        <SectionHeader
          title={title}
          description={description}
          action={action}
          className={flush ? "border-b px-5 py-4" : "mb-4"}
        />
      )}
      {children}
      {footer && (
        <div className={cn("border-t text-sm", flush ? "px-5 py-3" : "-mx-5 -mb-5 mt-5 px-5 py-3")}>
          {footer}
        </div>
      )}
    </section>
  );
}

/** Main column and a narrower side column (details, notes). Stacks on smaller screens. */
export function DetailLayout({
  children,
  aside,
  className,
}: {
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]", className)}>
      <div className="min-w-0 space-y-6">{children}</div>
      {aside && <aside className="min-w-0 space-y-6">{aside}</aside>}
    </div>
  );
}

/** A row of buttons. Wraps on small screens. */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-2", className)}>{children}</div>;
}

/** The page's main action: an ink button, like "I'm a landlord" on the public site. Same props as Button. */
export const ActionButton = forwardRef<HTMLButtonElement, ComponentProps<typeof Button>>(
  function ActionButton({ className, variant, ...props }, ref) {
    return (
      <Button
        ref={ref}
        variant={variant}
        className={cn(
          "rounded-lg",
          (!variant || variant === "default") &&
            "bg-foreground text-background shadow-xs hover:bg-foreground/85",
          variant === "outline" && "shadow-xs",
          className,
        )}
        {...props}
      />
    );
  },
);

/* ------------------------------------------------------------------------------------------------
 * Numbers
 * --------------------------------------------------------------------------------------------- */

export type Trend = {
  /** What to show, e.g. "+12%" or "3 more". */
  value: string;
  direction: "up" | "down" | "flat";
  /** Whether this direction is good news. Defaults to up = good. Decides the colour. */
  good?: boolean;
  /** Context after the value, e.g. "vs last month". */
  label?: string;
};

function TrendLine({ trend }: { trend: Trend }) {
  const good = trend.good ?? trend.direction === "up";
  const Icon =
    trend.direction === "up" ? ArrowUpRight : trend.direction === "down" ? ArrowDownRight : Minus;
  const tone =
    trend.direction === "flat"
      ? "text-muted-foreground"
      : good
        ? "text-emerald-700 dark:text-emerald-400"
        : "text-red-700 dark:text-red-400";
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs">
      <span className={cn("inline-flex items-center gap-0.5 font-semibold tabular-nums", tone)}>
        <Icon className="size-3.5" aria-hidden />
        {trend.value}
      </span>
      {trend.label && <span className="text-muted-foreground">{trend.label}</span>}
    </p>
  );
}

/**
 * A KPI tile: label, big number, then a line of context. Pass `linkProps` (router Link props)
 * to make the whole tile a link. `attention` adds an amber dot for "act on this" numbers.
 */
export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  attention = false,
  linkProps,
  children,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  trend?: Trend;
  attention?: boolean;
  linkProps?: LinkProps;
  children?: ReactNode;
  className?: string;
}) {
  const body = (
    <div
      className={cn(
        cardCls,
        "flex min-w-0 flex-col p-4 md:p-5",
        linkProps &&
          "transition-[border-color,box-shadow] duration-150 ease-out group-hover:border-foreground/20 group-hover:shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
          {attention && (
            <span className="size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
          )}
          <span className="min-w-0">{label}</span>
        </p>
        {Icon ? (
          <Icon className="size-4 shrink-0 text-muted-foreground/70" aria-hidden />
        ) : (
          linkProps && (
            <ChevronRight
              className="size-4 shrink-0 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground"
              aria-hidden
            />
          )
        )}
      </div>
      <p className="mt-2 text-[26px] font-medium leading-none tracking-[-0.04em] tabular-nums wrap-anywhere text-foreground md:text-[28px]">
        {value}
      </p>
      {trend && <TrendLine trend={trend} />}
      {hint && (
        <p className={cn("text-xs text-pretty text-muted-foreground", trend ? "mt-1" : "mt-2")}>
          {hint}
        </p>
      )}
      {children && <div className="mt-auto pt-3">{children}</div>}
    </div>
  );
  if (!linkProps) return body;
  return (
    <Link {...linkProps} className={cardLinkCls}>
      {body}
    </Link>
  );
}

/** The original stat tile. Same as a KpiCard with just label, value and hint. */
export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return <KpiCard label={label} value={value} hint={hint} />;
}

/** The grid KPI tiles sit in: two across on phones, four on wide screens. */
export function KpiGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>{children}</div>;
}

/* ------------------------------------------------------------------------------------------------
 * Public-site structure (the account page): titled sections, rounded-2xl boxes, list rows with a
 * round icon, a grey strip of quick numbers, rounded-full pills, and a short staggered entrance.
 * --------------------------------------------------------------------------------------------- */

/** The entrance public pages use: a quick fade and lift. Reduced motion keeps only the fade. */
export const enterCls =
  "animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300 ease-out motion-reduce:slide-in-from-bottom-0";

/** The bordered box public pages put content in. No shadow. */
export const boxCls = "rounded-2xl border bg-card text-card-foreground";

/** A grey pill link or button for a section's action, e.g. "Traffic sources". */
export const pillLink = cn(
  "inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-muted px-3.5 text-sm font-semibold text-foreground transition-colors duration-150 ease-out hover:bg-foreground/10",
  focusRing,
);

/** A row inside a `boxCls` list (`divide-y`): round icon, bold title, grey second line, chevron. */
export const rowLinkCls =
  "group flex min-h-16 items-center gap-4 px-5 py-3 outline-none transition-colors duration-150 ease-out hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/**
 * A titled block, as on the public account page: a plain heading (no card header), an optional
 * grey line under it and an action on the right, then the content. `order` staggers the entrance.
 */
export function PageSection({
  title,
  description,
  action,
  order = 0,
  className,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  order?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      style={{ animationDelay: `${Math.min(order, 5) * 40}ms` }}
      className={cn("min-w-0", enterCls, className)}
    >
      <div className="mb-3.5 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-balance text-xl font-medium tracking-[-0.035em] md:text-[22px]">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-sm text-pretty text-muted-foreground">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/**
 * Headline numbers on one grey strip split by hairlines, like the quick numbers on the account
 * page. Two across on phones, four on desktop. Fill with `StatCell`s.
 */
export function StatStrip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "grid grid-cols-2 overflow-hidden rounded-2xl bg-muted/60 lg:grid-cols-4 [&>*]:border-border",
        "[&>*:nth-child(even)]:border-l [&>*:nth-child(n+3)]:border-t lg:[&>*:nth-child(n+3)]:border-t-0 lg:[&>*+*]:border-l",
        enterCls,
        className,
      )}
    >
      {children}
    </section>
  );
}

/**
 * A compact switch between a few views, e.g. This month · Last month · 90 days. A grey rounded-full
 * track, the chosen option a white raised pill. For status filters with counts, use `PillTabs`.
 */
export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: { id: T; label: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
  /** Accessible name, e.g. "Period". */
  label: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-muted p-1",
        className,
      )}
    >
      {items.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(t.id)}
            className={cn(
              "h-8 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-150 ease-out",
              focusRing,
              on
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

/** One number in a `StatStrip`. `linkProps` makes the cell a link to the list behind the number. */
export function StatCell({
  label,
  value,
  hint,
  linkProps,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  linkProps?: LinkProps;
}) {
  const body = (
    <>
      <p className="flex items-center justify-between gap-2 text-[13px] font-medium text-muted-foreground">
        <span className="min-w-0">{label}</span>
        {linkProps && (
          <ChevronRight
            className="size-4 shrink-0 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground"
            aria-hidden
          />
        )}
      </p>
      <p className="mt-2 text-[26px] font-medium leading-none tracking-[-0.04em] tabular-nums wrap-anywhere text-foreground md:text-[28px]">
        {value}
      </p>
      {hint && <p className="mt-2 text-xs text-pretty text-muted-foreground">{hint}</p>}
    </>
  );
  const cls = "block min-w-0 p-4 md:p-5";
  if (!linkProps) return <div className={cls}>{body}</div>;
  return (
    <Link
      {...linkProps}
      className={cn(
        cls,
        "group outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
      )}
    >
      {body}
    </Link>
  );
}

/**
 * Kwacha and dollars side by side. They are separate currencies, so they are never added up.
 * Shows `empty` when both are zero.
 */
export function MoneyPair({
  zmw = 0,
  usd = 0,
  empty = "—",
  className,
}: {
  zmw?: number;
  usd?: number;
  empty?: ReactNode;
  className?: string;
}) {
  if (!zmw && !usd) return <span className={cn("text-muted-foreground", className)}>{empty}</span>;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5 tabular-nums", className)}>
      {!!zmw && <span>{formatMoney(zmw, "ZMW")}</span>}
      {!!zmw && !!usd && (
        <span className="text-muted-foreground" aria-label="and">
          ·
        </span>
      )}
      {!!usd && <span>{formatMoney(usd, "USD")}</span>}
    </span>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Status
 * --------------------------------------------------------------------------------------------- */

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "outline" | "brand";

const toneCls: Record<Tone, { chip: string; dot: string }> = {
  success: {
    chip: "bg-emerald-50 text-emerald-800 ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20",
    dot: "bg-emerald-500",
  },
  warning: {
    chip: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20",
    dot: "bg-amber-500",
  },
  danger: {
    chip: "bg-red-50 text-red-700 ring-red-600/15 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-400/20",
    dot: "bg-red-500",
  },
  info: {
    chip: "bg-sky-50 text-sky-800 ring-sky-600/15 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/20",
    dot: "bg-sky-500",
  },
  neutral: {
    chip: "bg-muted text-muted-foreground ring-foreground/10",
    dot: "bg-muted-foreground/60",
  },
  outline: { chip: "bg-foreground/[0.06] text-foreground", dot: "bg-foreground/40" },
  brand: { chip: "bg-primary/10 text-foreground ring-primary/20", dot: "bg-primary" },
};

/** Every status key pages pass today, mapped to a tone. Unknown keys fall back to neutral. */
const statusTone: Record<string, Tone> = {
  live: "success",
  published: "success",
  active: "success",
  succeeded: "success",
  hidden: "neutral",
  ended: "neutral",
  expired: "neutral",
  abandoned: "neutral",
  refunded: "neutral",
  online: "neutral",
  draft: "outline",
  "signed-up": "outline",
  manual: "outline",
  "payment-failed": "danger",
  failed: "danger",
  expiring: "warning",
};

/**
 * A soft status chip. `status` is either a status key (live, active, payment-failed, expiring…)
 * or a tone name (success, warning, danger, info, neutral, outline, brand). Without `label` the
 * status is shown capitalised.
 */
// Flat badges: a tinted fill and text, no dot or outline. `dot` is kept so existing callers still compile.
export function StatusPill({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  dot?: boolean;
  className?: string;
}) {
  const tone: Tone = (status in toneCls ? (status as Tone) : statusTone[status]) ?? "neutral";
  const t = toneCls[tone];
  return (
    <span
      className={cn(
        "inline-flex h-6 max-w-full items-center whitespace-nowrap rounded-md px-2 text-xs font-semibold",
        !label && "capitalize",
        t.chip,
        className,
      )}
    >
      <span className="truncate">{label ?? status.replace(/-/g, " ")}</span>
    </span>
  );
}

/** A full-width note with a tone: a status summary on a detail page, or a warning above a form. */
export function Notice({
  tone = "neutral",
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const bg: Record<Tone, string> = {
    success: "border-emerald-600/20 bg-emerald-50/70 dark:bg-emerald-500/10",
    warning: "border-amber-600/25 bg-amber-50/70 dark:bg-amber-500/10",
    danger: "border-red-600/20 bg-red-50/70 dark:bg-red-500/10",
    info: "border-sky-600/20 bg-sky-50/70 dark:bg-sky-500/10",
    neutral: "bg-muted/60",
    outline: "bg-card",
    brand: "border-primary/25 bg-primary/5",
  };
  return (
    <div
      className={cn(
        "flex flex-wrap items-start gap-x-3 gap-y-2 rounded-xl border p-4",
        bg[tone],
        className,
      )}
    >
      {Icon && <Icon className="mt-0.5 size-4 shrink-0 text-foreground/70" aria-hidden />}
      <div className="min-w-0 flex-1 text-sm text-foreground">
        {title && <p className="font-semibold">{title}</p>}
        {children && (
          <div className={cn("text-pretty", title && "mt-0.5 text-muted-foreground")}>
            {children}
          </div>
        )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * People
 * --------------------------------------------------------------------------------------------- */

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

/** Initials in a circle. Decorative: put the name in text next to it. */
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full bg-muted font-semibold text-foreground/80 ring-1 ring-inset ring-foreground/10",
        size === "sm" && "size-7 text-[11px]",
        size === "md" && "size-9 text-xs",
        size === "lg" && "size-14 text-lg",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Tables
 * --------------------------------------------------------------------------------------------- */

/** Header cell class (for pages that write their own <th>). */
export const th =
  "h-10 whitespace-nowrap px-4 text-left align-middle text-xs font-medium text-muted-foreground";
/** Body cell class (for pages that write their own <td>). */
export const td = "px-4 py-3 align-middle text-sm text-foreground";
/** A body row that highlights on hover. */
export const trCls = "border-b transition-colors last:border-0 hover:bg-muted/50";

/**
 * A table in a card. Scrolls sideways on narrow screens; set `minWidth` to the width under
 * which it should scroll. `toolbar` sits above the table inside the card, `footer` below it.
 */
export function TableCard({
  children,
  minWidth = 720,
  toolbar,
  footer,
  className,
  label,
}: {
  children: ReactNode;
  minWidth?: number;
  toolbar?: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** Accessible name for the table. */
  label?: string;
}) {
  return (
    <div className={cn(cardCls, "min-w-0 overflow-hidden", className)}>
      {toolbar && <div className="border-b px-4 py-3">{toolbar}</div>}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm" style={{ minWidth }} aria-label={label}>
          {children}
        </table>
      </div>
      {footer && <div className="border-t px-4 py-3 text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}

/** <thead> with the quiet grey band. */
export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b bg-muted/50">
      <tr>{children}</tr>
    </thead>
  );
}

export function Th({
  children,
  align = "left",
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & { align?: "left" | "right" }) {
  return (
    <th scope="col" className={cn(th, align === "right" && "text-right", className)} {...props}>
      {children}
    </th>
  );
}

export function Td({
  children,
  align = "left",
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & { align?: "left" | "right" }) {
  return (
    <td className={cn(td, align === "right" && "text-right tabular-nums", className)} {...props}>
      {children}
    </td>
  );
}

export function Tr({
  children,
  className,
  interactive = true,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <tr className={cn(interactive ? trCls : "border-b last:border-0", className)}>{children}</tr>
  );
}

/** A row that spans the table with an EmptyState in it. */
export function TableEmpty({
  colSpan,
  ...props
}: { colSpan: number } & ComponentProps<typeof EmptyState>) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-0">
        <EmptyState {...props} className={cn("border-0 shadow-none", props.className)} />
      </td>
    </tr>
  );
}

/** Primary text plus a muted second line, for the first cell of a row. */
export function CellStack({
  primary,
  secondary,
  className,
}: {
  primary: ReactNode;
  secondary?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="truncate font-medium text-foreground">{primary}</div>
      {secondary && <div className="truncate text-xs text-muted-foreground">{secondary}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Filters
 * --------------------------------------------------------------------------------------------- */

/** The row above a list: tabs or filters on the left, `end` (e.g. an export button) on the right. */
export function FilterBar({
  children,
  end,
  className,
}: {
  children: ReactNode;
  end?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-center gap-2", className)}>
      {children}
      {end && <div className="ml-auto flex items-center gap-2">{end}</div>}
    </div>
  );
}

export type PillTab<T extends string> = { id: T; label: ReactNode; count?: number };

/**
 * Pill tabs with optional counts, e.g. Everyone 24 · Payment failed 3. Scrolls sideways on
 * phones. Arrow keys move between tabs.
 */
export function PillTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: PillTab<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Accessible name, e.g. "Status". */
  label: string;
  className?: string;
}) {
  const move = (from: number, step: number, el: HTMLElement) => {
    const next = (from + step + items.length) % items.length;
    onChange(items[next]!.id);
    (el.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  };
  return (
    <div className={cn("-mx-1 max-w-full overflow-x-auto px-1 py-1", className)}>
      <div role="tablist" aria-label={label} className="flex w-max gap-1.5">
        {items.map((t, i) => {
          const selected = t.id === value;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(t.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  move(i, 1, e.currentTarget);
                }
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  move(i, -1, e.currentTarget);
                }
              }}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-[background-color,border-color,color] duration-150 ease-out",
                focusRing,
                selected
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-foreground hover:border-foreground/25 hover:bg-muted/60",
              )}
            >
              {t.label}
              {t.count !== undefined && (
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-[18px] tabular-nums",
                    selected
                      ? "bg-background/20 text-background"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A search box with a clear button. */
export function SearchInput({
  value,
  onChange,
  placeholder = "Search",
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Accessible name, e.g. "Search users". */
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className={cn(
          "h-9 w-full rounded-lg border bg-background pl-9 pr-8 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground hover:border-foreground/25 [&::-webkit-search-cancel-button]:hidden",
          "focus-visible:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className={cn(
            "absolute right-1.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground",
            focusRing,
          )}
        >
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Content blocks
 * --------------------------------------------------------------------------------------------- */

/** For "nothing here yet" and "nothing matches". Say what's empty and what to do next. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}
    >
      {Icon && (
        <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {children && (
        <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{children}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Label and value pairs, e.g. contact details in a side card. */
export function DefinitionList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <dl className={cn("divide-y text-sm", className)}>{children}</dl>;
}

export function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-2.5 first:pt-0 last:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-foreground wrap-anywhere">{children}</dd>
    </div>
  );
}

/** A list of things that happened: notes, changes, events. */
export function Feed({ children, className }: { children: ReactNode; className?: string }) {
  return <ol className={cn("space-y-4", className)}>{children}</ol>;
}

export function FeedItem({
  children,
  meta,
  className,
}: {
  children: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <li
      className={cn(
        "relative pl-5 text-sm before:absolute before:left-0 before:top-[7px] before:size-1.5 before:rounded-full before:bg-foreground/25",
        className,
      )}
    >
      <div className="text-foreground">{children}</div>
      {meta && <p className="mt-0.5 text-xs text-muted-foreground">{meta}</p>}
    </li>
  );
}

/** A label, the control, then a hint or an error. Pass the control's id as `id`. */
export function Field({
  label,
  id,
  hint,
  error,
  children,
  className,
}: {
  label: ReactNode;
  id: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className="text-[13px] font-medium text-foreground">
        {label}
      </Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Charts
 * --------------------------------------------------------------------------------------------- */

export type BarDatum = { label: string; value: number };

/**
 * A simple column chart in CSS. Values sit above the bars; a hidden table gives screen readers
 * the numbers. `color` is a chart token number (1 to 5); `highlightLast` dims earlier bars so
 * the current period stands out.
 */
export function BarChart({
  data,
  label,
  height = 160,
  color = 1,
  highlightLast = false,
  format = (v) => String(v),
  className,
}: {
  data: BarDatum[];
  /** What the chart shows, e.g. "Successful payments per week". */
  label: string;
  height?: number;
  color?: 1 | 2 | 3 | 4 | 5;
  highlightLast?: boolean;
  format?: (value: number) => string;
  className?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className={cn("min-w-0", className)}>
      <div
        aria-hidden
        className="relative flex items-end gap-2 sm:gap-3"
        style={{ height: height + 24 }}
      >
        {/* Guide lines at the top, middle and base. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-6 top-6 flex flex-col justify-between">
          <span className="border-t border-dashed border-border" />
          <span className="border-t border-dashed border-border" />
          <span className="border-t border-border" />
        </div>
        {data.map((d, i) => {
          const dim = highlightLast && i < data.length - 1;
          return (
            <div
              key={`${d.label}-${i}`}
              className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
            >
              <span className="mb-1 text-[11px] font-semibold tabular-nums text-foreground">
                {format(d.value)}
              </span>
              <div
                className={cn(
                  "w-full max-w-12 rounded-t-[5px] transition-[height] duration-300 ease-out",
                  dim && "opacity-45",
                )}
                style={{
                  height: Math.max(2, (d.value / max) * (height - 24)),
                  background: `var(--chart-${color})`,
                }}
              />
              <span className="mt-1.5 h-4 w-full truncate text-center text-[11px] text-muted-foreground">
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="sr-only">
        {label}
        <table>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <th scope="row">{d.label}</th>
                <td>{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

/** A thin horizontal share bar with a label and value, for "top N" lists. */
export function ShareBar({
  label,
  value,
  max,
  display,
  color = 1,
}: {
  label: ReactNode;
  value: number;
  max: number;
  display?: ReactNode;
  color?: 1 | 2 | 3 | 4 | 5 | "brand";
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate text-foreground">{label}</span>
        <span className="shrink-0 font-medium tabular-nums text-foreground">
          {display ?? value}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className="h-full rounded-full"
          style={{
            width: `${max ? (value / max) * 100 : 0}%`,
            background: color === "brand" ? "var(--primary)" : `var(--chart-${color})`,
          }}
        />
      </div>
    </div>
  );
}
