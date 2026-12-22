// Phone university search: a full-screen sheet. Step 1 finds the university; step 2 picks the
// campus when more than one of its campuses has homes. Desktop keeps the UniversityPicker window.
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Building2, ChevronRight, History, MapPin, Search, X } from "@/components/icons";
import { button, input } from "@/components/calm-ui";
import { UniversityMark } from "@/components/university-mark";
import { universityDbQuery } from "@/lib/db/universities";
import { useRecentSearch } from "@/lib/recent";
import {
  matchUniversities,
  sortUniversitiesByListings,
  useUniversitiesStatus,
  type University,
} from "@/lib/universities";

type CampusOption = { id: string; name: string; city: string; homes: number };

const homes = (n: number) => (n === 0 ? "No homes yet" : `${n} home${n === 1 ? "" : "s"}`);

/** Active campuses of each university with their live home counts, most homes first. */
function useCampusesByUniversity() {
  const { data } = useQuery(universityDbQuery);
  return useMemo(() => {
    const byUni = new Map<string, CampusOption[]>();
    for (const c of data?.campuses ?? []) {
      if (!c.active) continue;
      const list = byUni.get(c.universityId) ?? [];
      list.push({
        id: c.id,
        name: c.name,
        city: c.city,
        homes: data?.campusListingCounts?.[c.id] ?? 0,
      });
      byUni.set(c.universityId, list);
    }
    for (const list of byUni.values()) list.sort((a, b) => b.homes - a.homes);
    return byUni;
  }, [data]);
}

/** The campus step is worth a tap only when at least two campuses have homes. */
const needsCampusStep = (campuses: CampusOption[] | undefined) =>
  (campuses ?? []).filter((c) => c.homes > 0).length >= 2;

/** For links that already know the university (the homepage tiles): does it need a campus pick? */
export function useNeedsCampusStep() {
  const campusesByUni = useCampusesByUniversity();
  return (universityId: string) => needsCampusStep(campusesByUni.get(universityId));
}

