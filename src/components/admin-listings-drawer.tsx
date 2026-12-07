// One listing, opened from the Listings list in a drawer (side panel on desktop, tall bottom drawer on
// phones): photos, what needs doing, rooms and what's free, campuses, the landlord and the team's
// changes. Editing the whole listing happens on the editor page; this is for looking and quick jobs.
import {
  AlertCircle,
  BedDouble,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  ImageOff,
  MoreHorizontal,
  Pencil,
  Phone,
  Rocket,
  Undo2,
} from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { StatusPill } from "@/components/admin-ui";
import { DetailDrawer } from "@/components/admin-overlay";
import {
  ChangeFeed,
  Chips,
  Fact,
  NextBox,
  RoundIcon,
  Section,
  stop,
} from "@/components/admin-listings-kit";
import { tryGoLive, type ListingTask } from "@/components/admin-listings-tasks";
import { MenuItem } from "@/components/admin-users-drawer";
import { iconPill, pillInk, pillSoft, ring, WhatsAppLink } from "@/components/admin-users-kit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VerifiedBadge } from "@/components/verified-badge";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import {
  landlordById,
  useLandlordDb,
  verificationLabel,
  verificationTone,
  type Landlord,
} from "@/lib/admin-landlords";
import {
  availableFromLabel,
  checkInText,
  confirmUpToDate,
  coverPhoto,
  daysSinceUpdate,
  genderLabel,
  goLiveProblems,
  isStale,
  listingById,
  priceRange,
  statusLabel,
  totalAvailable,
  useListingDb,
  type Listing,
} from "@/lib/admin-listings";
import { useCan, useCurrentAdmin } from "@/lib/admin-team";
import { campusLabel, useUniversityDb, type Campus } from "@/lib/admin-universities";
import { fmtShortDate, telUrl } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export function ListingDrawer({
  listingId,
  open,
  onOpenChange,
  onTask,
}: {
  listingId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: ListingTask) => void;
}) {
  const db = useListingDb();
  const l = listingId ? listingById(db, listingId) : null;
  if (!l) {
    return (
      <DetailDrawer
        open={open && Boolean(listingId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this listing"
        icon={<RoundIcon icon={Building2} tone="bg-muted text-foreground/70" />}
      >
        <p className="text-sm text-muted-foreground">
          It may have been removed, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  return (
    <ListingDetails key={l.id} l={l} open={open} onOpenChange={onOpenChange} onTask={onTask} />
  );
}

/** The "⋯" menu for a listing: in rows, cards and the drawer. */
export function ListingMenu({
  l,
  landlord,
  campuses,
  onOpen,
  onTask,
  className,
}: {
  l: Listing;
  landlord: Landlord | null;
  campuses: Campus[];
  onOpen?: () => void;
  onTask: (t: ListingTask) => void;
  className?: string;
}) {
  const navigate = useNavigate();
  const stale = isStale(l);
  const goLive = () => {
    const t = tryGoLive(l.id, l.title, campuses);
    if (t) onTask(t);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onClick={stop}
        onKeyDown={stop}
        aria-label={`More for ${l.title}`}
        className={cn(iconPill, className)}
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-60 rounded-2xl border-0 p-1.5 shadow-soft"
        onClick={stop}
      >
        {onOpen && (
          <MenuItem icon={Eye} onSelect={onOpen}>
            Open details
          </MenuItem>
        )}
        <MenuItem
          icon={BedDouble}
          onSelect={() => onTask({ kind: "availability", listingId: l.id })}
        >
          Update rooms free
        </MenuItem>
        {stale && (
          <MenuItem
            icon={CheckCircle2}
            onSelect={() => {
              confirmUpToDate(l.id);
              toast.success(`${l.title} marked as checked today`);
            }}
          >
            Still correct
          </MenuItem>
        )}
        <MenuItem
          icon={Pencil}
          onSelect={() =>
            void navigate({
              to: "/admin/listings/$id",
              params: { id: l.id },
              search: { edit: true },
            })
          }
        >
          Edit listing
        </MenuItem>
        <MenuItem
          icon={Eye}
          onSelect={() =>
            void navigate({
              to: "/admin/listings/$id",
              params: { id: l.id },
              search: { preview: true },
            })
          }
        >
          Preview as a student
        </MenuItem>
        {landlord?.phone && (
          <MenuItem
            icon={Phone}
            onSelect={() => {
              window.location.href = telUrl(landlord.phone);
            }}
          >
            Call {landlord.name.split(" ")[0]}
          </MenuItem>
        )}
        <DropdownMenuSeparator />
        {l.status === "draft" && (
          <MenuItem
            icon={Rocket}
            onSelect={() =>
              void navigate({
                to: "/admin/listings/$id",
                params: { id: l.id },
                search: { step: "review" },
              })
            }
          >
            Finish and go live
          </MenuItem>
        )}
        {l.status === "hidden" && (
          <MenuItem icon={Rocket} onSelect={goLive}>
            Put live again
          </MenuItem>
        )}
        {l.status === "hidden" && (
          <MenuItem icon={Undo2} onSelect={() => onTask({ kind: "draft", listingId: l.id })}>
            Back to draft
          </MenuItem>
        )}
        {l.status === "live" && (
          <MenuItem
            icon={EyeOff}
            danger
            onSelect={() => onTask({ kind: "hidden", listingId: l.id })}
          >
            Hide listing
          </MenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ListingDetails({
  l,
  open,
  onOpenChange,
  onTask,
}: {
  l: Listing;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: ListingTask) => void;
}) {
  const uniDb = useUniversityDb();
  const landlord = landlordById(useLandlordDb(), l.landlordId);
  const log = useAuditLog();
  const can = useCan();
  const me = useCurrentAdmin();
  const cover = coverPhoto(l);
  const others = l.photos.filter((p) => p.id !== cover?.id).slice(0, 4);
  const stale = isStale(l);
  const range = priceRange(l);
  const campuses = [...l.campuses].sort((a, b) => a.distanceKm - b.distanceKm);
  const missing = l.status === "live" ? [] : goLiveProblems(l, uniDb.campuses);
  const goLive = () => {
    const t = tryGoLive(l.id, l.title, uniDb.campuses);
    if (t) onTask(t);
  };
  const sub = [`${l.area}, ${l.city}`, l.homeType, genderLabel[l.gender]].join(" · ");
  const wa = landlord?.whatsapp ? landlord.whatsapp : null;

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={l.title || "Untitled listing"}
      description={sub}
    >
      <div className="space-y-7">
        {/* Photos */}
        {cover ? (
          <div className="space-y-2">
            <img
              src={cover.src}
              alt={cover.alt}
              className="aspect-[16/9] w-full rounded-3xl object-cover"
            />
            {others.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {others.map((p) => (
                  <img
                    key={p.id}
                    src={p.src}
                    alt={p.alt}
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex aspect-[16/7] items-center justify-center gap-2 rounded-3xl bg-muted text-sm text-muted-foreground">
            <ImageOff className="size-4" aria-hidden /> No photos yet
          </div>
        )}

        {/* Status and quick buttons */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={l.status} label={statusLabel[l.status]} />
            {stale && (
              <StatusPill status="expiring" label={`${daysSinceUpdate(l)} days since update`} />
            )}
            {range && (
              <span className="text-sm tabular-nums text-muted-foreground">
                From K{range.min.toLocaleString()} a month
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/admin/listings/$id"
              params={{ id: l.id }}
              search={{ edit: true }}
              className={cn(pillInk, "min-w-0 flex-1 md:flex-none")}
            >
              <Pencil className="size-4" aria-hidden /> Edit listing
            </Link>
            {wa && landlord && (
              <WhatsAppLink
                phone={wa}
                text={checkInText(landlord.name, l.title, me.name)}
                className="min-w-0 flex-1 md:flex-none"
              >
                <span className="truncate">{landlord.name.split(" ")[0]}</span>
              </WhatsAppLink>
            )}
            <ListingMenu
              l={l}
              landlord={landlord}
              campuses={uniDb.campuses}
              onTask={onTask}
              className="bg-muted hover:bg-foreground/10"
            />
          </div>
        </div>

        <ListingNext l={l} missing={missing} stale={stale} onTask={onTask} onGoLive={goLive} />

        {/* Rooms */}
        <Section
          title="Rooms"
          action={
            l.rooms.length > 0 && (
              <button
                type="button"
                onClick={() => onTask({ kind: "availability", listingId: l.id })}
                className={pillSoft}
              >
                <BedDouble className="size-4" aria-hidden /> Update rooms free
              </button>
            )
          }
        >
          {l.rooms.length === 0 ? (
            <p className="text-sm text-muted-foreground">No rooms yet.</p>
          ) : (
            <>
              <ul className="divide-y rounded-2xl border">
                {l.rooms.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {r.name || "Unnamed room"}
                      </span>
                      <span className="block text-[13px] tabular-nums text-muted-foreground">
                        K{r.price.toLocaleString()} a month · {availableFromLabel(r.availableFrom)}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 text-sm tabular-nums",
                        r.available === 0 ? "text-muted-foreground" : "font-semibold",
                      )}
                    >
                      {r.available === 0 ? "Full" : `${r.available} free`}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[13px] text-muted-foreground">
                <span className="tabular-nums">{totalAvailable(l)}</span> free in total · last
                updated {fmtShortDate(l.updatedAt)}
              </p>
            </>
          )}
        </Section>

        <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
          <Section title="Nearby campuses">
            {campuses.length === 0 ? (
              <p className="text-sm text-muted-foreground">None linked yet.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {campuses.map((c) => (
                  <li key={c.campusId} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0">{campusLabel(uniDb, c.campusId)}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {c.distanceKm} km
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Landlord">
            {!landlord ? (
              <p className="text-sm text-muted-foreground">No landlord picked yet.</p>
            ) : (
              <dl className="space-y-2.5 text-sm">
                <Fact label="Name">
                  {can("landlords") ? (
                    <Link
                      to="/admin/landlords"
                      search={{ landlord: landlord.id }}
                      className={cn(
                        "rounded-sm font-semibold underline-offset-4 hover:underline",
                        ring,
                      )}
                    >
                      {landlord.name}
                    </Link>
                  ) : (
                    landlord.name
                  )}
                  {landlord.verification === "verified" && landlord.active && (
                    <VerifiedBadge className="ml-1 text-sm" />
                  )}
                </Fact>
                <Fact label="Phone">
                  <a
                    href={telUrl(landlord.phone)}
                    className={cn(
                      "rounded-sm tabular-nums underline-offset-4 hover:underline",
                      ring,
                    )}
                  >
                    {landlord.phone}
                  </a>
                </Fact>
                <Fact label="Checks">
                  {landlord.active ? (
                    <StatusPill
                      status={verificationTone[landlord.verification]}
                      label={verificationLabel[landlord.verification]}
                    />
                  ) : (
                    <StatusPill status="ended" label="Deactivated" />
                  )}
                </Fact>
              </dl>
            )}
          </Section>
        </div>

        <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
          <Section title="Amenities">
            <Chips items={l.amenities} />
          </Section>
          <Section title="House rules">
            <Chips items={l.rules} />
          </Section>
        </div>

        {l.description && (
          <Section title="Description">
            <p className="whitespace-pre-wrap text-pretty text-sm">{l.description}</p>
          </Section>
        )}

        <Section title="Changes by the team">
          <ChangeFeed entries={entriesFor(log, "listings", l.id)} empty="No changes yet." />
        </Section>

        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(l.id).then(
              () => toast.success("Listing ID copied"),
              () => toast.error("Couldn't copy"),
            );
          }}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-full px-1 text-[13px] text-muted-foreground hover:text-foreground md:min-h-8",
            ring,
          )}
        >
          <Copy className="size-3.5" aria-hidden /> <span className="font-mono">{l.id}</span>
        </button>
      </div>
    </DetailDrawer>
  );
}

function ListingNext({
  l,
  missing,
  stale,
  onTask,
  onGoLive,
}: {
  l: Listing;
  missing: string[];
  stale: boolean;
  onTask: (t: ListingTask) => void;
  onGoLive: () => void;
}) {
  if (l.status === "draft" || (l.status === "hidden" && missing.length > 0)) {
    return (
      <NextBox
        tone={missing.length ? "warn" : "good"}
        icon={missing.length ? AlertCircle : CheckCircle2}
        title={
          missing.length
            ? `Not ready to go live: ${missing.length} thing${missing.length === 1 ? "" : "s"} to do`
            : "Ready to go live"
        }
        actions={
          <Link
            to="/admin/listings/$id"
            params={{ id: l.id }}
            search={{ step: "review" }}
            className={cn(pillInk, "bg-foreground")}
          >
            {missing.length ? "Finish the listing" : "Check and go live"}
          </Link>
        }
      >
        {missing.length > 0 && (
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}
      </NextBox>
    );
  }
  if (l.status === "hidden") {
    return (
      <NextBox
        tone="plain"
        icon={EyeOff}
        title="Hidden from students"
        actions={
          <button type="button" onClick={onGoLive} className={pillInk}>
            <Rocket className="size-4" aria-hidden /> Put live again
          </button>
        }
      >
        Everything is kept. Put it live when it's ready again.
      </NextBox>
    );
  }
  if (stale) {
    return (
      <NextBox
        tone="warn"
        icon={Clock}
        title={`Not updated for ${daysSinceUpdate(l)} days`}
        actions={
          <>
            <button
              type="button"
              onClick={() => onTask({ kind: "availability", listingId: l.id })}
              className={pillInk}
            >
              Update rooms free
            </button>
            <button
              type="button"
              onClick={() => {
                confirmUpToDate(l.id);
                toast.success("Marked as checked today");
              }}
              className={cn(pillSoft, "bg-background hover:bg-background/70")}
            >
              Still correct
            </button>
          </>
        }
      >
        Check prices and free rooms with the landlord, so students don't call about rooms that are
        gone.
      </NextBox>
    );
  }
  return null;
}
