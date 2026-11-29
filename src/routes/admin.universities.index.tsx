import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, SearchX } from "lucide-react";
import {
  ActionButton, adminHead, FilterBar, focusRing, PageHeader, SearchInput, StatusPill, TableCard, TableEmpty, Td, Th, THead, Tr,
} from "@/components/admin-ui";
import { cn } from "@/lib/utils";
import {
  campusesOf, resetUniversityDb, useUniversityDb, type AdminUniversity,
} from "@/lib/admin-universities";
import { useListingDb } from "@/lib/admin-listings";
import { fmtDate } from "@/lib/admin-users";
import { useCan } from "@/lib/admin-team";

export const Route = createFileRoute("/admin/universities/")({
  head: () => adminHead("Universities", "Universities and their campuses, used to link listings and work out distances."),
  component: Universities,
});

/** The university's logo on a white tile, or its short name when there's no logo (or it fails to load). */
function Logo({ u, className = "size-9" }: { u: Pick<AdminUniversity, "logo" | "short">; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!u.logo || broken) {
    return <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-lg bg-muted text-[10px] font-semibold text-muted-foreground ring-1 ring-inset ring-foreground/10", className)}>{u.short}</span>;
  }
  return <img src={u.logo} alt="" onError={() => setBroken(true)} className={cn("shrink-0 rounded-lg border bg-white object-contain p-0.5", className)} />;
}

function Universities() {
  const db = useUniversityDb();
  const listings = useListingDb().listings;
  const can = useCan();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const rows = db.universities
    .map((u) => {
      const campuses = campusesOf(db, u.id);
      const ids = new Set(campuses.map((c) => c.id));
      return { u, campuses, listings: listings.filter((l) => l.campuses.some((c) => ids.has(c.campusId))).length };
    })
    .filter(({ u, campuses }) => !needle || [u.name, u.short, ...campuses.map((c) => `${c.name} ${c.city}`)].some((f) => f.toLowerCase().includes(needle)))
    .sort((a, b) => a.u.name.localeCompare(b.u.name));

  return (
    <>
      <PageHeader
        title="Universities"
        sub={`${db.universities.length} universities, ${db.campuses.length} campuses`}
        action={can("universities") && <ActionButton asChild><Link to="/admin/universities/$id" params={{ id: "new" }}><Plus /> Add university</Link></ActionButton>}
      />

      <TableCard
        label="Universities"
        minWidth={680}
        toolbar={
          <FilterBar className="mb-0">
            <SearchInput value={q} onChange={setQ} placeholder="Name, short name, campus or city" label="Search universities" />
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{rows.length} shown</span>
          </FilterBar>
        }
        footer={
          <>
            Sample data. Changes you make are kept in this browser only.{" "}
            <button type="button" onClick={resetUniversityDb} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>Reset sample data</button>
          </>
        }
      >
        <THead>
          <Th>University</Th><Th>Campuses</Th><Th align="right">Listings nearby</Th><Th>Updated</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={4} icon={SearchX} title="No universities match that">
              Try another name, campus or city.
            </TableEmpty>
          )}
          {rows.map(({ u, campuses, listings: n }) => (
            <Tr key={u.id} className="[&>td]:align-top">
              <Td>
                <div className="flex min-w-0 items-center gap-3">
                  <Logo u={u} />
                  <div className="min-w-0">
                    <Link to="/admin/universities/$id" params={{ id: u.id }} className={cn("block truncate rounded-sm font-medium text-foreground hover:underline underline-offset-4", focusRing)}>{u.name}</Link>
                    <span className="block truncate text-xs text-muted-foreground">{u.short}</span>
                  </div>
                </div>
              </Td>
              <Td>
                {campuses.length === 0 ? <StatusPill status="danger" label="No campuses yet" /> : (
                  <ul className="space-y-0.5">
                    {campuses.map((c) => <li key={c.id}>{c.name} <span className="text-xs text-muted-foreground">· {c.city}</span></li>)}
                  </ul>
                )}
              </Td>
              <Td align="right">{n}</Td>
              <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDate(u.updatedAt)}</Td>
            </Tr>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}
