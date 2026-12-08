import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "@/components/icons";
import { softField } from "@/components/admin-overlay";
import { mapboxToken, searchPlaces, type Place } from "@/lib/mapbox";
import { cn } from "@/lib/utils";

/** Type an address, area or city; pick a suggestion. Needs VITE_MAPBOX_TOKEN. */
export function PlaceSearch({
  onPick,
  label = "Search address",
}: {
  onPick: (p: Place) => void;
  label?: string;
}) {
  const id = useId();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState(false);
  const skip = useRef(false);

  useEffect(() => {
    if (skip.current) {
      skip.current = false;
      return;
    }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      searchPlaces(q, ctl.signal)
        .then((r) => {
          setErr(false);
          setItems(r);
          setOpen(r.length > 0);
        })
        .catch((e: unknown) => {
          if ((e as Error).name !== "AbortError") setErr(true);
        });
    }, 250);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);

  if (!mapboxToken())
    return (
      <p className="text-[13px] text-muted-foreground">
        Address search is off until VITE_MAPBOX_TOKEN is set. You can still type the details in.
      </p>
    );
  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => items.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        placeholder="Start typing an address or area"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        className={softField}
      />
      {err && <p className="mt-1 text-[13px] text-red-600">Search is unavailable right now.</p>}
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute z-20 mt-1 w-full overflow-hidden rounded-2xl border bg-popover p-1 shadow-lg"
        >
          {items.map((p) => (
            <li key={`${p.lat},${p.lng},${p.label}`}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  skip.current = true;
                  setQ(p.label);
                  setOpen(false);
                  onPick(p);
                }}
                className={cn(
                  "flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm hover:bg-muted",
                )}
              >
                <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 truncate">{p.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
