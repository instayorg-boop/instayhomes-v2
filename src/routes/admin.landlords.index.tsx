import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, SearchX } from "lucide-react";
import {
  ActionButton, adminHead, CellStack, FilterBar, focusRing, PageHeader, PillTabs, SearchInput, StatusPill, TableCard, TableEmpty,
  Td, Th, THead, Tr,
} from "@/components/admin-ui";
import { cn } from "@/lib/utils";
import { resetLandlordDb, useLandlordDb, verificationLabel, verificationTone, type Verification } from "@/lib/admin-landlords";
import { listingsOfLandlord, useListingDb } from "@/lib/admin-listings";
import { fmtDate } from "@/lib/admin-users";
import { useCan } from "@/lib/admin-team";

export const Route = createFileRoute("/admin/landlords/")({
  head: () => adminHead("Landlords", "Everyone who lets homes on Instayhomes, and what we've checked."),
  component: Landlords,
});

type TabId = "all" | Verification | "deactivated";

const tabs: { id: TabId; label: string }[] = [
  { id: "all", label: "Everyone" },
  { id: "pending", label: "Checks in progress" },
  { id: "unverified", label: "Not verified" },
  { id: "verified", label: "Verified" },
  { id: "deactivated", label: "Deactivated" },
];

function Landlords() {
  const db = useLandlordDb();
  const listingDb = useListingDb();
  const can = useCan();
  const [tab, setTab] = useState<TabId>("all");
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase().replace(/\s/g, "");
  const match = (id: TabId, l: (typeof db.landlords)[number]) =>
    id === "all" ? true : id === "deactivated" ? !l.active : l.active && l.verification === id;
  const rows = db.landlords
    .filter((l) => match(tab, l) && (!needle || [l.name, l.email, l.phone, l.whatsapp].some((f) => f.toLowerCase().replace(/\s/g, "").includes(needle))))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Landlords"
        sub={`${db.landlords.filter((l) => l.active).length} active landlords`}
        action={can("landlords") && <ActionButton asChild><Link to="/admin/landlords/$id" params={{ id: "new" }}><Plus /> Add landlord</Link></ActionButton>}
      />

      <PillTabs
        label="Verification"
        items={tabs.map((t) => ({ id: t.id, label: t.label, count: db.landlords.filter((l) => match(t.id, l)).length }))}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      <TableCard
        label="Landlords"
        minWidth={720}
        toolbar={
          <FilterBar className="mb-0">
            <SearchInput value={q} onChange={setQ} placeholder="Name, phone or email" label="Search landlords" />
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{rows.length} shown</span>
          </FilterBar>
        }
        footer={
          <>
            Sample data. Changes you make are kept in this browser only.{" "}
            <button type="button" onClick={resetLandlordDb} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>Reset sample data</button>
          </>
        }
      >
        <THead>
          <Th>Landlord</Th><Th>Phone</Th><Th>Verification</Th><Th align="right">Listings</Th><Th>Updated</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={5} icon={SearchX} title="Nobody matches that">
              {needle ? "Try another name, phone number or email." : "Nobody is in this group right now."}
            </TableEmpty>
          )}
          {rows.map((l) => {
            const ls = listingsOfLandlord(listingDb, l.id);
            return (
              <Tr key={l.id} className={cn(!l.active && "opacity-60")}>
                <Td>
                  <CellStack
                    primary={<Link to="/admin/landlords/$id" params={{ id: l.id }} className={cn("rounded-sm hover:underline underline-offset-4", focusRing)}>{l.name}</Link>}
                    secondary={l.email || "No email"}
                    className="max-w-64"
                  />
                </Td>
                <Td className="whitespace-nowrap tabular-nums">
                  {l.phone}
                  {!l.whatsapp && <span className="block text-xs text-muted-foreground">Calls only</span>}
                </Td>
                <Td>
                  {l.active ? <StatusPill status={verificationTone[l.verification]} label={verificationLabel[l.verification]} /> : <StatusPill status="ended" label="Deactivated" />}
                </Td>
                <Td align="right">
                  {ls.length} <span className="text-xs text-muted-foreground">({ls.filter((x) => x.status === "live").length} live)</span>
                </Td>
                <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDate(l.updatedAt)}</Td>
              </Tr>
            );
          })}
        </tbody>
      </TableCard>
    </>
  );
}
