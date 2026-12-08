import { useRef, useState } from "react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { adminHead, StatusPill } from "@/components/admin-ui";
import { primaryButton, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import {
  cardNameCls,
  EmptyList,
  FiltersButton,
  ListNote,
  ListTable,
  PageTop,
  plainClick,
  rowCls,
  SearchBox,
  stop,
} from "@/components/admin-listings-kit";
import {
  UniversityActiveAllToggle,
  UniversityStatus,
  UniLogo,
  UniversityDrawer,
  UniversityMenu,
} from "@/components/admin-universities-drawer";
import { UniversityTasks, type UniversityTask } from "@/components/admin-universities-tasks";
import { ChipMenu, OptionPills, pillSoft } from "@/components/admin-users-kit";
import { useListingDb } from "@/lib/admin-listings";
import {
  campusCities,
  campusesOf,
  universitiesSearch,
  useUniversityDb,
  type AdminUniversity,
  type Campus,
  type UniversitiesSearch,
} from "@/lib/admin-universities";
import { useCan } from "@/lib/admin-team";
import { fmtShortDate } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/universities/")({
  validateSearch: universitiesSearch,
  head: () =>
    adminHead(
      "Universities",
      "Universities and their campuses, used to link listings and work out distances.",
    ),
  component: Universities,
});

type Sort = "name" | "listings" | "updated";
const sortOptions: { value: Sort; label: string }[] = [
  { value: "name", label: "Name A–Z" },
  { value: "listings", label: "Most listings nearby" },
  { value: "updated", label: "Recently updated" },
];

type RowData = { u: AdminUniversity; campuses: Campus[]; listings: number };

