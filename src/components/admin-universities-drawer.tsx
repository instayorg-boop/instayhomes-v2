// One university, opened from the Universities list in a drawer (side panel on desktop, tall bottom
// drawer on phones): its campuses with their map locations and the listings near each, and the
// team's changes. Adding or changing a campus opens a task window on top.
import {
  AlertCircle,
  ExternalLink,
  GraduationCap,
  MapPin,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { StatusPill } from "@/components/admin-ui";
import { DetailDrawer } from "@/components/admin-overlay";
import {
  ChangeFeed,
  Fact,
  NextBox,
  RoundIcon,
  Section,
  stop,
} from "@/components/admin-listings-kit";
import type { UniversityTask } from "@/components/admin-universities-tasks";
import { MenuItem } from "@/components/admin-users-drawer";
import { iconPill, pillInk, pillSoft, ring } from "@/components/admin-users-kit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { listingsUsingCampus, useListingDb } from "@/lib/admin-listings";
import { useCan } from "@/lib/admin-team";
import {
  campusesOf,
  googleMapsUrl,
  setCampusActive,
  setUniversityCampusesActive,
  universityStatusLabel,
  useUniversityDb,
  type AdminUniversity,
  type Campus,
} from "@/lib/admin-universities";
import { fmtShortDate } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

/** The university's logo on a white tile, or a plain cap icon when there's none (or it fails to load). */
export function UniLogo({
  u,
  className = "size-10",
}: {
  u: Pick<AdminUniversity, "logo" | "short">;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!u.logo || broken === u.logo) {
    return (
      <span
        aria-hidden
        className={cn(
          "flex shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground",
          className,
        )}
      >
        <GraduationCap className="size-1/2" />
      </span>
    );
  }
  return (
    <img
      src={u.logo}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setBroken(u.logo)}
      className={cn("shrink-0 rounded-2xl border bg-white object-contain p-1", className)}
    />
  );
}

/** Active / Inactive badge (for a campus, or any plain flag). */
export const ActiveBadge = ({ active }: { active: boolean }) => (
  <StatusPill status={active ? "success" : "neutral"} label={active ? "Active" : "Inactive"} />
);

/** Derived university status: "Active (2 of 3 campuses)" or "Inactive". */
export const UniversityStatus = ({ campuses }: { campuses: readonly { active: boolean }[] }) => {
  const label = universityStatusLabel(campuses);
  return <StatusPill status={label === "Inactive" ? "neutral" : "success"} label={label} />;
};

