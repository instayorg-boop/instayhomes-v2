// The search filters students actually use: who the home is for (gender), what they can pay,
// whether they want their own room or to share, and the kind of home. Each chip opens its own
// panel (a sheet on phones, a dropdown on desktop); "Filters" opens all of them at once.
// Changes apply straight away and live in the URL, so Back and shared links keep them.
import { BedSingle, Check, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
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
  price: "Price per month",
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

const ease = "ease-[cubic-bezier(0.23,1,0.32,1)]";
const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const chipBase = `inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-[13px] font-medium transition-[scale,background-color,color,border-color] duration-150 ${ease} active:scale-[0.97] sm:h-9 ${focusRing}`;
const chipOn = "border-foreground bg-foreground text-background";
const chipOff = "bg-background hover:border-foreground/40";
const tile = (on: boolean) =>
  `relative rounded-xl border text-left transition-[scale,background-color,border-color,box-shadow] duration-150 ${ease} active:scale-[0.97] ${focusRing} ${
    on
      ? "border-foreground bg-foreground/[0.03] shadow-[inset_0_0_0_1px_var(--color-foreground)]"
      : "hover:border-foreground/40"
  }`;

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
        className={`${chipBase} ${which === "all" ? "" : on ? chipOn : chipOff} ${which === "all" ? "bg-background hover:border-foreground/40" : ""}`}
      >
        {which === "all" ? (
          <>
            <SlidersHorizontal className="size-3.5" aria-hidden /> Filters
            {total > 0 && (
              <span className="-mr-1.5 grid size-5 place-items-center rounded-full bg-foreground text-[11px] font-semibold tabular-nums text-background">
                {total}
              </span>
            )}
          </>
        ) : (
          <>
            {label ?? chipName[which]}
            <ChevronDown
              aria-hidden
              className={`-mr-1 size-3.5 transition-transform duration-200 ${ease} ${open === which ? "rotate-180" : ""}`}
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
          className={`max-h-[min(70dvh,560px)] overflow-hidden rounded-2xl p-0 shadow-xl ${which === "all" ? "w-[400px]" : "w-[360px]"}`}
        >
          {panel(which)}
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <>
      <div className="-mx-4 mt-3 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] sm:-mx-1 sm:px-1 sm:[mask-image:none] [&::-webkit-scrollbar]:hidden">
        {chip("all")}
        <span className="h-5 w-px shrink-0 bg-border" aria-hidden />
        {sections.map(chip)}
        {total > 0 && (
          <button
            type="button"
            onClick={() =>
              onChange({ ...clearOf.gender, ...clearOf.price, ...clearOf.room, ...clearOf.type })
            }
            className={`ml-1 shrink-0 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-semibold underline decoration-foreground/30 underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-foreground ${focusRing}`}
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
          <DrawerContent className="max-h-[88dvh]">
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
      <div className="flex items-center justify-between border-b px-5 py-3.5">
        <p className="text-[15px] font-semibold">{single ? sectionTitle[shown[0]!] : "Filters"}</p>
        <button
          type="button"
          onClick={onDone}
          aria-label="Close"
          className={`-mr-1.5 rounded-full p-1.5 text-muted-foreground transition-[scale,color] duration-150 ${ease} hover:text-foreground active:scale-90 ${focusRing}`}
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain">
        {shown.map((section) => (
          <div key={section} className="px-5 py-5">
            {!single && <p className="mb-3 text-sm font-semibold">{sectionTitle[section]}</p>}
            {section === "gender" && <GenderOptions filters={filters} onChange={onChange} />}
            {section === "price" && <PriceOptions filters={filters} onChange={onChange} />}
            {section === "room" && <RoomOptions filters={filters} onChange={onChange} />}
            {section === "type" && <TypeOptions filters={filters} onChange={onChange} />}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 border-t px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={clearShown}
          disabled={!anyShownActive}
          className={`rounded-md px-1 py-2 text-sm font-semibold underline decoration-foreground/30 underline-offset-4 transition-[opacity,text-decoration-color] duration-150 hover:decoration-foreground disabled:pointer-events-none disabled:opacity-40 ${focusRing}`}
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onDone}
          className={`ml-auto inline-flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-[scale,opacity] duration-150 ${ease} hover:opacity-90 active:scale-[0.97] ${focusRing}`}
        >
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
            className={`${tile(on)} flex h-12 items-center justify-between px-3.5 text-sm font-medium`}
          >
            {option.label}
            {on && <Check className="size-4 animate-in zoom-in-75 duration-150" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

function PriceOptions({ filters, onChange }: OptionProps) {
  const field = (key: "min" | "max", label: string, placeholder: string) => (
    <label className="block min-w-0 flex-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="mt-1 flex h-11 items-center rounded-xl border px-3 transition-[border-color] duration-150 focus-within:border-foreground">
        <span className="text-sm text-muted-foreground">K</span>
        <input
          inputMode="numeric"
          value={filters[key] ?? ""}
          placeholder={placeholder}
          onChange={(event) => onChange({ [key]: amount(event.target.value.replace(/\D/g, "")) })}
          className="min-w-0 flex-1 bg-transparent pl-1 text-base tabular-nums outline-none placeholder:text-muted-foreground/60 md:text-sm"
        />
      </span>
    </label>
  );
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
              className={`${chipBase} ${on ? chipOn : chipOff}`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex items-end gap-2">
        {field("min", "Minimum", "Any")}
        <span className="pb-3 text-muted-foreground" aria-hidden>
          –
        </span>
        {field("max", "Maximum", "Any")}
      </div>
      {filters.min !== undefined && filters.max !== undefined && filters.min > filters.max && (
        <p className="mt-2 text-xs font-medium text-primary">
          The minimum is higher than the maximum.
        </p>
      )}
    </>
  );
}

function RoomOptions({ filters, onChange }: OptionProps) {
  const chosen = filters.rooms ?? [];
  return (
    <div className="grid grid-cols-2 gap-2">
      {roomOptions.map((option) => {
        const on = chosen.includes(option.value);
        const beds = Number(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange({
                rooms: on
                  ? chosen.filter((r) => r !== option.value)
                  : [...chosen, option.value].sort(),
              })
            }
            className={`${tile(on)} px-3.5 py-3`}
          >
            <span className="flex h-5 items-center gap-0.5 text-foreground" aria-hidden>
              {Array.from({ length: beds }, (_, i) => (
                <BedSingle key={i} className="size-4" />
              ))}
              {option.value === "4" && <span className="ml-0.5 text-xs font-semibold">+</span>}
            </span>
            <span className="mt-2 block text-sm font-semibold">{option.label}</span>
            <span className="block text-xs text-muted-foreground">{option.hint}</span>
            {on && (
              <Check
                className="absolute right-3 top-3 size-4 animate-in zoom-in-75 duration-150"
                aria-hidden
              />
            )}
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
            onClick={() =>
              onChange({
                types: on ? chosen.filter((t) => t !== option.value) : [...chosen, option.value],
              })
            }
            className={`${chipBase} ${on ? chipOn : chipOff}`}
          >
            {on && <Check className="-ml-1 size-3.5" aria-hidden />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