export function UniversitySearchSheet({
  open,
  onOpenChange,
  initialQuery,
  university,
  onPick,
  onSearchText,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuery: string;
  /** Already chosen (a homepage tile): open straight on its campus step. */
  university?: University | null;
  onPick: (university: University, campusId?: string) => void;
  onSearchText: (text: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [chosen, setChosen] = useState<University | null>(null);
  const { universities, ready } = useUniversitiesStatus();
  const campusesByUni = useCampusesByUniversity();
  const recent = useRecentSearch();
  const matches = useMemo(
    () => sortUniversitiesByListings(matchUniversities(query, universities)),
    [query, universities],
  );
  const recentUni = !query.trim()
    ? universities.find((u) => u.id === recent?.universityId)
    : undefined;

  // Each time it opens: start from step 1 with what was typed into the hero box.
  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    setChosen(university ?? null);
  }, [open, initialQuery, university]);

  const finish = (uni: University, campusId?: string) => {
    onOpenChange(false);
    onPick(uni, campusId);
  };
  const chooseUniversity = (uni: University) => {
    if (needsCampusStep(campusesByUni.get(uni.id))) setChosen(uni);
    else finish(uni);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Focus the search box (keyboard up), not the close button. The campus step keeps the default.
            const search = document.getElementById("university-sheet-search");
            if (search) {
              event.preventDefault();
              search.focus();
            }
          }}
          className="fixed inset-0 z-[72] flex flex-col bg-page text-foreground outline-none duration-300 ease-out data-[state=closed]:duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-8 data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-bottom-8"
        >
          <div className="flex h-14 shrink-0 items-center gap-2 px-3 pt-[env(safe-area-inset-top)]">
            {/* Opened on a university: nothing to go back to, so it closes. */}
            {chosen && !university ? (
              <button
                type="button"
                aria-label="Back to universities"
                onClick={() => setChosen(null)}
                className={button.icon}
              >
                <ArrowLeft className="size-4" />
              </button>
            ) : (
              <DialogPrimitive.Close aria-label="Close" className={button.icon}>
                <X className="size-4" />
              </DialogPrimitive.Close>
            )}
            <DialogPrimitive.Title className="type-subtitle flex-1 text-center">
              {chosen ? "Choose your campus" : "Find your university"}
            </DialogPrimitive.Title>
            <span aria-hidden className="size-9 shrink-0" />
          </div>

          {chosen ? (
            <CampusStep
              key={chosen.id}
              university={chosen}
              campuses={campusesByUni.get(chosen.id) ?? []}
              onPick={(campusId) => finish(chosen, campusId)}
            />
          ) : (
            <>
              <form
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (matches[0] && query.trim()) chooseUniversity(matches[0]);
                  else if (query.trim()) {
                    onOpenChange(false);
                    onSearchText(query.trim());
                  }
                }}
                className="relative shrink-0 px-4 pb-3"
              >
                <Search
                  aria-hidden
                  className="pointer-events-none absolute left-7 top-2.5 size-4 text-muted-foreground"
                />
                <input
                  id="university-sheet-search"
                  aria-label="Search for your university"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="University, short name or city"
                  autoComplete="off"
                  enterKeyHint="search"
                  className={`${input} pl-9 ${query ? "pr-9" : ""}`}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear"
                    onClick={() => {
                      setQuery("");
                      document.getElementById("university-sheet-search")?.focus();
                    }}
                    className="absolute right-5 top-0 flex size-9 items-center justify-center text-muted-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </form>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t px-2 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
                {!ready ? (
                  <p className="px-6 py-10 text-center text-muted-foreground">
                    Loading universities…
                  </p>
                ) : matches.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <p className="type-title">
                      {query.trim()
                        ? `No university matches “${query.trim()}”`
                        : "No universities yet"}
                    </p>
                    <p className="mt-1 text-pretty text-muted-foreground">
                      {query.trim()
                        ? "Try its short name or city, or look for homes in that area."
                        : "Universities will appear here once they have been added."}
                    </p>
                    {query.trim() && (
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
                    {recentUni && (
                      <Section label="Continue your search">
                        <UniversityRow
                          university={recentUni}
                          campuses={campusesByUni.get(recentUni.id)}
                          recent
                          onClick={() => chooseUniversity(recentUni)}
                        />
                      </Section>
                    )}
                    <Section label={query.trim() ? "Matching universities" : "All universities"}>
                      {matches.map((uni) => (
                        <UniversityRow
                          key={uni.id}
                          university={uni}
                          campuses={campusesByUni.get(uni.id)}
                          onClick={() => chooseUniversity(uni)}
                        />
                      ))}
                    </Section>
                    {query.trim() && (
                      <Section label="Or search an area">
                        <li>
                          <button
                            type="button"
                            onClick={() => {
                              onOpenChange(false);
                              onSearchText(query.trim());
                            }}
                            className="flex min-h-14 w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-[scale,background-color] duration-150 ease-out active:scale-[0.98] active:bg-muted"
                          >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                              <Search className="size-4 text-muted-foreground" />
                            </span>
                            <span className="min-w-0 flex-1 truncate">
                              Search homes for <span className="font-medium">“{query.trim()}”</span>
                            </span>
                          </button>
                        </li>
                      </Section>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="pb-2">
      <h3 className="px-2 pb-1 pt-2 text-[13px] font-medium text-muted-foreground">{label}</h3>
      <ul>{children}</ul>
    </section>
  );
}

function UniversityRow({
  university,
  campuses,
  recent,
  onClick,
}: {
  university: University;
  campuses: CampusOption[] | undefined;
  recent?: boolean;
  onClick: () => void;
}) {
  const many = needsCampusStep(campuses);
  const count = university.listings ?? 0;
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-14 w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-[scale,background-color] duration-150 ease-out active:scale-[0.98] active:bg-muted"
      >
        <UniversityMark university={university} size="chip" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{university.name}</span>
          <span className="block text-xs tabular-nums text-muted-foreground">
            {recent && <History className="mr-1 inline size-3 align-[-1px]" />}
            {[university.city, homes(count), many ? `${campuses!.length} campuses` : null]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        {many && <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
      </button>
    </li>
  );
}

function CampusStep({
  university,
  campuses,
  onPick,
}: {
  university: University;
  campuses: CampusOption[];
  onPick: (campusId?: string) => void;
}) {
  const total = university.listings ?? 0;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 duration-200 ease-out animate-in fade-in-0 slide-in-from-right-4">
      <div className="flex items-center gap-3">
        <UniversityMark university={university} size="chip" />
        <div className="min-w-0">
          <p className="truncate font-medium">{university.name}</p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {university.city} · {homes(total)}
          </p>
        </div>
      </div>

      <h2 className="type-heading mt-6 text-balance">Which campus do you study at?</h2>
      <p className="mt-1 text-pretty text-muted-foreground">
        We'll show the homes nearest to it first. You can switch campus on the next page.
      </p>

      <ul className="mt-4 divide-y overflow-hidden rounded-xl border bg-card">
        {campuses.map((campus) => (
          <li key={campus.id}>
            <button
              type="button"
              disabled={campus.homes === 0}
              onClick={() => onPick(campus.id)}
              className="flex min-h-16 w-full items-center gap-3 px-3 py-2.5 text-left transition-colors duration-150 active:bg-muted disabled:cursor-default"
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-md ${
                  campus.homes ? "bg-tint text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                <MapPin className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block font-medium ${campus.homes ? "" : "text-muted-foreground"}`}
                >
                  {campus.name}
                </span>
                <span className="block text-xs tabular-nums text-muted-foreground">
                  {campus.city} · {homes(campus.homes)}
                </span>
              </span>
              {campus.homes > 0 && (
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              )}
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => onPick(undefined)}
            className="flex min-h-16 w-full items-center gap-3 px-3 py-2.5 text-left transition-colors duration-150 active:bg-muted"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
              <Building2 className="size-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">All campuses</span>
              <span className="block text-xs tabular-nums text-muted-foreground">
                Not sure yet · {homes(total)}
              </span>
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </li>
      </ul>
    </div>
  );
}
