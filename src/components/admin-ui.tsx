// The admin design kit: calm, flat, rounded panels. Every admin page builds from these pieces so the
// dashboard reads as one product. See docs/admin-design.md.
import {
  forwardRef,
  useState,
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
  type AdminIcon,
} from "@/components/admin-icons";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/lib/admin-format";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------------------------------------
 * Head
 * --------------------------------------------------------------------------------------------- */

export const adminHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Instay Homes admin` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Instay Homes admin` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ],
});

/* ------------------------------------------------------------------------------------------------
 * Shared class strings
 * --------------------------------------------------------------------------------------------- */

/** Visible keyboard focus, the same everywhere: a 2px primary outline. */
export const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
/** The same, drawn inside the edge: for full-width rows in a clipped box. */
export const focusInset =
  "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

/** A text link inside admin content. */
export const textLink = cn(
  "rounded-sm font-medium text-primary underline-offset-4 hover:underline",
  focusRing,
);

/** A quieter link, e.g. "View all" in a card header. */
export const mutedLink = cn(
  "rounded-sm text-[13px] font-medium text-muted-foreground hover:text-foreground",
  focusRing,
);

/* Buttons: pills. One primary per screen area; the rest outline or ghost. */
const btnBase = cn(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium",
  "transition-[scale,background-color,border-color,color,opacity] duration-150 ease-out active:scale-[0.97]",
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 [&_svg]:shrink-0",
  focusRing,
);
const btnVariants = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-strong",
  outline: "border bg-background text-foreground hover:border-primary hover:text-primary",
  ghost: "text-muted-foreground hover:bg-subtle hover:text-foreground",
  destructive: "border bg-background text-destructive hover:bg-subtle",
  /** Only for the confirm button of a confirmation dialog. */
  danger: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
} as const;
const btnSizes = {
  default: "h-9 px-3.5 text-sm",
  sm: "h-8 px-2.5 text-[13px]",
  icon: "size-9",
  iconSm: "size-8",
  /** The full-width submit at the bottom of a side drawer. */
  submit: "h-11 w-full px-4 text-[15px]",
} as const;
export type ButtonVariant = keyof typeof btnVariants;
export type ButtonSize = keyof typeof btnSizes;

/** Class string for any button or link that should look like a button. */
export const buttonCls = (variant: ButtonVariant = "primary", size: ButtonSize = "default") =>
  cn(btnBase, btnVariants[variant], btnSizes[size]);

/** The skin every text control shares. 16px text on phones so iOS doesn't zoom. */
const controlSkin = cn(
  "rounded-lg border bg-background text-base text-foreground outline-none md:text-sm",
  "transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-muted-foreground/70 hover:border-foreground/25",
  "focus:border-primary focus:ring-2 focus:ring-primary/25 focus-visible:outline-none",
  "disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted-foreground",
);
export const inputCls = cn(controlSkin, "block h-9 w-full px-3");
export const textareaCls = cn(controlSkin, "block min-h-24 w-full resize-none px-3 py-2");

/** Native <select> in a filter bar. */
export const selectCls = cn(controlSkin, "h-9 px-3");

/** Native <select> inside a form or dialog (full width). */
export const fieldSelectCls = cn(selectCls, "w-full");

/** The card surface: a border, 16px corners, no shadow. */
export const cardCls = "rounded-2xl border bg-card text-card-foreground";

/** A card header band: title left, a small ghost action right. */
export const cardHeaderCls =
  "flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b px-4 py-2";

/** Wrap a card in a Link with this to make the whole card clickable. */
export const cardLinkCls = cn(
  "group block h-full rounded-2xl transition-[scale] duration-150 ease-out active:scale-[0.98] [&>*]:h-full",
  focusRing,
);

/** A tag with 6px corners, e.g. a source or a kind. */
export const tagCls =
  "inline-flex items-center gap-1 rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-muted-foreground";

/** A helpful warning or explanation inside a form or card. */
export const noteCls = "rounded-lg bg-subtle px-3 py-2 text-[13px] text-muted-foreground";

/* ------------------------------------------------------------------------------------------------
 * Page structure
 * --------------------------------------------------------------------------------------------- */

