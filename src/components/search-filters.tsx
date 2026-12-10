// The search filters students actually use: who the home is for (gender), what they can pay,
// whether they want their own room or to share, and the kind of home. Each chip opens its own
// panel (a sheet on phones, a dropdown on desktop); "Filters" opens all of them at once.
// Changes apply straight away and live in the URL, so Back and shared links keep them.
import { useState } from "react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { button as calm, filterChip, input } from "@/components/calm-ui";
import {
  CaretDown,
  Check,
  Close,
  FiltersIcon,
  GenderIcon,
  HomeTypeIcon,
  PriceIcon,
  RoomIcon,
} from "@/components/icons";
import { formatKwacha, type Gender, type HomeType } from "@/lib/homes";

import { activeCount, amount, type Filters, type RoomKind } from "@/lib/search-filters";

type Section = "gender" | "price" | "room" | "type";

// ---------- labels ----------

const genderOptions: { value: Gender | undefined; label: string }[] = [
  { value: undefined, label: "Anyone" },
  { value: "female", label: "Female only" },
  { value: "male", label: "Male only" },
  { value: "mixed", label: "Mixed" },
];
const roomOptions: { value: RoomKind; label: string; hint: string }[] = [
  { value: "1", label: "Single room", hint: "Just you" },
  { value: "2", label: "2 sharing", hint: "You + 1" },
  { value: "3", label: "3 sharing", hint: "You + 2" },
  { value: "4", label: "4+ sharing", hint: "Cheapest" },
];
const typeOptions: { value: HomeType; label: string }[] = [
  { value: "Hostel", label: "Hostel" },
  { value: "Boarding house", label: "Boarding house" },
  { value: "Apartment", label: "Apartment" },
];
const pricePresets: { label: string; min?: number; max?: number }[] = [
  { label: "Under K1,000", max: 1000 },
  { label: "K1,000 – K1,500", min: 1000, max: 1500 },
  { label: "K1,500 – K2,500", min: 1500, max: 2500 },
  { label: "Over K2,500", min: 2500 },
];

const sectionTitle: Record<Section, string> = {
  gender: "Who it's for",
  price: "Price per month · ZMW",
  room: "Room type",
  type: "Home type",
};

function chipLabel(section: Section, f: Filters): string | null {
  if (section === "gender")
    return genderOptions.find((o) => o.value && o.value === f.gender)?.label ?? null;
  if (section === "price") {
    if (f.min !== undefined && f.max !== undefined)
      return `${formatKwacha(f.min)} – ${formatKwacha(f.max)}`;
    if (f.max !== undefined) return `Under ${formatKwacha(f.max)}`;
    if (f.min !== undefined) return `Over ${formatKwacha(f.min)}`;
    return null;
  }
  if (section === "room") {
    if (!f.rooms?.length) return null;
    const first = roomOptions.find((o) => o.value === f.rooms![0])!.label;
    return f.rooms.length === 1 ? first : `${first} +${f.rooms.length - 1}`;
  }
  if (!f.types?.length) return null;
  return f.types.length === 1
    ? typeOptions.find((o) => o.value === f.types![0])!.label
    : `${f.types.length} home types`;
}

const chipName: Record<Section, string> = {
  gender: "Gender",
  price: "Price",
  room: "Room type",
  type: "Home type",
};
const sections: Section[] = ["gender", "price", "room", "type"];

const clearOf: Record<Section, Filters> = {
  gender: { gender: undefined },
  price: { min: undefined, max: undefined },
  room: { rooms: undefined },
  type: { types: undefined },
};

// ---------- styles ----------

const choiceCard = (on: boolean) =>
  `flex items-start gap-2.5 rounded-xl border p-3 text-left transition-[scale,background-color,border-color] duration-150 ease-out active:scale-[0.98] ${
    on ? "border-primary bg-muted" : "hover:border-foreground/25"
  }`;

