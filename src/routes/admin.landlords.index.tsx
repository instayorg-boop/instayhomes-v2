import { useRef, useState } from "react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { Phone, Plus, UserRound } from "@/components/admin-icons";
import { adminHead, cardCls } from "@/components/admin-ui";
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
import { LandlordDrawer, LandlordMenu, LandlordPill } from "@/components/admin-landlords-drawer";
import { LandlordTasks, type LandlordTask } from "@/components/admin-landlords-tasks";
import {
  ChipMenu,
  iconPill,
  OptionPills,
  pillSoft,
  WhatsAppLink,
} from "@/components/admin-users-kit";
import {
  landlordGroup,
  landlordsSearch,
  resetLandlordDb,
  useLandlordDb,
  type Landlord,
  type LandlordGroup,
  type LandlordsSearch,
} from "@/lib/admin-landlords";
import { listingsOfLandlord, useListingDb, type ListingDb } from "@/lib/admin-listings";
import { useCan } from "@/lib/admin-team";
import { fmtShortDate, telUrl } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/landlords/")({
  validateSearch: landlordsSearch,
  head: () =>
    adminHead("Landlords", "Everyone who lets homes on Instay Homes, and what we've checked."),
  component: Landlords,
});

type TabId = "all" | LandlordGroup;
const tabs: { id: TabId; label: string }[] = [
  { id: "all", label: "Everyone" },
  { id: "pending", label: "Checks in progress" },
  { id: "unverified", label: "Not verified" },
  { id: "verified", label: "Verified" },
  { id: "deactivated", label: "Deactivated" },
];

type Sort = "name" | "updated" | "listings";
const sortOptions: { value: Sort; label: string }[] = [
  { value: "name", label: "Name A–Z" },
  { value: "updated", label: "Recently updated" },
  { value: "listings", label: "Most listings" },
];

