import { useRef, useState } from "react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { BedDouble, ImageOff, Plus } from "@/components/admin-icons";
import { adminHead, cardCls, focusRing, StatusPill } from "@/components/admin-ui";
import { primaryButton, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import {
  cardNameCls,
  EmptyList,
  FiltersButton,
  ListNote,
  ListTable,
  nameLinkCls,
  PageTop,
  plainClick,
  rowCls,
  SearchBox,
  stop,
} from "@/components/admin-listings-kit";
import { ListingDrawer, ListingMenu } from "@/components/admin-listings-drawer";
import { ListingTasks, type ListingTask } from "@/components/admin-listings-tasks";
import { ChipMenu, OptionPills, pillSoft, WhatsAppLink } from "@/components/admin-users-kit";
import {
  checkInText,
  coverPhoto,
  daysSinceUpdate,
  genderLabel,
  homeTypes,
  isStale,
  listingsSearch,
  resetListingDb,
  sortListings,
  STALE_DAYS,
  statusLabel,
  totalAvailable,
  useListingDb,
  type Listing,
  type ListingGender,
  type ListingSort,
  type ListingsSearch,
  type ListingStatus,
} from "@/lib/admin-listings";
import { campusLabel, useUniversityDb } from "@/lib/admin-universities";
import { landlordById, useLandlordDb, type Landlord } from "@/lib/admin-landlords";
import { useCurrentAdmin } from "@/lib/admin-team";
import { fmtShortDate } from "@/lib/admin-users";
import type { HomeType } from "@/lib/homes";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/listings/")({
  validateSearch: listingsSearch,
  head: () => adminHead("Listings", "Every home on Instay Homes, with rooms and availability."),
  component: Listings,
});

type StatusId = "all" | ListingStatus;
const statusIds: StatusId[] = ["all", "live", "hidden", "draft"];

const sortOptions: { value: ListingSort; label: string }[] = [
  { value: "oldest-update", label: "Oldest update first" },
  { value: "newest-update", label: "Newest update first" },
  { value: "most-free", label: "Most rooms free" },
  { value: "name", label: "Name A–Z" },
];