/** The radio (round) or checkbox (square) mark on a choice card. */
function Mark({ on, multi = false }: { on: boolean; multi?: boolean }) {
  return (
    <span
      aria-hidden
      className={`mt-0.5 grid size-4 shrink-0 place-items-center border ${multi ? "rounded" : "rounded-full"} ${
        on ? "border-primary" : "border-foreground/25"
      } ${on && multi ? "bg-primary text-primary-foreground" : ""}`}
    >
      {on &&
        (multi ? (
          <Check className="size-3" />
        ) : (
          <span className="size-2 rounded-full bg-primary" />
        ))}
    </span>
  );
}

// ---------- the bar ----------

export function FilterBar({
  filters,
  onChange,
  count,
}: {
  filters: Filters;
  onChange: (patch: Filters) => void;
  /** Homes that match right now, for the "Show N homes" button. */
  count: number;
}) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState<Section | "all" | null>(null);
  const total = activeCount(filters);

  const panel = (which: Section | "all") => (
    <FilterPanel
      sections={which === "all" ? sections : [which]}
      filters={filters}
      onChange={onChange}
      count={count}
      onDone={() => setOpen(null)}
    />
  );

  const chip = (which: Section | "all") => {
    const label = which === "all" ? null : chipLabel(which, filters);
    const on = which === "all" ? total > 0 : Boolean(label);
    const button = (
      <button
        type="button"
        onClick={isMobile ? () => setOpen(which) : undefined}
        aria-haspopup="dialog"
        className={`${filterChip(on && which !== "all")} min-h-9`}
      >
        {which === "all" ? (
          <>
            <FiltersIcon className="size-4" aria-hidden /> Filters
            {total > 0 && (
              <span className="-mr-1 grid size-5 place-items-center rounded-full bg-primary text-xs tabular-nums text-primary-foreground">
                {total}
              </span>
            )}
          </>
        ) : (
          <>
            {label ?? chipName[which]}
            <CaretDown
              aria-hidden
              className={`-mr-1 size-3.5 transition-transform duration-200 ease-out ${open === which ? "rotate-180" : ""}`}
            />
          </>
        )}
      </button>
    );
    if (isMobile) return <span key={which}>{button}</span>;
    return (
      <Popover
        key={which}
        open={open === which}
        onOpenChange={(next) => setOpen(next ? which : null)}
      >
        <PopoverTrigger asChild>{button}</PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={8}
          className={`max-h-[min(70dvh,560px)] overflow-hidden rounded-xl p-0 shadow-lg ${which === "all" ? "w-[400px]" : "w-[360px]"}`}
        >
          {panel(which)}
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <>
      <div className="-mx-4 mt-2 flex lg:hidden items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] sm:-mx-1 sm:px-1 sm:[mask-image:none] [&::-webkit-scrollbar]:hidden">
        {chip("all")}
        <span className="h-5 w-px shrink-0 bg-border" aria-hidden />
        {sections.map(chip)}
        {total > 0 && (
          <button
            type="button"
            onClick={() =>
              onChange({ ...clearOf.gender, ...clearOf.price, ...clearOf.room, ...clearOf.type })
            }
            className={calm.ghost}
          >
            Clear all
          </button>
        )}
      </div>

      {isMobile && (
        <Drawer
          open={open !== null}
          onOpenChange={(next) => !next && setOpen(null)}
          shouldScaleBackground={false}
        >
          <DrawerContent className="max-h-[92dvh] rounded-t-2xl">
            <DrawerTitle className="sr-only">
              {open && open !== "all" ? sectionTitle[open] : "Filters"}
            </DrawerTitle>
            <DrawerDescription className="sr-only">
              Narrow down the homes you see.
            </DrawerDescription>
            {open && panel(open)}
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}

// ---------- the panel ----------

function FilterPanel({
  sections: shown,
  filters,
  onChange,
  count,
  onDone,
}: {
  sections: Section[];
  filters: Filters;
  onChange: (patch: Filters) => void;
  count: number;
  onDone: () => void;
}) {
  const single = shown.length === 1;
  const clearShown = () => onChange(Object.assign({}, ...shown.map((s) => clearOf[s])) as Filters);
  const anyShownActive = shown.some((s) => chipLabel(s, filters));

  return (
    <div className="flex max-h-[inherit] min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-14 items-center justify-center border-b px-14">
        <button
          type="button"
          onClick={onDone}
          aria-label="Close"
          className="absolute left-3 rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
        >
          <Close className="size-4" />
        </button>
        <p className="type-subtitle">{single ? sectionTitle[shown[0]!] : "Filters"}</p>
      </div>

      <div className="min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain">
        {shown.map((section) => (
          <div key={section} className="px-5 py-5">
            {!single && <p className="type-subtitle mb-3">{sectionTitle[section]}</p>}
            {section === "gender" && <GenderOptions filters={filters} onChange={onChange} />}
            {section === "price" && <PriceOptions filters={filters} onChange={onChange} />}
            {section === "room" && <RoomOptions filters={filters} onChange={onChange} />}
            {section === "type" && <TypeOptions filters={filters} onChange={onChange} />}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={clearShown}
          disabled={!anyShownActive}
          className={calm.ghost}
        >
          Clear
        </button>
        <button type="button" onClick={onDone} className={calm.primary}>
          {count === 0 ? "No homes match" : `Show ${count} ${count === 1 ? "home" : "homes"}`}
        </button>
      </div>
    </div>
  );
}

type OptionProps = { filters: Filters; onChange: (patch: Filters) => void };

function GenderOptions({ filters, onChange }: OptionProps) {
  return (
    <div role="radiogroup" aria-label="Who it's for" className="grid grid-cols-2 gap-2">
      {genderOptions.map((option) => {
        const on = filters.gender === option.value;
        return (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange({ gender: option.value })}
            className={`${choiceCard(on)} font-medium`}
          >
            <Mark on={on} />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function PriceOptions({ filters, onChange }: OptionProps) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {pricePresets.map((preset) => {
          const on = filters.min === preset.min && filters.max === preset.max;
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? clearOf.price : { min: preset.min, max: preset.max })}
              className={filterChip(on)}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      <PriceFields filters={filters} onChange={onChange} className="mt-4" />
    </>
  );
}

function PriceFields({ filters, onChange, className = "" }: OptionProps & { className?: string }) {
  const field = (key: "min" | "max", label: string, placeholder: string) => (
    <label className="block min-w-0 flex-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <input
        inputMode="numeric"
        value={filters[key] ?? ""}
        placeholder={placeholder}
        onChange={(event) => onChange({ [key]: amount(event.target.value.replace(/\D/g, "")) })}
        className={`${input} mt-1.5 tabular-nums`}
      />
    </label>
  );
  return (
    <div className={className}>
      <div className="flex gap-2">
        {field("min", "Minimum (K)", "800")}
        {field("max", "Maximum (K)", "2500")}
      </div>
      {filters.min !== undefined && filters.max !== undefined && filters.min > filters.max && (
        <p className="mt-2 text-[13px] text-destructive">
          Make the minimum lower than the maximum.
        </p>
      )}
    </div>
  );
}

function RoomOptions({ filters, onChange }: OptionProps) {
  const chosen = filters.rooms ?? [];
  return (
    <div className="grid grid-cols-2 gap-2">
      {roomOptions.map((option) => {
        const on = chosen.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange({ rooms: toggle(chosen, option.value).sort() })}
            className={choiceCard(on)}
          >
            <Mark on={on} multi />
            <span className="min-w-0">
              <span className="block font-medium">{option.label}</span>
              <span className="block text-xs text-muted-foreground">{option.hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TypeOptions({ filters, onChange }: OptionProps) {
  const chosen = filters.types ?? [];
  return (
    <div className="flex flex-wrap gap-2">
      {typeOptions.map((option) => {
        const on = chosen.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange({ types: toggle(chosen, option.value) })}
            className={filterChip(on)}
          >
            {on && <Check className="-ml-0.5 size-3" aria-hidden />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

// ---------- the desktop sidebar ----------

const groupIcon = { gender: GenderIcon, price: PriceIcon, room: RoomIcon, type: HomeTypeIcon };

type Row = { label: string; on: boolean; patch: Filters };

function rowsFor(section: Section, f: Filters): Row[] {
  if (section === "gender")
    return genderOptions.map((o) => ({
      label: o.label,
      on: f.gender === o.value,
      patch: { gender: o.value },
    }));
  if (section === "price")
    return pricePresets.map((p) => {
      const on = f.min === p.min && f.max === p.max;
      return { label: p.label, on, patch: on ? clearOf.price : { min: p.min, max: p.max } };
    });
  if (section === "room")
    return roomOptions.map((o) => ({
      label: o.label,
      on: (f.rooms ?? []).includes(o.value),
      patch: { rooms: toggle(f.rooms ?? [], o.value).sort() },
    }));
  return typeOptions.map((o) => ({
    label: o.label,
    on: (f.types ?? []).includes(o.value),
    patch: { types: toggle(f.types ?? [], o.value) },
  }));
}

/** Large screens: the filters live in the sidebar as groups that open and close. */
export function FilterSidebar({ filters, onChange }: OptionProps) {
  const [opened, setOpened] = useState<Partial<Record<Section, boolean>>>({});
  return (
    <div className="space-y-0.5">
      <div className="flex h-9 items-center justify-between pl-3.5">
        <p className="text-xs font-medium text-muted-foreground">Filters</p>
        {activeCount(filters) > 0 && (
          <button
            type="button"
            onClick={() =>
              onChange({ ...clearOf.gender, ...clearOf.price, ...clearOf.room, ...clearOf.type })
            }
            className={`${calm.ghost} h-8! px-2.5! text-[13px]!`}
          >
            Clear all
          </button>
        )}
      </div>
      {sections.map((section) => {
        const active = Boolean(chipLabel(section, filters));
        // Gender and price start open; any group with a filter on opens by itself.
        const open = opened[section] ?? (active || section === "gender" || section === "price");
        const Icon = groupIcon[section];
        return (
          <div key={section}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpened((prev) => ({ ...prev, [section]: !open }))}
              className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-3.5 font-medium transition-[scale,background-color,color] duration-150 ease-out active:scale-[0.98] ${
                active && !open
                  ? "bg-selected text-primary"
                  : "text-soft hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-left">{chipName[section]}</span>
              <CaretDown
                aria-hidden
                className={`size-4 transition-transform duration-[260ms] ease-out ${open ? "" : "-rotate-90"}`}
              />
            </button>
            <div
              inert={!open}
              className={`grid transition-[grid-template-rows,opacity] duration-[260ms] ease-out ${
                open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="relative space-y-0.5 pt-0.5">
                  <span aria-hidden className="absolute inset-y-0 left-[23.5px] w-px bg-border" />
                  {rowsFor(section, filters).map((row) => (
                    <button
                      key={row.label}
                      type="button"
                      aria-pressed={row.on}
                      onClick={() => onChange(row.patch)}
                      className={`relative flex h-9 w-full items-center rounded-lg pl-11 pr-3 text-left tabular-nums transition-[scale,background-color,color] duration-150 ease-out active:scale-[0.98] ${
                        row.on
                          ? "bg-selected font-semibold"
                          : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      {row.on && (
                        <span
                          aria-hidden
                          className="absolute inset-y-2 left-[22.5px] w-[3px] rounded-full bg-primary"
                        />
                      )}
                      {row.label}
                    </button>
                  ))}
                  {section === "price" && (
                    <PriceFields filters={filters} onChange={onChange} className="py-2 pl-11" />
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