function Landlords() {
  const db = useLandlordDb();
  const listingDb = useListingDb();
  const can = useCan();
  const search = Route.useSearch();
  const tab: TabId = search.status ?? "all";
  const navigate = useNavigate({ from: Route.fullPath });
  const router = useRouter();

  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("name");
  const [contact, setContact] = useState<"any" | "whatsapp" | "calls">("any");
  const [has, setHas] = useState<"any" | "live" | "none">("any");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [task, setTask] = useState<LandlordTask | null>(
    search.add && can("landlords") ? { kind: "add" } : null,
  );

  // The drawer follows ?landlord=. Opening pushes a history entry, so Back closes it.
  const openedHere = useRef(false);
  const [shown, setShown] = useState(search.landlord ?? null);
  if (search.landlord && search.landlord !== shown) setShown(search.landlord);
  const openLandlord = (id: string) => {
    openedHere.current = true;
    void navigate({ search: (prev: LandlordsSearch) => ({ ...prev, landlord: id }) });
  };
  const closeLandlord = () => {
    if (openedHere.current) {
      openedHere.current = false;
      router.history.back();
    } else {
      void navigate({
        search: ({ landlord: _l, ...rest }: LandlordsSearch) => rest,
        replace: true,
      });
    }
  };
  const setTab = (id: TabId) =>
    void navigate({
      search: ({ status: _s, ...prev }: LandlordsSearch) =>
        id === "all" ? prev : { ...prev, status: id },
      replace: true,
    });
  const openCreated = (id: string) => {
    openedHere.current = true;
    void navigate({
      search: ({ add: _a, ...prev }: LandlordsSearch) => ({ ...prev, landlord: id }),
    });
  };
  const closeTask = () => {
    setTask(null);
    if (search.add)
      void navigate({ search: ({ add: _a, ...rest }: LandlordsSearch) => rest, replace: true });
  };

  const all = db.landlords;
  const count = (id: TabId) =>
    id === "all" ? all.length : all.filter((l) => landlordGroup(l) === id).length;
  const toCheck = all.filter((l) => l.active && l.verification !== "verified").length;
  const nListings = (l: Landlord) => listingsOfLandlord(listingDb, l.id);

  const needle = q.trim().toLowerCase().replace(/\s/g, "");
  const rows = all
    .filter(
      (l) =>
        (tab === "all" || landlordGroup(l) === tab) &&
        (contact === "any" || (contact === "whatsapp" ? Boolean(l.whatsapp) : !l.whatsapp)) &&
        (has === "any" ||
          (has === "live"
            ? nListings(l).some((x) => x.status === "live")
            : nListings(l).length === 0)) &&
        (!needle ||
          [l.name, l.email, l.phone, l.whatsapp].some((f) =>
            f.toLowerCase().replace(/\s/g, "").includes(needle),
          )),
    )
    .sort((a, b) =>
      sort === "updated"
        ? b.updatedAt.localeCompare(a.updatedAt)
        : sort === "listings"
          ? nListings(b).length - nListings(a).length || a.name.localeCompare(b.name)
          : a.name.localeCompare(b.name),
    );
  const filterCount = [sort !== "name", contact !== "any", has !== "any"].filter(Boolean).length;
  const filtered = Boolean(needle) || filterCount > 0 || tab !== "all";
  const resetFilters = () => {
    setSort("name");
    setContact("any");
    setHas("any");
  };
  const clearAll = () => {
    setQ("");
    resetFilters();
    setTab("all");
  };

  const rowProps = { listingDb, onOpen: openLandlord, onTask: setTask };

  return (
    <>
      <PageTop
        title="Landlords"
        sub={
          <>
            <span className="tabular-nums">{all.filter((l) => l.active).length}</span> active ·{" "}
            <span className="tabular-nums">{count("verified")}</span> verified ·{" "}
            {toCheck > 0 ? (
              <span className="font-medium text-foreground">
                <span className="tabular-nums">{toCheck}</span> to check
              </span>
            ) : (
              "nobody to check"
            )}
          </>
        }
      >
        {can("landlords") && (
          <button type="button" onClick={() => setTask({ kind: "add" })} className={primaryButton}>
            <Plus className="size-4" aria-hidden /> Add landlord
          </button>
        )}
      </PageTop>

      <div className="flex items-center gap-2">
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Search landlords"
          label="Search by name, phone or email"
        />
        <ChipMenu
          label="Checks"
          value={tab}
          onChange={setTab}
          options={tabs.map((t) => ({ value: t.id, label: `${t.label} · ${count(t.id)}` }))}
          allValue="all"
        />
        <FiltersButton count={filterCount} onClick={() => setFiltersOpen(true)} />
      </div>
      <ListNote shown={rows.length} total={all.length} filtered={filtered} onClear={clearAll} />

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
              Show {rows.length} landlord{rows.length === 1 ? "" : "s"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <OptionPills label="Sort by" value={sort} onChange={setSort} options={sortOptions} />
          <OptionPills
            label="How to reach them"
            value={contact}
            onChange={setContact}
            options={[
              { value: "any", label: "Any" },
              { value: "whatsapp", label: "Has WhatsApp" },
              { value: "calls", label: "Calls only" },
            ]}
          />
          <OptionPills
            label="Listings"
            value={has}
            onChange={setHas}
            options={[
              { value: "any", label: "Any" },
              { value: "live", label: "Has live listings" },
              { value: "none", label: "No listings yet" },
            ]}
          />
        </div>
      </ResponsiveModal>

      {rows.length === 0 ? (
        <EmptyList filtered={filtered} onClear={clearAll}>
          {filtered
            ? "Nobody matches these filters."
            : 'No landlords yet. Use "Add landlord" to add the first one.'}
        </EmptyList>
      ) : (
        <>
          <ul className="mt-4 space-y-3 md:hidden" aria-label="Landlords">
            {rows.map((l) => (
              <LandlordCard key={l.id} l={l} {...rowProps} />
            ))}
          </ul>
          <ListTable
            label="Landlords"
            head={
              <>
                <th scope="col">Name</th>
                <th scope="col">Phone</th>
                <th scope="col">Checks</th>
                <th scope="col">Listings</th>
                <th scope="col">Updated</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </>
            }
          >
            {rows.map((l) => (
              <LandlordRow key={l.id} l={l} search={search} {...rowProps} />
            ))}
          </ListTable>
        </>
      )}

      <LandlordDrawer
        landlordId={shown}
        open={Boolean(search.landlord)}
        onOpenChange={(o) => {
          if (!o) closeLandlord();
        }}
        onTask={setTask}
      />
      <LandlordTasks
        task={task}
        onClose={closeTask}
        onCreated={openCreated}
        onDeleted={closeLandlord}
      />
    </>
  );
}

type RowProps = {
  l: Landlord;
  listingDb: ListingDb;
  onOpen: (id: string) => void;
  onTask: (t: LandlordTask) => void;
};

/** One quick way to reach them: WhatsApp when they have it, otherwise a call. */
function QuickContact({ l }: { l: Landlord }) {
  if (l.whatsapp)
    return (
      <WhatsAppLink
        phone={l.whatsapp}
        iconOnly
        label={`Message ${l.name} on WhatsApp`}
        onClick={stop}
      />
    );
  if (!l.phone) return null;
  return (
    <a href={telUrl(l.phone)} onClick={stop} aria-label={`Call ${l.name}`} className={iconPill}>
      <Phone className="size-4" aria-hidden />
    </a>
  );
}

function listingSummary(listingDb: ListingDb, l: Landlord) {
  const ls = listingsOfLandlord(listingDb, l.id);
  const live = ls.filter((x) => x.status === "live").length;
  return { n: ls.length, live };
}

function LandlordAvatar({ l, className }: { l: Landlord; className?: string }) {
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const photo = l.photo.trim();
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-subtle text-muted-foreground",
        className,
      )}
    >
      {photo && failedPhoto !== photo ? (
        <img
          src={photo}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedPhoto(photo)}
        />
      ) : (
        <UserRound className="size-4" aria-hidden />
      )}
    </span>
  );
}