/**
 * Top of every page: its own band with a line right across the panel. `eyebrow` sits above the title
 * (a BackLink on detail pages), `meta` sits beside it (status chips), `action` is the page's buttons.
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
    <header className="relative -mt-4 mb-5 py-4 after:absolute after:-inset-x-[100vw] after:bottom-0 after:h-px after:bg-border sm:-mt-6">
      {eyebrow && <div className="mb-1">{eyebrow}</div>}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          {leading}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="type-page min-w-0 text-balance wrap-anywhere">{title}</h1>
              {meta}
            </div>
            {sub && <p className="mt-1 text-sm text-pretty text-muted-foreground">{sub}</p>}
          </div>
        </div>
        {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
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
    <div className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-1", className)}>
      <div className="min-w-0">
        <Heading className="type-title">{title}</Heading>
        {description && (
          <p className="text-[13px] text-pretty text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

/**
 * The standard card, with an optional header band. `flush` drops the body padding so a table or list
 * can run edge to edge. `className` goes on the card itself.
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
    <section className={cn(cardCls, "min-w-0 overflow-hidden", className)}>
      {title && (
        <SectionHeader
          title={title}
          description={description}
          action={action}
          className={cardHeaderCls}
        />
      )}
      {flush ? children : <div className="px-4 py-3">{children}</div>}
      {footer && <div className="border-t px-4 py-3 text-[13px]">{footer}</div>}
    </section>
  );
}

/**
 * A settings or form section: title and hint in a 200px column, fields beside it. Stack several in
 * `FormRows`. Don't wrap each in a card.
 */
export function FormRow({
  title,
  hint,
  children,
}: {
  title: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-8 gap-y-4 py-6 first:pt-0 md:grid-cols-[200px_minmax(0,1fr)]">
      <div>
        <h2 className="type-title">{title}</h2>
        {hint && <p className="mt-1 text-[13px] text-muted-foreground">{hint}</p>}
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

export function FormRows({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("max-w-[960px] divide-y", className)}>{children}</div>;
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
    <div className={cn("grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]", className)}>
      <div className="min-w-0 space-y-5">{children}</div>
      {aside && <aside className="min-w-0 space-y-5">{aside}</aside>}
    </div>
  );
}

/** A row of buttons. Wraps on small screens. */
export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-2", className)}>{children}</div>;
}

/** A button from the kit. Same props as Button; `variant` picks primary, outline, ghost or destructive. */
export const ActionButton = forwardRef<HTMLButtonElement, ComponentProps<typeof Button>>(
  function ActionButton({ className, variant, size, ...props }, ref) {
    const v: ButtonVariant =
      variant === "outline" || variant === "ghost" || variant === "destructive"
        ? variant
        : "primary";
    return (
      <Button
        ref={ref}
        variant="ghost"
        size={size}
        className={cn(
          buttonCls(v, size === "sm" ? "sm" : size === "icon" ? "icon" : "default"),
          // The base ghost variant would repaint these on hover.
          v === "primary" && "hover:text-primary-foreground",
          v === "outline" && "hover:bg-background",
          v === "destructive" && "hover:text-destructive",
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
        ? "text-success"
        : "text-destructive";
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
      <span className={cn("inline-flex items-center gap-0.5 font-medium tabular-nums", tone)}>
        <Icon className="size-3" aria-hidden />
        {trend.value}
      </span>
      {trend.label}
    </p>
  );
}

/**
 * A KPI card: label, big number, then a line of context. Pass `linkProps` (router Link props) to make
 * the whole card a link. `attention` adds an amber dot for "act on this" numbers.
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
  icon?: AdminIcon;
  trend?: Trend;
  attention?: boolean;
  linkProps?: LinkProps | undefined;
  children?: ReactNode;
  className?: string;
}) {
  const body = (
    <div
      className={cn(
        cardCls,
        "flex min-w-0 flex-col p-4",
        linkProps && "transition-[border-color] duration-150 group-hover:border-primary",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-muted-foreground">
          {attention && <span className="size-1.5 shrink-0 rounded-full bg-warning" aria-hidden />}
          <span className="min-w-0">{label}</span>
        </p>
        {linkProps ? (
          <ChevronRight
            className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
            aria-hidden
          />
        ) : (
          Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        )}
      </div>
      <p className="type-stat mt-1 wrap-anywhere">{value}</p>
      {trend && <TrendLine trend={trend} />}
      {hint && <p className="mt-1 text-xs text-pretty text-muted-foreground">{hint}</p>}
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

/** The grid KPI cards sit in: two across on phones, four on wide screens. */
export function KpiGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>{children}</div>;
}

/* ------------------------------------------------------------------------------------------------
 * Blocks: titled sections, boxes, list rows, headline numbers, view switches
 * --------------------------------------------------------------------------------------------- */

/** A quick fade as a block arrives. */
export const enterCls = "animate-in fade-in fill-mode-both duration-200 ease-out";

/** The bordered box content sits in. Same surface as a card. */
export const boxCls = cardCls;

/** A small ghost action for a card or section, e.g. "View all". */
export const pillLink = buttonCls("ghost", "sm");

/** A row inside a `boxCls` list (`divide-y`): the whole row is the link. */
export const rowLinkCls = cn(
  "group flex min-h-14 items-center gap-3 px-4 py-3 transition-colors duration-150 ease-out hover:bg-subtle",
  focusInset,
);

/** A titled block: heading, optional hint and a small action, then the content. */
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
      style={{ animationDelay: `${Math.min(order, 5) * 30}ms` }}
      className={cn("min-w-0", enterCls, className)}
    >
      <SectionHeader title={title} description={description} action={action} className="mb-3" />
      {children}
    </section>
  );
}