function Listings() {
  const db = useListingDb();
  const uniDb = useUniversityDb();
  const landlordDb = useLandlordDb();
  const me = useCurrentAdmin();
  const search = Route.useSearch();
  const status: StatusId = search.status ?? "all";
  const navigate = useNavigate({ from: Route.fullPath });
  const router = useRouter();

  const [q, setQ] = useState("");
  const [sort, setSort] = useState<ListingSort>("oldest-update");
  const [updated, setUpdated] = useState<"any" | "stale">("any");
  const [landlord, setLandlord] = useState("all");
  const [uni, setUni] = useState("all");
  const [gender, setGender] = useState<"all" | ListingGender>("all");
  const [homeType, setHomeType] = useState<"all" | HomeType>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [task, setTask] = useState<ListingTask | null>(search.add ? { kind: "add" } : null);

  // The drawer follows ?listing=. Opening pushes a history entry, so Back closes it.
  const openedHere = useRef(false);
  const [shown, setShown] = useState(search.listing ?? null);
  if (search.listing && search.listing !== shown) setShown(search.listing);
  const openListing = (id: string) => {
    openedHere.current = true;
    void navigate({ search: (prev: ListingsSearch) => ({ ...prev, listing: id }) });
  };
  const closeListing = () => {
    if (openedHere.current) {
      openedHere.current = false;
      router.history.back();
    } else {
      void navigate({ search: ({ listing: _l, ...rest }: ListingsSearch) => rest, replace: true });
    }
  };
  const setStatus = (id: StatusId) =>
    void navigate({
      search: ({ status: _s, ...prev }: ListingsSearch) =>
        id === "all" ? prev : { ...prev, status: id },
      replace: true,
    });
  const closeTask = () => {
    setTask(null);
    if (search.add)
      void navigate({ search: ({ add: _a, ...rest }: ListingsSearch) => rest, replace: true });
  };

  const all = db.listings;
  const count = (id: StatusId) =>
    id === "all" ? all.length : all.filter((l) => l.status === id).length;
  const staleCount = all.filter((l) => isStale(l)).length;
  const llName = (l: Listing) => landlordById(landlordDb, l.landlordId)?.name ?? "";

  const needle = q.trim().toLowerCase();
  const uniCampuses = (id: string) =>
    new Set(uniDb.campuses.filter((c) => c.universityId === id).map((c) => c.id));
  const uniSet = uni === "all" ? null : uniCampuses(uni);
  const rows = sortListings(
    all.filter(
      (l) =>
        (status === "all" || l.status === status) &&
        (updated === "any" || isStale(l)) &&
        (landlord === "all" || (landlord === "none" ? !l.landlordId : l.landlordId === landlord)) &&
        (!uniSet || l.campuses.some((c) => uniSet.has(c.campusId))) &&
        (gender === "all" || l.gender === gender) &&
        (homeType === "all" || l.homeType === homeType) &&
        (!needle ||
          [
            l.title,
            l.area,
            l.city,
            llName(l),
            ...l.campuses.map((c) => campusLabel(uniDb, c.campusId)),
          ].some((x) => x.toLowerCase().includes(needle))),
    ),
    sort,
  );
  const filterCount = [
    sort !== "oldest-update",
    updated !== "any",
    landlord !== "all",
    uni !== "all",
    gender !== "all",
    homeType !== "all",
  ].filter(Boolean).length;
  const filtered = Boolean(needle) || filterCount > 0 || status !== "all";
  const resetFilters = () => {
    setSort("oldest-update");
    setUpdated("any");
    setLandlord("all");
    setUni("all");
    setGender("all");
    setHomeType("all");
  };
  const clearAll = () => {
    setQ("");
    resetFilters();
    setStatus("all");
  };

  const landlordOptions = [
    { value: "all", label: "Anyone" },
    ...[...landlordDb.landlords]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((l) => ({ value: l.id, label: l.name })),
    { value: "none", label: "No landlord yet" },
  ];
  const uniOptions = [
    { value: "all", label: "Any university" },
    ...[...uniDb.universities]
      .filter((u) => all.some((l) => l.campuses.some((c) => uniCampuses(u.id).has(c.campusId))))
      .sort((a, b) => a.short.localeCompare(b.short))
      .map((u) => ({ value: u.id, label: u.short })),
  ];

  const rowProps = {
    uniDb,
    campuses: uniDb.campuses,
    from: me.name,
    onOpen: openListing,
    onTask: setTask,
  };

  return (
    <>
      <PageTop
        title="Listings"
        sub={
          <>
            <span className="tabular-nums">{all.length}</span> homes ·{" "}
            <span className="tabular-nums">{count("live")}</span> live ·{" "}
            {staleCount > 0 ? (
              <span className="font-medium text-foreground">
                <span className="tabular-nums">{staleCount}</span> not updated for {STALE_DAYS}+
                days
              </span>
            ) : all.length > 0 ? (
              "all up to date"
            ) : (
              "nothing to update yet"
            )}
          </>
        }
      >
        <button type="button" onClick={() => setTask({ kind: "add" })} className={primaryButton}>
          <Plus className="size-4" aria-hidden /> Add listing
        </button>
      </PageTop>

      {/* One row: search, status, and everything else behind Filters */}
      <div className="flex items-center gap-2">
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Search listings"
          label="Search by name, area, landlord or campus"
        />
        <ChipMenu
          label="Status"
          value={status}
          onChange={setStatus}
          options={statusIds.map((s) => ({
            value: s,
            label: `${s === "all" ? "All" : statusLabel[s]} · ${count(s)}`,
          }))}
          allValue="all"
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      <ListNote
        shown={rows.length}
        total={all.length}
        filtered={filtered}
        onClear={clearAll}
        hint="Oldest updates are at the top: those need checking with the landlord."
      />

      <ResponsiveModal
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        size="lg"
        title="Filters"
        description="Narrow the list down. Changes apply straight away."
        footer={
          <>
            <button type="button" onClick={resetFilters} className={secondaryButton}>
              Clear
            </button>
            <button type="button" onClick={() => setFiltersOpen(false)} className={primaryButton}>
              Show {rows.length} listing{rows.length === 1 ? "" : "s"}
            </button>
          </>
        }
      >
        <div className="grid gap-4 md:grid-cols-2 md:gap-x-6">
          <OptionPills label="Sort by" value={sort} onChange={setSort} options={sortOptions} />
          <OptionPills
            label="Last updated"
            value={updated}
            onChange={setUpdated}
            options={[
              { value: "any", label: "Any time" },
              { value: "stale", label: `Not for ${STALE_DAYS}+ days · ${staleCount}` },
            ]}
          />
          <OptionPills
            label="Landlord"
            value={landlord}
            onChange={setLandlord}
            options={landlordOptions}
          />
          <OptionPills label="Near" value={uni} onChange={setUni} options={uniOptions} />
          <OptionPills
            label="Who can live here"
            value={gender}
            onChange={setGender}
            options={[
              { value: "all", label: "Anyone" },
              ...(Object.keys(genderLabel) as ListingGender[]).map((g) => ({
                value: g,
                label: genderLabel[g],
              })),
            ]}
          />
          <OptionPills
            label="Home type"
            value={homeType}
            onChange={setHomeType}
            options={[
              { value: "all", label: "Any type" },
              ...homeTypes.map((t) => ({ value: t, label: t })),
            ]}
          />
        </div>
      </ResponsiveModal>

      {rows.length === 0 ? (
        <EmptyList filtered={filtered} onClear={clearAll}>
          {filtered
            ? "No listings match these filters."
            : uniDb.universities.length === 0
              ? "No listings yet. Add a university and its campus first, then add a listing."
              : 'No listings yet. Use "Add listing" to create the first one.'}
        </EmptyList>
      ) : (
        <>
          <ul className="mt-3 space-y-3 md:hidden" aria-label="Listings">
            {rows.map((l) => (
              <ListingCard
                key={l.id}
                l={l}
                landlord={landlordById(landlordDb, l.landlordId)}
                {...rowProps}
              />
            ))}
          </ul>
          <ListTable
            label="Listings"
            head={
              <>
                <th scope="col">Home</th>
                <th scope="col">Nearby campus</th>
                <th scope="col">Rooms free</th>
                <th scope="col">Last updated</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </>
            }
          >
            {rows.map((l) => (
              <ListingRow
                key={l.id}
                l={l}
                landlord={landlordById(landlordDb, l.landlordId)}
                search={search}
                {...rowProps}
              />
            ))}
          </ListTable>
        </>
      )}

      <ListingDrawer
        listingId={shown}
        open={Boolean(search.listing)}
        onOpenChange={(o) => {
          if (!o) closeListing();
        }}
        onTask={setTask}
      />
      <ListingTasks
        task={task}
        onClose={closeTask}
        onDeleted={() => {
          closeTask();
          closeListing();
        }}
      />
    </>
  );
}