function Universities() {
  const db = useUniversityDb();
  const listings = useListingDb().listings;
  const can = useCan();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const router = useRouter();

  const [q, setQ] = useState("");
  const [city, setCity] = useState("all");
  const [sort, setSort] = useState<Sort>("name");
  const [hasCampus, setHasCampus] = useState<"any" | "yes" | "no">("any");
  const [hasListings, setHasListings] = useState<"any" | "yes" | "no">("any");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [task, setTask] = useState<UniversityTask | null>(
    search.add && can("universities") ? { kind: "add" } : null,
  );

  // The drawer follows ?university=. Opening pushes a history entry, so Back closes it.
  const openedHere = useRef(false);
  const [shown, setShown] = useState(search.university ?? null);
  if (search.university && search.university !== shown) setShown(search.university);
  const openUni = (id: string) => {
    openedHere.current = true;
    void navigate({
      search: ({ add: _a, ...prev }: UniversitiesSearch) => ({ ...prev, university: id }),
    });
  };
  const closeUni = () => {
    if (openedHere.current) {
      openedHere.current = false;
      router.history.back();
    } else {
      void navigate({
        search: ({ university: _u, ...rest }: UniversitiesSearch) => rest,
        replace: true,
      });
    }
  };
  const closeTask = () => {
    setTask(null);
    if (search.add)
      void navigate({ search: ({ add: _a, ...rest }: UniversitiesSearch) => rest, replace: true });
  };

  const all: RowData[] = db.universities.map((u) => {
    const campuses = campusesOf(db, u.id);
    const ids = new Set(campuses.map((c) => c.id));
    return {
      u,
      campuses,
      listings: listings.filter((l) => l.campuses.some((c) => ids.has(c.campusId))).length,
    };
  });
  const cities = campusCities(db);
  const noCampus = all.filter((r) => r.campuses.length === 0).length;

  const needle = q.trim().toLowerCase();
  const rows = all
    .filter(
      ({ u, campuses, listings: n }) =>
        (city === "all" || campuses.some((c) => c.city === city)) &&
        (hasCampus === "any" ||
          (hasCampus === "yes" ? campuses.length > 0 : campuses.length === 0)) &&
        (hasListings === "any" || (hasListings === "yes" ? n > 0 : n === 0)) &&
        (!needle ||
          [u.name, u.short, ...campuses.map((c) => `${c.name} ${c.city}`)].some((f) =>
            f.toLowerCase().includes(needle),
          )),
    )
    .sort((a, b) =>
      sort === "listings"
        ? b.listings - a.listings || a.u.name.localeCompare(b.u.name)
        : sort === "updated"
          ? b.u.updatedAt.localeCompare(a.u.updatedAt)
          : a.u.name.localeCompare(b.u.name),
    );
  const filterCount = [sort !== "name", hasCampus !== "any", hasListings !== "any"].filter(
    Boolean,
  ).length;
  const filtered = Boolean(needle) || filterCount > 0 || city !== "all";
  const resetFilters = () => {
    setSort("name");
    setHasCampus("any");
    setHasListings("any");
  };
  const clearAll = () => {
    setQ("");
    setCity("all");
    resetFilters();
  };

  return (
    <>
      <PageTop
        title="Universities"
        sub={
          <>
            <span className="tabular-nums">{db.universities.length}</span> universities ·{" "}
            <span className="tabular-nums">{db.campuses.length}</span> campuses
            {noCampus > 0 && (
              <>
                {" "}
                ·{" "}
                <span className="font-semibold text-foreground">
                  <span className="tabular-nums">{noCampus}</span> with no campus yet
                </span>
              </>
            )}
          </>
        }
      >
        {can("universities") && (
          <button type="button" onClick={() => setTask({ kind: "add" })} className={primaryButton}>
            <Plus className="size-4" aria-hidden /> Add university
          </button>
        )}
      </PageTop>

      <div className="flex items-center gap-2">
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Search universities"
          label="Search by name, campus or city"
        />
        <ChipMenu
          label="City"
          value={city}
          onChange={setCity}
          options={[
            { value: "all", label: "Any city" },
            ...cities.map((c) => ({
              value: c,
              label: `${c} · ${all.filter((r) => r.campuses.some((x) => x.city === c)).length}`,
            })),
          ]}
          allValue="all"
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      <ListNote
        shown={rows.length}
        total={all.length}
        filtered={filtered}
        onClear={clearAll}
        hint="Listings link to campuses, and distances are worked out from each campus's map location."
      />

      <ResponsiveModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        size="sm"
        title="Filters"
        description="Narrow the list down. Changes apply straight away."
        footer={
          <>
            <button type="button" onClick={resetFilters} className={secondaryButton}>
              Clear
            </button>
            <button type="button" onClick={() => setFiltersOpen(false)} className={primaryButton}>
              Show {rows.length} universit{rows.length === 1 ? "y" : "ies"}
            </button>
          </>
        }
      >
        <div className="grid gap-6 md:grid-cols-2 md:gap-x-10">
          <OptionPills label="Sort by" value={sort} onChange={setSort} options={sortOptions} />
          <OptionPills
            label="Campuses"
            value={hasCampus}
            onChange={setHasCampus}
            options={[
              { value: "any", label: "Any" },
              { value: "yes", label: "Has campuses" },
              { value: "no", label: `No campus yet · ${noCampus}` },
            ]}
          />
          <OptionPills
            label="Listings nearby"
            value={hasListings}
            onChange={setHasListings}
            options={[
              { value: "any", label: "Any" },
              { value: "yes", label: "Has listings" },
              { value: "no", label: "None yet" },
            ]}
          />
        </div>
      </ResponsiveModal>

      {rows.length === 0 ? (
        <EmptyList filtered={filtered} onClear={clearAll}>
          {filtered
            ? "No universities match these filters."
            : 'No universities yet. Use "Add university" to add the first one, then give it a campus.'}
        </EmptyList>
      ) : (
        <>
          <ul className="mt-4 space-y-3 md:hidden" aria-label="Universities">
            {rows.map((r) => (
              <UniCard key={r.u.id} row={r} onOpen={openUni} onTask={setTask} />
            ))}
          </ul>
          <div className="@container">
            <ListTable
              label="Universities"
              head={
                <>
                  <th scope="col">University</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="@max-2xl:hidden">
                    Campuses
                  </th>
                  <th scope="col" className="whitespace-nowrap @max-4xl:hidden">
                    Listings
                  </th>
                  <th scope="col" className="@max-5xl:hidden">
                    Updated
                  </th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </>
              }
            >
              {rows.map((r) => (
                <UniRow key={r.u.id} row={r} search={search} onOpen={openUni} onTask={setTask} />
              ))}
            </ListTable>
          </div>
        </>
      )}

      <UniversityDrawer
        universityId={shown}
        open={Boolean(search.university)}
        onOpenChange={(o) => {
          if (!o) closeUni();
        }}
        onTask={setTask}
      />
      <UniversityTasks task={task} onClose={closeTask} onCreated={openUni} />
    </>
  );
}

