import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "@/components/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { softField } from "@/components/admin-overlay";
import {
  mapboxToken,
  matchLocalPlaces,
  MapboxSearchError,
  retrievePlace,
  searchPlaces,
  type LocalPlaceOption,
  type Place,
  type PlaceSuggestion,
} from "@/lib/mapbox";
import { cn } from "@/lib/utils";

export function PlaceSearch({
  onPick,
  label = "Search address",
  value = "",
  localPlaces = [],
}: {
  onPick: (p: Place) => void;
  label?: string;
  value?: string;
  localPlaces?: LocalPlaceOption[];
}) {
  const inputId = useId();
  const sessionTokenRef = useRef<string | null>(null);
  const selectionControllerRef = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [retrievingId, setRetrievingId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ value: string; label: string } | null>(null);
  const publicTokenAvailable = Boolean(mapboxToken());
  const currentValue = value.trim();
  const displayValue = picked?.value === currentValue ? picked.label : currentValue;
  const localSuggestions = matchLocalPlaces(query, localPlaces).map((place) => ({
    id: `campus:${place.lat},${place.lng},${place.label}`,
    label: place.label,
    featureType: "campus",
    place,
  }));
  const localLabels = new Set(localSuggestions.map((suggestion) => suggestion.label.toLowerCase()));
  const suggestions = [
    ...localSuggestions,
    ...items.filter((suggestion) => !localLabels.has(suggestion.label.toLowerCase())),
  ].slice(0, 8);

  const openDialog = () => {
    sessionTokenRef.current = crypto.randomUUID();
    setQuery(displayValue);
    setItems([]);
    setErr(null);
    setOpen(true);
  };

  const closeDialog = () => {
    selectionControllerRef.current?.abort();
    selectionControllerRef.current = null;
    sessionTokenRef.current = null;
    setRetrievingId(null);
    setOpen(false);
  };

  useEffect(() => {
    if (!open || !publicTokenAvailable) {
      setLoading(false);
      return;
    }
    if (query.trim().length < 3) {
      setItems([]);
      setErr(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setItems([]);
    setErr(null);
    setLoading(true);
    const timeout = setTimeout(() => {
      const sessionToken = sessionTokenRef.current;
      if (!sessionToken) {
        setLoading(false);
        return;
      }
      searchPlaces(query, sessionToken, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) setItems(results);
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError"))
            return;
          setErr(
            error instanceof MapboxSearchError
              ? error.message
              : "Couldn't reach Mapbox. Check the connection and the token's allowed website URLs.",
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [open, publicTokenAvailable, query]);

  const selectPlace = async (suggestion: PlaceSuggestion) => {
    const sessionToken = sessionTokenRef.current;
    if (!suggestion.place && !sessionToken) {
      setErr("Search session expired. Close this window and search again.");
      return;
    }

    const controller = new AbortController();
    selectionControllerRef.current = controller;
    setRetrievingId(suggestion.id);
    setErr(null);
    try {
      let place: Place;
      if (suggestion.place) {
        place = suggestion.place;
      } else if (sessionToken) {
        place = await retrievePlace(suggestion.id, sessionToken, controller.signal);
      } else {
        setErr("Search session expired. Close this window and search again.");
        return;
      }
      if (controller.signal.aborted) return;
      const normalizedValue = [place.area, place.city].filter(Boolean).join(", ");
      setPicked({ value: normalizedValue, label: place.label });
      onPick(place);
      sessionTokenRef.current = null;
      selectionControllerRef.current = null;
      setOpen(false);
    } catch (error) {
      if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError"))
        return;
      setErr(
        error instanceof MapboxSearchError
          ? error.message
          : "Couldn't load the selected place. Choose another result or try again.",
      );
    } finally {
      if (!controller.signal.aborted) setRetrievingId(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) openDialog();
        else closeDialog();
      }}
    >
      <div className="space-y-1.5">
        <span className="block text-sm font-medium">{label}</span>
        <button
          type="button"
          aria-label={`${label}: open location search`}
          aria-haspopup="dialog"
          onClick={openDialog}
          className={cn(
            softField,
            "flex min-h-11 w-full cursor-pointer items-center gap-2 text-left",
          )}
        >
          <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className={cn("min-w-0 flex-1", !displayValue && "text-muted-foreground")}>
            {displayValue || "Search for an address in Zambia"}
          </span>
        </button>
      </div>

      <DialogContent className="flex max-h-[min(82vh,760px)] max-w-2xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b px-6 py-5 text-left">
          <DialogTitle>Find a place in Zambia</DialogTitle>
          <DialogDescription>
            Search for an address, university or other place, then choose a result to set the map
            pin.
          </DialogDescription>
        </DialogHeader>

        <div className="shrink-0 space-y-2 border-b px-6 py-5">
          <label htmlFor={inputId} className="block text-sm font-medium">
            Search for a place
          </label>
          <input
            id={inputId}
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="For example, University of Zambia"
            autoComplete="off"
            enterKeyHint="search"
            className={softField}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {!publicTokenAvailable && (
            <p
              role="status"
              className="mb-3 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground"
            >
              Mapbox search is unavailable. Matching saved campuses are still shown below.
            </p>
          )}
          {err && (
            <p
              role="alert"
              className="mb-3 rounded-xl bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              {err}
            </p>
          )}
          {loading && (
            <p role="status" className="px-4 py-3 text-center text-sm text-muted-foreground">
              Searching Zambia…
            </p>
          )}
          {retrievingId && (
            <p role="status" className="px-4 py-3 text-center text-sm text-muted-foreground">
              Getting the selected place’s coordinates…
            </p>
          )}
          {suggestions.length > 0 ? (
            <ul aria-label="Zambia location suggestions" className="space-y-1">
              {suggestions.map((suggestion) => (
                <li key={suggestion.id}>
                  <button
                    type="button"
                    disabled={retrievingId !== null}
                    onClick={() => void selectPlace(suggestion)}
                    className="flex min-h-12 w-full items-start gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1 whitespace-normal break-words">
                      {suggestion.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : !loading && !err && query.trim().length >= 3 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No matches in Zambia. Try a street, neighborhood or town name.
            </p>
          ) : !loading && query.trim().length < 3 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              Type at least 3 characters to search Zambia’s addresses and places.
            </p>
          ) : null}
        </div>

        <p className="shrink-0 border-t px-6 py-3 text-xs text-muted-foreground">
          Choosing a result updates the listing area, city and map coordinates.
        </p>
      </DialogContent>
    </Dialog>
  );
}
