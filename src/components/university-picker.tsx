// Desktop university picker: a search window that opens over the page (like a command palette),
// with the search box on top and the universities under it. Phones keep the inline dropdown.
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CornerDownLeft, Search, X } from "@/components/icons";
import { button, input, link as inlineLink } from "@/components/calm-ui";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { UniversityMark } from "@/components/university-mark";
import {
  cityAndCount,
  matchUniversities,
  sortUniversitiesByListings,
  useUniversitiesStatus,
  type University,
} from "@/lib/universities";

export function UniversityPicker({
  open,
  onOpenChange,
  initialQuery,
  onPick,
  onSearchText,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuery: string;
  onPick: (university: University) => void;
  /** When given, text that matches no university (an area or city) can still be searched. */
  onSearchText?: (text: string) => void;
}) {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [active, setActive] = useState(0);
  const { universities, ready } = useUniversitiesStatus();
  const matches = useMemo(
    () => sortUniversitiesByListings(matchUniversities(query, universities)),
    [query, universities],
  );

  // Each time it opens, start from what was typed into the hero box.
  useEffect(() => {
    if (open) setQuery(initialQuery);
  }, [open, initialQuery]);
  useEffect(() => setActive(0), [query]);

  // Keep the highlighted row in view when moving with the arrow keys.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (uni: University | undefined) => {
    if (!uni) return;
    onOpenChange(false);
    onPick(uni);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 duration-200 data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 flex max-h-[min(76vh,780px)] w-[min(568px,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border bg-background text-foreground shadow-xl outline-none duration-200 ease-out data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[92dvh] max-sm:w-full max-sm:translate-x-0 max-sm:rounded-b-none"
        >
          <div className="relative flex min-h-14 shrink-0 items-center justify-center border-b px-14">
            <DialogPrimitive.Close
              aria-label="Close"
              className="absolute left-3 rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
            <DialogPrimitive.Title className="type-subtitle">
              Find your university
            </DialogPrimitive.Title>
          </div>

          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              const uni = matches[active] ?? matches[0];
              if (uni) pick(uni);
              else if (onSearchText && query.trim()) {
                onOpenChange(false);
                onSearchText(query.trim());
              }
            }}
            className="relative shrink-0 px-5 pt-4"
          >
            <Search
              aria-hidden
              className="pointer-events-none absolute left-8 top-[1.625rem] size-4 text-muted-foreground"
            />
            <input
              autoFocus
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                matches[active] ? `${listId}-${matches[active].id}` : undefined
              }
              aria-label="Search for your university"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActive((i) => Math.min(i + 1, matches.length - 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActive((i) => Math.max(i - 1, 0));
                }
              }}
              placeholder="Search for your university"
              autoComplete="off"
              enterKeyHint="search"
              className={`${input} pl-9`}
            />
          </form>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
            {!ready ? (
              <p className="px-6 py-10 text-center text-muted-foreground">Loading universities…</p>
            ) : matches.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="type-title">
                  {query.trim() ? `No university matches “${query.trim()}”` : "No universities yet"}
                </p>
                <p className="mt-1 text-pretty text-muted-foreground">
                  {query.trim()
                    ? "Try its short name or city."
                    : "Universities will appear here once they have been added."}
                </p>
                {onSearchText && query.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      onSearchText(query.trim());
                    }}
                    className={`${button.primary} mt-4 max-w-full`}
                  >
                    <Search className="size-4" /> Search homes for “{query.trim()}”
                  </button>
                )}
              </div>
            ) : (
              <>
                <p className="px-2 py-1.5 text-xs text-muted-foreground">
                  {query.trim()
                    ? `${matches.length} ${matches.length === 1 ? "match" : "matches"}`
                    : "Universities"}
                </p>
                <ul ref={listRef} id={listId} role="listbox" aria-label="Universities">
                  {matches.map((uni, index) => {
                    const on = index === active;
                    return (
                      <li
                        key={uni.id}
                        id={`${listId}-${uni.id}`}
                        data-index={index}
                        role="option"
                        aria-selected={on}
                        onPointerMove={() => setActive(index)}
                        onClick={() => pick(uni)}
                        className={`group flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-100 ${on ? "bg-muted" : ""}`}
                      >
                        <UniversityMark university={uni} size="chip" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{uni.name}</span>
                          <span className="block text-xs tabular-nums text-muted-foreground">
                            {cityAndCount(uni)}
                          </span>
                        </span>
                        <ArrowRight
                          className={`size-4 shrink-0 text-muted-foreground transition-[opacity,translate] duration-150 ease-out ${
                            on ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"
                          }`}
                        />
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-4 border-t px-5 py-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-3 max-sm:invisible">
              <span className="flex items-center gap-1">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd> to move
              </span>
              <span className="flex items-center gap-1">
                <Kbd>
                  <CornerDownLeft className="size-3" />
                </Kbd>{" "}
                to open
              </span>
            </span>
            <Link to="/search" onClick={() => onOpenChange(false)} className={inlineLink}>
              Browse all homes
            </Link>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border bg-background px-1 font-sans text-xs font-medium">
      {children}
    </kbd>
  );
}