/** The row of headline numbers: separate KPI cards, 12px apart. Fill with `StatCell`s. */
export function StatStrip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", enterCls, className)}>
      {children}
    </section>
  );
}

/**
 * A switch between a few views. `segment` (default) is a subtle track with a raised white choice, for
 * forms and in-page views. `range` is the bordered pill with a solid primary choice, for a page
 * header's time period.
 */
export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
  variant = "segment",
}: {
  items: { id: T; label: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
  /** Accessible name, e.g. "Period". */
  label: string;
  className?: string;
  variant?: "segment" | "range";
}) {
  const range = variant === "range";
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex max-w-full overflow-x-auto",
        range
          ? "gap-0.5 rounded-full border bg-background p-0.5"
          : "gap-1 rounded-xl bg-subtle p-1",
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
              "shrink-0 whitespace-nowrap px-3 text-[13px] font-medium transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97]",
              focusInset,
              range ? "h-7 rounded-full" : "h-9 rounded-lg",
              on
                ? range
                  ? "bg-primary text-primary-foreground"
                  : "bg-background text-foreground shadow-sm"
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

/** Underline tabs, with optional counts. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: { id: T; label: ReactNode; count?: number }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("flex gap-5 overflow-x-auto border-b", className)}
    >
      {items.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 py-2.5 text-sm font-medium transition-colors duration-150",
              focusInset,
              on
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="rounded-full bg-subtle px-1.5 text-xs tabular-nums text-muted-foreground">
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** One number in a `StatStrip`. `linkProps` makes the card a link to the list behind the number. */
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
  return <KpiCard label={label} value={value} hint={hint} linkProps={linkProps} />;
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
  success: { chip: "border-emerald-600/20 bg-emerald-50 text-emerald-800", dot: "bg-success" },
  warning: { chip: "border-amber-600/25 bg-amber-50 text-amber-800", dot: "bg-warning" },
  danger: { chip: "border-red-600/20 bg-red-50 text-red-700", dot: "bg-destructive" },
  info: { chip: "border-sky-600/20 bg-sky-50 text-sky-800", dot: "bg-info" },
  neutral: {
    chip: "border-transparent bg-subtle text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  outline: { chip: "border-border bg-background text-foreground", dot: "bg-foreground/40" },
  brand: { chip: "border-primary/20 bg-tint text-primary", dot: "bg-primary" },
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
 * A status badge. `status` is either a status key (live, active, payment-failed, expiring…) or a tone
 * name (success, warning, danger, info, neutral, outline, brand). Without `label` the status is shown
 * capitalised. `dot` adds a pulsing dot for something happening now.
 */
export function StatusPill({
  status,
  label,
  dot,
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
        "inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-xs font-medium",
        t.chip,
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 shrink-0 animate-pulse rounded-full", t.dot)} />}
      <span className={cn("truncate", !label && "first-letter:uppercase")}>
        {label ?? status.replace(/-/g, " ")}
      </span>
    </span>
  );
}

/** A note box: a status summary on a detail page, or a warning above a form. */
export function Notice({
  tone = "neutral",
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  tone?: Tone;
  icon?: AdminIcon;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const bg: Record<Tone, string> = {
    success: "border-emerald-600/20 bg-emerald-50",
    warning: "border-amber-600/25 bg-amber-50",
    danger: "border-red-600/20 bg-red-50",
    info: "border-sky-600/20 bg-sky-50",
    neutral: "border-transparent bg-subtle",
    outline: "bg-card",
    brand: "border-primary/20 bg-tint",
  };
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2",
        bg[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
      <div className="min-w-0 flex-1 text-[13px] text-muted-foreground">
        {title && <p className="font-medium text-foreground">{title}</p>}
        {children && <div className="text-pretty">{children}</div>}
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
        "inline-flex shrink-0 select-none items-center justify-center rounded-full bg-subtle font-medium text-soft",
        size === "sm" && "size-7 text-[11px]",
        size === "md" && "size-8 text-xs",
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
  "h-9 whitespace-nowrap p-2 text-left align-middle text-xs font-medium text-muted-foreground first:pl-4 last:pr-4";
/** Body cell class (for pages that write their own <td>). */
export const td = "p-2 align-middle text-sm text-foreground first:pl-4 last:pr-4";
/** A body row that highlights on hover. */
export const trCls = "border-b transition-colors duration-150 last:border-0 hover:bg-subtle";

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
      {toolbar && <div className="border-b px-4 py-2">{toolbar}</div>}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm" style={{ minWidth }} aria-label={label}>
          {children}
        </table>
      </div>
      {footer && <div className="border-t px-4 py-3 text-sm text-muted-foreground">{footer}</div>}
    </div>
  );
}

/** <thead>: quiet labels over a line. */
export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b">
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
    <div className={cn("mb-3 flex flex-wrap items-center gap-2", className)}>
      {children}
      {end && <div className="ml-auto flex items-center gap-2">{end}</div>}
    </div>
  );
}

export type PillTab<T extends string> = { id: T; label: ReactNode; count?: number };

/**
 * Filter chips with optional counts, e.g. Everyone 24 · Payment failed 3. The chosen one is solid
 * dark. Scrolls sideways on phones. Arrow keys move between them.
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
                "inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium",
                "transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.97]",
                focusRing,
                selected
                  ? "border-foreground bg-foreground text-background"
                  : "bg-background text-foreground hover:border-foreground/25",
              )}
            >
              {t.label}
              {t.count !== undefined && (
                <span
                  className={cn(
                    "tabular-nums",
                    selected ? "text-background/70" : "text-muted-foreground",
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
        className={cn(inputCls, "pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden")}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className={cn(
            "absolute right-1.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground",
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

/**
 * For "nothing here yet", "no results" and "all done". Say why it's empty and what to do next.
 * `tone="success"` is for all done.
 */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className,
  tone = "tint",
}: {
  icon?: AdminIcon;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  tone?: "tint" | "success";
}) {
  return (
    <div
      className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}
    >
      {Icon && (
        <span
          className={cn(
            "mb-3 flex size-12 items-center justify-center rounded-full",
            tone === "success" ? "bg-success/10 text-success" : "bg-tint text-primary",
          )}
        >
          <Icon className="size-6" aria-hidden />
        </span>
      )}
      <p className="type-title">{title}</p>
      {children && (
        <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{children}</p>
      )}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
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
  return <dl className={cn("space-y-2 text-[13px]", className)}>{children}</dl>;
}

