// Small pieces shared by the admin lists, drawers and task windows: pill buttons, choice cards,
// filter chips and the date field.
import { CalendarDays, Check, ChevronDown } from "@/components/admin-icons";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { useId, useState, type MouseEvent, type ReactNode } from "react";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { press } from "@/components/admin-overlay";
import { buttonCls } from "@/components/admin-ui";
import { formatMoney, planName } from "@/lib/admin-format";
import { addDays, fmtDate, whatsappUrl, type UserAction } from "@/lib/admin-users";
import type { PlanId } from "@/lib/plus";
import { cn } from "@/lib/utils";

export const ring =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Pill buttons for rows and cards. */
export const pillSm = cn(
  "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px] font-medium",
  press,
);
/** The primary pill. Once per screen area: never repeat it down a list's rows. */
export const pillInk = buttonCls("primary", "sm");
/** The outline pill: row actions and everything that isn't the one primary. */
export const pillSoft = buttonCls("outline", "sm");
export const pillWhatsApp = cn(pillSm, "border bg-background text-success hover:border-success");
export const iconPill = cn(
  "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground",
  press,
);

export const actionLabel: Record<UserAction, string> = {
  give: "Give access",
  extend: "Extend",
  renew: "Renew",
};

/** A section title inside a drawer or form. */
export function Label({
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
      {hint && <span className="text-[13px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

/** Pick one: pills that fill dark with a tick, as in the report form. Real radio inputs underneath. */
export function OptionPills<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: T | null;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={className}>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.97] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                on
                  ? "border-foreground bg-foreground text-background"
                  : "bg-background hover:border-foreground/25",
              )}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {on && <Check className="-ml-0.5 size-3.5" aria-hidden />}
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Pick one from choice cards (plans), instead of a radio list. */
export function OptionCards<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; title: ReactNode; sub?: ReactNode; aside?: ReactNode }[];
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                "flex cursor-pointer items-start gap-2 rounded-xl border p-3 transition-[scale,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                on ? "border-primary bg-subtle" : "hover:border-foreground/25",
              )}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border bg-background",
                  on && "border-primary",
                )}
              >
                {on && <span className="size-2 rounded-full bg-primary" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{o.title}</span>
                {o.sub && <span className="block text-xs text-muted-foreground">{o.sub}</span>}
                {o.aside && (
                  <span className="mt-1 block font-display text-lg font-medium tracking-[-0.025em] tabular-nums">
                    {o.aside}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};

/** A date picker that looks like an input and opens a calendar. Value is YYYY-MM-DD. */
export function DateField({
  id,
  value,
  onChange,
  days,
}: {
  id: string;
  value: string;
  onChange: (iso: string) => void;
  days: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          className={cn(
            "flex h-9 w-full items-center gap-2 rounded-lg border bg-background px-3 text-left text-sm tabular-nums transition-colors duration-150 hover:border-foreground/25 data-[state=open]:border-primary",
            ring,
          )}
        >
          <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
          <span className="flex-1">{fmtDate(value)}</span>
          <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto rounded-xl p-2 shadow-lg">
          <Calendar
            mode="single"
            selected={fromIso(value)}
            defaultMonth={fromIso(value)}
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
      <p className="mt-1.5 text-xs text-muted-foreground">
        Access ends{" "}
        <span className="font-medium text-foreground">{fmtDate(addDays(value, days))}</span>, after{" "}
        {days} days.
      </p>
    </div>
  );
}

/** A filter chip that opens a small menu of options (desktop). */
export function ChipMenu<T extends string>({
  label,
  value,
  onChange,
  options,
  allValue,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  allValue: T;
}) {
  const current = options.find((o) => o.value === value);
  const on = value !== allValue;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[13px] font-medium",
          press,
          on
            ? "border-foreground bg-foreground text-background"
            : "bg-background hover:border-foreground/25",
        )}
      >
        {on ? current?.label : label}
        <ChevronDown className="size-3.5 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {label}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as T)}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value} className="pl-8 pr-2">
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** "Message on WhatsApp" as a pill link. */
export function WhatsAppLink({
  phone,
  text,
  children = "WhatsApp",
  className,
  iconOnly,
  label,
  onClick,
}: {
  phone: string;
  text?: string;
  children?: ReactNode;
  className?: string;
  iconOnly?: boolean;
  label?: string;
  onClick?: (e: MouseEvent) => void;
}) {
  return (
    <a
      href={whatsappUrl(phone, text)}
      target="_blank"
      rel="noreferrer"
      onClick={onClick}
      aria-label={iconOnly ? (label ?? "Message on WhatsApp") : undefined}
      className={cn(
        iconOnly ? cn(iconPill, "text-success hover:text-success") : pillWhatsApp,
        className,
      )}
    >
      <WhatsAppIcon className="size-4" />
      {!iconOnly && children}
    </a>
  );
}

/** A ready-to-send WhatsApp message for where this person stands. */
export function reminderText(
  user: { name: string },
  status: {
    kind: string;
    current: { endsAt: string } | null;
    lastFailed: {
      amount: number;
      currency: "ZMW" | "USD";
      plan: PlanId;
      failureReason: string | null;
    } | null;
  },
  from: string,
) {
  const hi = `Hi ${user.name.split(" ")[0]}, it's ${from.split(" ")[0]} from Instay Homes.`;
  if (status.kind === "payment-failed" && status.lastFailed) {
    const f = status.lastFailed;
    return `${hi} We saw your payment of ${formatMoney(f.amount, f.currency)} for ${planName(f.plan)} didn't go through${f.failureReason ? ` (${f.failureReason.toLowerCase()})` : ""}. Would you like to try again? You can also send it by mobile money to our team number and we'll switch your access on.`;
  }
  if ((status.kind === "expiring" || status.kind === "active") && status.current) {
    return `${hi} Your Instay Plus ends on ${fmtDate(status.current.endsAt)}. Found a place yet? If you need more time, reply here and we'll help you renew.`;
  }
  if (status.kind === "expired") {
    return `${hi} Your Instay Plus has ended. Still looking for a place? Reply here and we'll help you renew.`;
  }
  return `${hi} Thanks for signing up! Still looking for a place? With Instay Plus you can message every landlord for 30 days. Any questions, just reply here.`;
}