function LandlordRow({
  l,
  listingDb,
  onOpen,
  onTask,
  search,
}: RowProps & { search: LandlordsSearch }) {
  const { n, live } = listingSummary(listingDb, l);
  return (
    <tr
      onClick={() => onOpen(l.id)}
      className={cn(rowCls, !l.active && "[&>td:not(:last-child)]:opacity-60")}
    >
      <td>
        <div className="flex items-center gap-3">
          <LandlordAvatar l={l} />
          <div className="min-w-0">
            <Link
              to="/admin/landlords"
              search={{ ...search, landlord: l.id }}
              onClick={(e) => {
                stop(e);
                if (plainClick(e)) {
                  e.preventDefault();
                  onOpen(l.id);
                }
              }}
              className={cn(nameLinkCls, "max-w-64")}
            >
              {l.name}
            </Link>
            <span className="block max-w-64 truncate text-xs text-muted-foreground">
              {l.email || "No email"}
            </span>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap tabular-nums">
        {l.phone}
        <span className="block text-xs text-muted-foreground">
          {l.whatsapp
            ? l.whatsapp === l.phone
              ? "WhatsApp on this number"
              : "WhatsApp on another number"
            : "Calls only"}
        </span>
      </td>
      <td>
        <LandlordPill l={l} />
      </td>
      <td className="tabular-nums">
        {n === 0 ? (
          <span className="text-muted-foreground">None</span>
        ) : (
          <>
            {n} <span className="text-xs text-muted-foreground">· {live} live</span>
          </>
        )}
      </td>
      <td className="whitespace-nowrap tabular-nums text-muted-foreground">
        {fmtShortDate(l.updatedAt)}
      </td>
      <td>
        <div className="flex items-center justify-end gap-1">
          <QuickContact l={l} />
          <LandlordMenu l={l} onOpen={() => onOpen(l.id)} onTask={onTask} />
        </div>
      </td>
    </tr>
  );
}

function LandlordCard({ l, listingDb, onOpen, onTask }: RowProps) {
  const { n, live } = listingSummary(listingDb, l);
  return (
    <li className={cn(cardCls, "relative p-4")}>
      <div className="flex items-center gap-3">
        <LandlordAvatar l={l} className="size-11" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <button type="button" onClick={() => onOpen(l.id)} className={cardNameCls}>
              {l.name}
            </button>
            <LandlordPill l={l} className="shrink-0" />
          </div>
          <p className="mt-0.5 truncate text-[13px] tabular-nums text-muted-foreground">
            {l.phone}
            {l.whatsapp ? "" : " · calls only"}
          </p>
        </div>
      </div>
      <p className="mt-1.5 text-sm">
        {n === 0 ? "No listings yet" : `${n} listing${n === 1 ? "" : "s"} · ${live} live`}
      </p>
      <div className="relative z-10 mt-4 flex gap-2">
        {l.whatsapp ? (
          <WhatsAppLink phone={l.whatsapp} className="flex-1">
            WhatsApp
          </WhatsAppLink>
        ) : l.phone ? (
          <a href={telUrl(l.phone)} className={cn(pillSoft, "flex-1")}>
            <Phone className="size-4" aria-hidden /> Call
          </a>
        ) : null}
        <LandlordMenu l={l} onOpen={() => onOpen(l.id)} onTask={onTask} />
      </div>
    </li>
  );
}