export function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-3">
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
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      {children}
      {error ? (
        <p className="text-[13px] text-destructive" role="alert">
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
 * A simple column chart in CSS, with dashed grid lines and a "View as table" switch. `color` is a
 * chart token number (1 to 5); `highlightLast` dims earlier bars so the current period stands out.
 */
export function BarChart({
  data,
  label,
  height = 224,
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
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className={cn("min-w-0", className)}>
      {!asTable && (
        <div aria-hidden className="relative flex items-end gap-2 sm:gap-3" style={{ height }}>
          <div className="pointer-events-none absolute inset-x-0 bottom-6 top-6 flex flex-col justify-between">
            <span className="border-t border-dashed" />
            <span className="border-t border-dashed" />
            <span className="border-t" />
          </div>
          {data.map((d, i) => (
            <div
              key={`${d.label}-${i}`}
              className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
            >
              <span className="mb-1 text-xs tabular-nums text-muted-foreground">
                {format(d.value)}
              </span>
              <div
                className={cn(
                  "w-full max-w-10 rounded-t",
                  highlightLast && i < data.length - 1 && "opacity-45",
                )}
                style={{
                  height: Math.max(2, (d.value / max) * (height - 48)),
                  background: `var(--chart-${color})`,
                }}
              />
              <span className="mt-1.5 h-4 w-full truncate text-center text-xs text-muted-foreground">
                {d.label}
              </span>
            </div>
          ))}
        </div>
      )}
      <figcaption className={asTable ? undefined : "sr-only"}>
        <span className="sr-only">{label}</span>
        <table className="w-full text-sm">
          <tbody>
            {data.map((d, i) => (
              <tr key={i} className="border-b last:border-0">
                <th scope="row" className="py-2 text-left font-normal text-muted-foreground">
                  {d.label}
                </th>
                <td className="py-2 text-right tabular-nums">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
      <button
        type="button"
        aria-pressed={asTable}
        onClick={() => setAsTable((v) => !v)}
        className={cn(mutedLink, "mt-2")}
      >
        {asTable ? "View as chart" : "View as table"}
      </button>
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
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-subtle" aria-hidden>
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
