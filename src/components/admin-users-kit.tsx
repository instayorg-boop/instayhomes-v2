// Small pieces shared by the Users list, the user drawer and the task windows, in the public
// site's style: round pills, soft filled fields, option chips that fill dark when picked.
import { CalendarDays, Check, ChevronDown } from "lucide-react";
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
import { formatMoney, planName } from "@/lib/admin-sample";
import { addDays, fmtDate, whatsappUrl, type UserAction } from "@/lib/admin-users";
import type { PlanId } from "@/lib/plus";
import { cn } from "@/lib/utils";

export const ring =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Smaller pill buttons for rows and cards. 44px tall on phones, 36px on desktop. */
export const pillSm = cn(
  "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold md:h-9 md:px-3.5",
  press,
);
export const pillInk = cn(pillSm, "bg-foreground text-background hover:bg-foreground/85");
export const pillSoft = cn(pillSm, "bg-muted text-foreground hover:bg-foreground/10");
export const pillWhatsApp = cn(
  pillSm,
  "bg-emerald-600/10 text-emerald-800 hover:bg-emerald-600/15 dark:text-emerald-300",
);
export const iconPill = cn(
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-muted md:size-9",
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
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring md:min-h-10",
                on ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10",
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
              {on && <Check className="-ml-0.5 size-4" aria-hidden />}
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Pick one from bigger cards (plans). */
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
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                "relative flex cursor-pointer items-center gap-3 rounded-2xl border p-4 pr-11 transition-[scale,background-color,border-color,box-shadow] duration-150 ease-out active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring sm:flex-col sm:items-start sm:gap-1 sm:pr-4",
                on
                  ? "border-foreground bg-foreground/[0.03] shadow-[inset_0_0_0_1px_var(--color-foreground)]"
                  : "hover:border-foreground/40",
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
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{o.title}</span>
                {o.sub && <span className="block text-[13px] text-muted-foreground">{o.sub}</span>}
              </span>
              {o.aside && (
                <span className="text-lg font-medium tracking-[-0.03em] tabular-nums">
                  {o.aside}
                </span>
              )}
              <span
                aria-hidden
                className={cn(
                  "absolute right-3 top-3 flex size-5 items-center justify-center rounded-full transition-opacity duration-150",
                  on ? "bg-foreground text-background opacity-100" : "opacity-0",
                )}
              >
                <Check className="size-3" />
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

/** A date picker: a soft field that opens a calendar. Value is YYYY-MM-DD. */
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
            "flex h-12 w-full items-center gap-3 rounded-2xl border border-transparent bg-muted px-4 text-left text-base hover:bg-foreground/[0.06] data-[state=open]:border-foreground/20 data-[state=open]:bg-background",
            press,
          )}
        >
          <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
          <span className="flex-1">{fmtDate(value)}</span>
          <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto rounded-2xl border-0 p-2 shadow-soft">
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
      <p className="mt-2 text-[13px] text-muted-foreground">
        Access ends{" "}
        <span className="font-semibold text-foreground">{fmtDate(addDays(value, days))}</span>,
        after {days} days.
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
          "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-[13px] font-medium",
          press,
          on
            ? "border-foreground bg-foreground text-background"
            : "bg-background hover:border-foreground/40",
        )}
      >
        {on ? current?.label : label}
        <ChevronDown className="size-3.5 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="min-w-56 rounded-2xl border-0 p-1.5 shadow-soft"
      >
        <DropdownMenuLabel className="px-3 text-xs font-medium text-muted-foreground">
          {label}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as T)}>
          {options.map((o) => (
            <DropdownMenuRadioItem
              key={o.value}
              value={o.value}
              className="min-h-10 rounded-xl pl-8 pr-3 text-sm"
            >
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
        iconOnly
          ? cn(iconPill, "text-emerald-700 hover:bg-emerald-600/10 dark:text-emerald-400")
          : pillWhatsApp,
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
  const hi = `Hi ${user.name.split(" ")[0]}, it's ${from.split(" ")[0]} from Instayhomes.`;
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