/* ── Rows and cards ── */

type RowProps = {
  l: Listing;
  landlord: Landlord | null;
  uniDb: ReturnType<typeof useUniversityDb>;
  campuses: ReturnType<typeof useUniversityDb>["campuses"];
  from: string;
  onOpen: (id: string) => void;
  onTask: (t: ListingTask) => void;
};

function Thumb({ l, className }: { l: Listing; className?: string }) {
  const cover = coverPhoto(l);
  return cover ? (
    <img
      src={cover.src}
      alt=""
      className={cn("shrink-0 rounded-lg object-cover", className)}
      loading="lazy"
    />
  ) : (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-subtle text-muted-foreground",
        className,
      )}
    >
      <ImageOff className="size-4" aria-hidden />
    </span>
  );
}

function nearest(l: Listing) {
  return [...l.campuses].sort((a, b) => a.distanceKm - b.distanceKm);
}

function QuickWhatsApp({
  l,
  landlord,
  from,
  label,
}: {
  l: Listing;
  landlord: Landlord | null;
  from: string;
  label?: boolean;
}) {
  if (!landlord?.whatsapp) return null;
  const text = checkInText(landlord.name, l.title, from);
  return label ? (
    <WhatsAppLink phone={landlord.whatsapp} text={text} className="flex-1">
      {landlord.name.split(" ")[0]}
    </WhatsAppLink>
  ) : (
    <WhatsAppLink
      phone={landlord.whatsapp}
      text={text}
      iconOnly
      label={`Message ${landlord.name} on WhatsApp about ${l.title}`}
      onClick={stop}
    />
  );
}

