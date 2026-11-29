import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ImageOff, Minus, Plus, SearchX } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, FilterBar, focusRing, PageHeader, PillTabs, SearchInput, StatusPill, TableCard, TableEmpty, Td, textLink,
  Th, THead, Tr,
} from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  confirmUpToDate, coverPhoto, daysSinceUpdate, isStale, resetListingDb, setListingStatus, STALE_DAYS, statusLabel, totalAvailable,
  updateAvailability, useListingDb, type Listing, type ListingRoom, type ListingStatus,
} from "@/lib/admin-listings";
import { campusLabel, useUniversityDb } from "@/lib/admin-universities";
import { landlordById, useLandlordDb } from "@/lib/admin-landlords";
import { fmtDate } from "@/lib/admin-users";

export const Route = createFileRoute("/admin/listings/")({
  head: () => adminHead("Listings", "Every home on Instayhomes, with rooms and availability."),
  component: Listings,
});

const filters: ("all" | ListingStatus)[] = ["all", "live", "hidden", "draft"];

function Listings() {
  const db = useListingDb();
  const uniDb = useUniversityDb();
  const landlordDb = useLandlordDb();
  const [q, setQ] = useState("");
  const [f, setF] = useState<(typeof filters)[number]>("all");
  const [staleOnly, setStaleOnly] = useState(false);
  const needle = q.trim().toLowerCase();
  const staleCount = db.listings.filter((l) => isStale(l)).length;
  const rows = db.listings
    .filter((l) => (f === "all" || l.status === f) && (!staleOnly || isStale(l)))
    .filter((l) => !needle || [l.title, l.area, l.city, landlordById(landlordDb, l.landlordId)?.name ?? "", ...l.campuses.map((c) => campusLabel(uniDb, c.campusId))].some((x) => x.toLowerCase().includes(needle)))
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt)); // oldest update first: those need checking

  const toggle = (l: Listing) => {
    const to: ListingStatus = l.status === "live" ? "hidden" : "live";
    const problems = setListingStatus(l.id, to, uniDb.campuses);
    if (problems.length) toast.error(`${l.title} can't go live yet: ${problems.join("; ")}`);
    else toast.success(`${l.title} is now ${statusLabel[to].toLowerCase()}`);
  };

  return (
    <>
      <PageHeader
        title="Listings"
        sub={`${db.listings.length} homes, ${db.listings.filter((l) => l.status === "live").length} live`}
        action={<ActionButton asChild><Link to="/admin/listings/new"><Plus /> Add listing</Link></ActionButton>}
      />

      <PillTabs
        label="Status"
        items={filters.map((x) => ({
          id: x,
          label: x === "all" ? "All" : statusLabel[x],
          count: x === "all" ? db.listings.length : db.listings.filter((l) => l.status === x).length,
        }))}
        value={f}
        onChange={setF}
        className="mb-3"
      />
      <p className="mb-3 text-sm text-muted-foreground">Change "free" numbers right here; each change saves straight away. Oldest updates are at the top.</p>

      <TableCard
        label="Listings"
        minWidth={900}
        toolbar={
          <FilterBar className="mb-0">
            <SearchInput value={q} onChange={setQ} placeholder="Name, area, landlord or campus" label="Search listings" />
            <label className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-3 text-sm text-foreground shadow-xs">
              <Checkbox checked={staleOnly} onCheckedChange={(c) => setStaleOnly(c === true)} />
              Not updated for {STALE_DAYS}+ days
              <span className="min-w-5 rounded-full bg-muted px-1.5 text-center text-[11px] font-semibold leading-[18px] tabular-nums text-muted-foreground">{staleCount}</span>
            </label>
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{rows.length} shown</span>
          </FilterBar>
        }
        footer={
          <>
            Sample data. Changes you make are kept in this browser only.{" "}
            <button type="button" onClick={resetListingDb} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>Reset sample data</button>
          </>
        }
      >
        <THead>
          <Th>Home</Th><Th>Nearby campus</Th><Th>Rooms free</Th><Th>Last updated</Th><Th>Status</Th><Th>On site</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={6} icon={SearchX} title="No homes match that">
              {needle || staleOnly ? "Try another name, area or campus, or untick the not-updated filter." : "There are no homes with this status right now."}
            </TableEmpty>
          )}
          {rows.map((l) => {
            const cover = coverPhoto(l);
            const nearest = [...l.campuses].sort((a, b) => a.distanceKm - b.distanceKm);
            const stale = isStale(l);
            return (
              <Tr key={l.id} className="[&>td]:align-top">
                <Td>
                  <Link to="/admin/listings/$id" params={{ id: l.id }} className={cn("group flex min-w-0 items-center gap-3 rounded-lg", focusRing)}>
                    {cover ? (
                      <img src={cover.src} alt="" className="size-12 shrink-0 rounded-lg object-cover ring-1 ring-inset ring-foreground/10" />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><ImageOff className="size-4" aria-hidden /></span>
                    )}
                    <span className="min-w-0">
                      <span className="block max-w-64 truncate font-medium text-foreground underline-offset-4 group-hover:underline">{l.title}</span>
                      <span className="block max-w-64 truncate text-xs text-muted-foreground">{l.area}, {l.city} · {landlordById(landlordDb, l.landlordId)?.name ?? "No landlord"}</span>
                    </span>
                  </Link>
                </Td>
                <Td>
                  {nearest[0] ? (
                    <>
                      {campusLabel(uniDb, nearest[0].campusId)}
                      <span className="block text-xs tabular-nums text-muted-foreground">{nearest[0].distanceKm} km{nearest.length > 1 ? ` · +${nearest.length - 1} more` : ""}</span>
                    </>
                  ) : <span className="text-muted-foreground">None</span>}
                </Td>
                <Td>
                  {l.rooms.length === 0 ? <span className="text-muted-foreground">No rooms</span> : (
                    <ul className="space-y-1">
                      {l.rooms.map((r) => <li key={r.id}><AvailabilityCell listingId={l.id} room={r} /></li>)}
                      {l.rooms.length > 1 && <li className="text-xs tabular-nums text-muted-foreground">{totalAvailable(l)} in total</li>}
                    </ul>
                  )}
                </Td>
                <Td className="whitespace-nowrap">
                  <span className="tabular-nums text-muted-foreground">{fmtDate(l.updatedAt)}</span>
                  {stale && (
                    <span className="mt-1.5 flex flex-wrap items-center gap-2">
                      <StatusPill status="expiring" label={`${daysSinceUpdate(l)} days old`} />
                      <button type="button" className={cn(textLink, "text-xs underline")} onClick={() => { confirmUpToDate(l.id); toast.success(`${l.title} marked as checked today`); }}>Still correct</button>
                    </span>
                  )}
                </Td>
                <Td><StatusPill status={l.status} label={statusLabel[l.status]} /></Td>
                <Td>
                  {l.status === "draft"
                    ? <Link to="/admin/listings/$id" params={{ id: l.id }} search={{ step: "review" }} className={cn(textLink, "text-sm underline")}>Finish</Link>
                    : <Switch checked={l.status === "live"} onCheckedChange={() => toggle(l)} aria-label={`Show ${l.title} on the site`} />}
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </TableCard>
    </>
  );
}

/** "Aurora [-] 3 [+]": saves on +/-, Enter or leaving the box. */
function AvailabilityCell({ listingId, room }: { listingId: string; room: ListingRoom }) {
  const [text, setText] = useState(String(room.available));
  useEffect(() => setText(String(room.available)), [room.available]);
  const commit = (n: number) => {
    const v = Math.max(0, Math.floor(Number.isFinite(n) ? n : room.available));
    setText(String(v));
    if (v !== room.available) { updateAvailability(listingId, room.id, v); toast.success(`${room.name}: ${v} free`); }
  };
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-24 truncate text-xs text-foreground" title={room.name}>{room.name}</span>
      <Button size="icon" variant="outline" className="size-7 rounded-md shadow-xs" onClick={() => commit(room.available - 1)} disabled={room.available === 0} aria-label={`One fewer ${room.name} free`}><Minus /></Button>
      <Input
        type="number" min={0} step={1} inputMode="numeric" value={text} aria-label={`${room.name} rooms free`} className="h-7 w-14 rounded-md px-2 text-center text-sm tabular-nums"
        onChange={(e) => setText(e.target.value)} onBlur={() => commit(Number(text))}
        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setText(String(room.available)); }}
      />
      <Button size="icon" variant="outline" className="size-7 rounded-md shadow-xs" onClick={() => commit(room.available + 1)} aria-label={`One more ${room.name} free`}><Plus /></Button>
    </span>
  );
}
