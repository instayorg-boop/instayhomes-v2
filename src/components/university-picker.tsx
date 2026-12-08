// Desktop university picker: a search window that opens over the page (like a command palette),
// with the search box on top and the universities under it. Phones keep the inline dropdown.
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CornerDownLeft, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { UniversityMark } from "@/components/university-mark";
import {
  cityAndCount,
  matchUniversities,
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
  const matches = matchUniversities(query, universities);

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
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] duration-200 data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 flex max-h-[76vh] w-[min(640px,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden rounded-3xl bg-background text-foreground shadow-[0_24px_80px_-20px_rgba(0,0,0,0.45)] outline-none duration-200 ease-out data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-top-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          <DialogPrimitive.Title className="sr-only">Find your university</DialogPrimitive.Title>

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
            className="flex h-16 shrink-0 items-center gap-3 border-b px-5"
          >
            <Search className="size-5 shrink-0 text-muted-foreground" />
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
              className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground/80"
            />
            <DialogPrimitive.Close className="shrink-0 rounded-md border px-2 py-1 text-xs font-semibold text-muted-foreground outline-none transition-[background-color,color] duration-150 ease-out hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              Esc
            </DialogPrimitive.Close>
          </form>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 [scrollbar-width:thin]">
            {!ready ? (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                Loading universities…
              </p>
            ) : matches.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="font-semibold">
                  {query.trim() ? `No university matches “${query.trim()}”` : "No universities yet"}
                </p>
                <p className="mt-1 text-pretty text-sm text-muted-foreground">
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
                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background outline-none transition-[scale,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]"
                  >
                    <Search className="size-4" /> Search homes for “{query.trim()}”
                  </button>
                )}
              </div>
            ) : (
              <>
                <p className="px-3 pb-1.5 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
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
                        className={`group flex min-h-14 cursor-pointer items-center gap-3.5 rounded-xl px-3 py-2.5 transition-colors duration-100 ${on ? "bg-muted" : ""}`}
                      >
                        <UniversityMark university={uni} size="chip" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold">
                            {uni.name}
                          </span>
                          <span className="block text-[13px] tabular-nums text-muted-foreground">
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

          <div className="flex shrink-0 items-center justify-between gap-4 border-t bg-muted/40 px-5 py-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-3">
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
            <Link
              to="/search"
              onClick={() => onOpenChange(false)}
              className="rounded-sm font-semibold text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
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
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border bg-background px-1 font-sans text-[11px] font-semibold">
      {children}
    </kbd>
  );
}