function ListingRow({
  l,
  landlord,
  uniDb,
  campuses,
  from,
  onOpen,
  onTask,
  search,
}: RowProps & { search: ListingsSearch }) {
  const near = nearest(l);
  const stale = isStale(l);
  return (
    <tr onClick={() => onOpen(l.id)} className={rowCls}>
      <td>
        <div className="flex min-w-0 items-center gap-3">
          <Thumb l={l} className="size-10" />
          <div className="min-w-0">
            <Link
              to="/admin/listings"
              search={{ ...search, listing: l.id }}
              onClick={(e) => {
                stop(e);
                if (plainClick(e)) {
                  e.preventDefault();
                  onOpen(l.id);
                }
              }}
              className={cn(nameLinkCls, "max-w-64")}
            >
              {l.title}
            </Link>
            <span className="block max-w-64 truncate text-xs text-muted-foreground">
              {l.area}, {l.city} · {landlord?.name ?? "No landlord"}
            </span>
          </div>
        </div>
      </td>
      <td>
        {near[0] ? (
          <>
            <span className="block max-w-48 truncate">{campusLabel(uniDb, near[0].campusId)}</span>
            <span className="block text-xs tabular-nums text-muted-foreground">
              {near[0].distanceKm} km{near.length > 1 ? ` · +${near.length - 1} more` : ""}
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">None</span>
        )}
      </td>
      <td>
        {l.rooms.length === 0 ? (
          <span className="text-muted-foreground">No rooms</span>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              stop(e);
              onTask({ kind: "availability", listingId: l.id });
            }}
            aria-label={`${totalAvailable(l)} free at ${l.title}. Update rooms free`}
            className={cn(
              "group -mx-2 inline-flex min-h-9 flex-col items-start rounded-lg px-2 py-1 text-left transition-colors duration-150 hover:bg-foreground/5",
              focusRing,
            )}
          >
            <span className="font-medium tabular-nums">{totalAvailable(l)} free</span>
            <span className="text-xs text-muted-foreground underline-offset-4 group-hover:underline">
              {l.rooms.length} room type{l.rooms.length === 1 ? "" : "s"} · update
            </span>
          </button>
        )}
      </td>
      <td className="whitespace-nowrap">
        <span className="block tabular-nums text-muted-foreground">
          {fmtShortDate(l.updatedAt)}
        </span>
        {stale && (
          <StatusPill status="expiring" label={`${daysSinceUpdate(l)} days old`} className="mt-1" />
        )}
      </td>
      <td>
        <StatusPill status={l.status} label={statusLabel[l.status]} />
      </td>
      <td>
        <div className="flex items-center justify-end gap-1">
          <QuickWhatsApp l={l} landlord={landlord} from={from} />
          <ListingMenu
            l={l}
            landlord={landlord}
            campuses={campuses}
            onOpen={() => onOpen(l.id)}
            onTask={onTask}
          />
        </div>
      </td>
    </tr>
  );
}

function ListingCard({ l, landlord, uniDb, campuses, from, onOpen, onTask }: RowProps) {
  const near = nearest(l)[0];
  const stale = isStale(l);
  return (
    <li className={cn(cardCls, "relative p-4")}>
      <div className="flex gap-3">
        <Thumb l={l} className="size-14" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <button type="button" onClick={() => onOpen(l.id)} className={cardNameCls}>
              {l.title}
            </button>
            <StatusPill status={l.status} label={statusLabel[l.status]} className="shrink-0" />
          </div>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
            {l.area}, {l.city} · {landlord?.name ?? "No landlord"}
          </p>
          {near && (
            <p className="truncate text-[13px] text-muted-foreground">
              {near.distanceKm} km from {campusLabel(uniDb, near.campusId)}
            </p>
          )}
        </div>
      </div>
      <p className="mt-3 text-sm">
        <span className="font-medium tabular-nums">{totalAvailable(l)} free</span>
        <span className="text-muted-foreground"> · updated {fmtShortDate(l.updatedAt)}</span>
      </p>
      {stale && (
        <StatusPill
          status="expiring"
          label={`${daysSinceUpdate(l)} days since update`}
          className="mt-1.5"
        />
      )}
      <div className="relative z-10 mt-3 flex gap-2">
        {l.rooms.length > 0 && (
          <button
            type="button"
            onClick={() => onTask({ kind: "availability", listingId: l.id })}
            className={cn(pillSoft, "flex-1")}
          >
            <BedDouble className="size-4" aria-hidden /> Rooms free
          </button>
        )}
        <QuickWhatsApp l={l} landlord={landlord} from={from} label />
        <ListingMenu
          l={l}
          landlord={landlord}
          campuses={campuses}
          onOpen={() => onOpen(l.id)}
          onTask={onTask}
        />
      </div>
    </li>
  );
}