/** One-click Activate / Deactivate for a campus. Renders nothing without the universities permission. */
export function CampusActiveToggle({
  c,
  universityShort,
  className,
}: {
  c: Pick<Campus, "id" | "name" | "active">;
  universityShort: string;
  className?: string;
}) {
  const edit = useCan()("universities");
  const [busy, setBusy] = useState(false);
  if (!edit) return null;
  const toggle = async () => {
    setBusy(true);
    try {
      await setCampusActive(c.id, !c.active);
      toast.success(`${c.active ? "Deactivated" : "Activated"} ${universityShort} – ${c.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={(e) => {
        stop(e);
        void toggle();
      }}
      onKeyDown={stop}
      disabled={busy}
      aria-label={`${c.active ? "Deactivate" : "Activate"} ${c.name}`}
      title={c.active ? "Hide from the public site" : "Show on the public site"}
      className={cn(c.active ? pillSoft : pillInk, "disabled:opacity-60", className)}
    >
      {c.active ? "Deactivate" : "Activate"}
    </button>
  );
}

/** Activate all / Deactivate all campuses of a university. Hidden without permission or campuses. */
export function UniversityActiveAllToggle({
  universityId,
  short,
  campuses,
  className,
}: {
  universityId: string;
  short: string;
  campuses: readonly { active: boolean }[];
  className?: string;
}) {
  const edit = useCan()("universities");
  const [busy, setBusy] = useState(false);
  if (!edit || campuses.length === 0) return null;
  const allOn = campuses.every((c) => c.active);
  const toggle = async () => {
    setBusy(true);
    try {
      await setUniversityCampusesActive(universityId, !allOn);
      toast.success(`${allOn ? "Deactivated" : "Activated"} all campuses of ${short}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={(e) => {
        stop(e);
        void toggle();
      }}
      onKeyDown={stop}
      disabled={busy}
      className={cn(allOn ? pillSoft : pillInk, "disabled:opacity-60", className)}
    >
      {allOn ? "Deactivate all campuses" : "Activate all campuses"}
    </button>
  );
}

export function UniversityDrawer({
  universityId,
  open,
  onOpenChange,
  onTask,
}: {
  universityId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: UniversityTask) => void;
}) {
  const db = useUniversityDb();
  const u = universityId ? db.universities.find((x) => x.id === universityId) : undefined;
  if (!u) {
    return (
      <DetailDrawer
        open={open && Boolean(universityId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this university"
        icon={<RoundIcon icon={GraduationCap} tone="bg-muted text-foreground/70" />}
      >
        <p className="text-sm text-muted-foreground">
          It may have been removed, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  return (
    <UniversityDetails
      key={u.id}
      u={u}
      campuses={campusesOf(db, u.id)}
      open={open}
      onOpenChange={onOpenChange}
      onTask={onTask}
    />
  );
}

/** The "⋯" menu for a university in the list. */
export function UniversityMenu({
  u,
  onOpen,
  onTask,
}: {
  u: AdminUniversity;
  onOpen: () => void;
  onTask: (t: UniversityTask) => void;
}) {
  const edit = useCan()("universities");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onClick={stop}
        onKeyDown={stop}
        aria-label={`More for ${u.name}`}
        className={iconPill}
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-56 rounded-2xl border-0 p-1.5 shadow-soft"
        onClick={stop}
      >
        <MenuItem icon={GraduationCap} onSelect={onOpen}>
          Open details
        </MenuItem>
        {edit && (
          <MenuItem
            icon={Plus}
            onSelect={() => onTask({ kind: "campus", universityId: u.id, campusId: null })}
          >
            Add a campus
          </MenuItem>
        )}
        {edit && (
          <MenuItem icon={Pencil} onSelect={() => onTask({ kind: "edit", id: u.id })}>
            Edit details
          </MenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UniversityDetails({
  u,
  campuses,
  open,
  onOpenChange,
  onTask,
}: {
  u: AdminUniversity;
  campuses: Campus[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: UniversityTask) => void;
}) {
  const listingDb = useListingDb();
  const log = useAuditLog();
  const edit = useCan()("universities");
  const addCampus = () => onTask({ kind: "campus", universityId: u.id, campusId: null });
  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      icon={<UniLogo u={u} className="size-12" />}
      title={u.name}
      description={`${u.short} · ${campuses.length} campus${campuses.length === 1 ? "" : "es"}`}
    >
      <div className="space-y-7">
        {edit && (
          <div className="flex flex-wrap gap-2">
            <UniversityActiveAllToggle
              universityId={u.id}
              short={u.short}
              campuses={campuses}
              className="flex-1 md:flex-none"
            />
            <button
              type="button"
              onClick={addCampus}
              className={cn(pillInk, "flex-1 md:flex-none")}
            >
              <Plus className="size-4" aria-hidden /> Add a campus
            </button>
            <button
              type="button"
              onClick={() => onTask({ kind: "edit", id: u.id })}
              className={cn(pillSoft, "flex-1 md:flex-none")}
            >
              <Pencil className="size-4" aria-hidden /> Edit details
            </button>
          </div>
        )}

        {campuses.length === 0 && (
          <NextBox tone="warn" icon={AlertCircle} title="No campuses yet">
            Listings link to campuses, and distances are worked out from each campus's map location,
            so add at least one.
          </NextBox>
        )}

        {campuses.length > 0 && (
          <Section title="Campuses">
            <ul className="space-y-3">
              {campuses.map((c) => {
                const used = listingsUsingCampus(listingDb, c.id);
                return (
                  <li key={c.id} className="rounded-3xl border p-4">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div
                          className={cn(
                            "flex flex-wrap items-center gap-2",
                            !c.active && "opacity-60",
                          )}
                        >
                          <p className="font-semibold">{c.name}</p>
                          <ActiveBadge active={c.active} />
                        </div>
                        <p className="text-[13px] text-muted-foreground">{c.city}</p>
                        <a
                          href={googleMapsUrl(c)}
                          target="_blank"
                          rel="noreferrer"
                          className={cn(
                            "mt-1 inline-flex min-h-11 items-center gap-1 rounded-sm font-mono text-xs tabular-nums text-muted-foreground underline-offset-4 hover:text-foreground hover:underline md:min-h-6",
                            ring,
                          )}
                        >
                          <MapPin className="size-3.5" aria-hidden /> {c.lat}, {c.lng}{" "}
                          <ExternalLink className="size-3" aria-hidden />
                          <span className="sr-only">(opens Google Maps)</span>
                        </a>
                      </div>
                      <CampusActiveToggle
                        c={c}
                        universityShort={u.short}
                        className="min-h-9 px-3 text-[13px]"
                      />
                      {edit && (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            aria-label={`More for ${c.name}`}
                            className={cn(iconPill, "bg-muted hover:bg-foreground/10")}
                          >
                            <MoreHorizontal className="size-5" aria-hidden />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="min-w-52 rounded-2xl border-0 p-1.5 shadow-soft"
                          >
                            <MenuItem
                              icon={Pencil}
                              onSelect={() =>
                                onTask({ kind: "campus", universityId: u.id, campusId: c.id })
                              }
                            >
                              Edit campus
                            </MenuItem>
                            <DropdownMenuSeparator />
                            <MenuItem
                              icon={Trash2}
                              danger
                              onSelect={() => onTask({ kind: "delete-campus", campusId: c.id })}
                            >
                              Delete campus
                            </MenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                    <div className="mt-3 border-t pt-3">
                      {used.length === 0 ? (
                        <p className="text-[13px] text-muted-foreground">No listings linked yet.</p>
                      ) : (
                        <>
                          <p className="mb-1.5 text-[13px] text-muted-foreground">
                            {used.length} listing{used.length === 1 ? "" : "s"} nearby
                          </p>
                          <ul className="flex flex-wrap gap-1.5">
                            {used.map((l) => (
                              <li key={l.id}>
                                <Link
                                  to="/admin/listings"
                                  search={{ listing: l.id }}
                                  className={cn(
                                    "inline-flex min-h-11 items-center rounded-full bg-muted px-3 text-[13px] font-medium hover:bg-foreground/10 md:min-h-8",
                                    ring,
                                  )}
                                >
                                  {l.title}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}

        <Section title="Details">
          <dl className="space-y-2.5 text-sm">
            <Fact label="Full name">{u.name}</Fact>
            <Fact label="Short name">{u.short}</Fact>
            <Fact label="Public site">
              <UniversityStatus campuses={campuses} />
            </Fact>
            <Fact label="Added">{fmtShortDate(u.createdAt)}</Fact>
            <Fact label="Updated">{fmtShortDate(u.updatedAt)}</Fact>
          </dl>
        </Section>

        <Section title="Changes by the team">
          <ChangeFeed
            entries={entriesFor(log, "universities", u.id)}
            empty="Nobody on the team has changed this university yet."
          />
        </Section>
      </div>
    </DetailDrawer>
  );
}