type RowProps = { row: RowData; onOpen: (id: string) => void; onTask: (t: UniversityTask) => void };

function campusLine(campuses: Campus[]) {
  if (campuses.length === 0) return null;
  const names = campuses
    .slice(0, 2)
    .map((c) => c.name)
    .join(", ");
  return campuses.length > 2 ? `${names} +${campuses.length - 2} more` : names;
}

function UniRow({
  row: { u, campuses, listings: n },
  onOpen,
  onTask,
  search,
}: RowProps & { search: UniversitiesSearch }) {
  const cities = [...new Set(campuses.map((c) => c.city))].join(", ");
  return (
    <tr onClick={() => onOpen(u.id)} className={rowCls}>
      <td className="w-1/2">
        <div className="flex items-center gap-3">
          <UniLogo u={u} className="h-11 w-14" />
          <div className="min-w-40">
            <Link
              to="/admin/universities"
              search={{ ...search, university: u.id }}
              onClick={(e) => {
                stop(e);
                if (plainClick(e)) {
                  e.preventDefault();
                  onOpen(u.id);
                }
              }}
              className="block rounded-sm font-semibold text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {u.name}
            </Link>
            <span className="block text-xs text-muted-foreground">{u.short}</span>
          </div>
        </div>
      </td>
      <td>
        <UniversityStatus campuses={campuses} />
      </td>
      {/* max-w-0 lets this column take the space left over and cut long names short. */}
      <td className="w-1/2 max-w-0 @max-2xl:hidden">
        {campuses.length === 0 ? (
          <StatusPill status="danger" label="No campus yet" />
        ) : (
          <>
            <span className="block truncate" title={campuses.map((c) => c.name).join(", ")}>
              {campuses[0]!.name}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {cities}
              {campuses.length > 1 && ` · ${campuses.length} campuses`}
            </span>
          </>
        )}
      </td>
      <td className="tabular-nums @max-4xl:hidden">
        {n === 0 ? <span className="text-muted-foreground">None</span> : n}
      </td>
      <td className="whitespace-nowrap tabular-nums text-muted-foreground @max-5xl:hidden">
        {fmtShortDate(u.updatedAt)}
      </td>
      <td>
        <div className="flex items-center justify-end gap-2">
          <UniversityActiveAllToggle
            universityId={u.id}
            short={u.short}
            campuses={campuses}
            className="min-h-9 px-3 text-[13px]"
          />
          <UniversityMenu u={u} onOpen={() => onOpen(u.id)} onTask={onTask} />
        </div>
      </td>
    </tr>
  );
}

function UniCard({ row: { u, campuses, listings: n }, onOpen, onTask }: RowProps) {
  const edit = useCan()("universities");
  return (
    <li className="relative rounded-3xl border bg-card p-4">
      <div
        className={cn("flex items-center gap-3", !campuses.some((c) => c.active) && "opacity-60")}
      >
        <UniLogo u={u} className="size-12" />
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => onOpen(u.id)} className={cardNameCls}>
            {u.name}
          </button>
          <p className="truncate text-[13px] text-muted-foreground">
            {u.short} ·{" "}
            {n === 0 ? "no listings nearby" : `${n} listing${n === 1 ? "" : "s"} nearby`}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <UniversityStatus campuses={campuses} />
        {campuses.length === 0 ? (
          <StatusPill status="danger" label="No campus yet" />
        ) : (
          <p className="text-sm">
            {campuses.length} campus{campuses.length === 1 ? "" : "es"}: {campusLine(campuses)}
          </p>
        )}
      </div>
      <div className="relative z-10 mt-4 flex gap-2">
        <UniversityActiveAllToggle
          universityId={u.id}
          short={u.short}
          campuses={campuses}
          className="flex-1"
        />
        {edit && (
          <button
            type="button"
            onClick={() => onTask({ kind: "campus", universityId: u.id, campusId: null })}
            className={cn(pillSoft, "flex-1")}
          >
            <Plus className="size-4" aria-hidden /> Add a campus
          </button>
        )}
        <UniversityMenu u={u} onOpen={() => onOpen(u.id)} onTask={onTask} />
      </div>
    </li>
  );
}
