// Task windows for listings: add a listing (step 1, the basics), update rooms free, hide or move
// back to draft, and "not ready to go live". Each is a ResponsiveModal: a wide window on desktop
// with its content side by side, a bottom drawer on phones. The list page renders one
// <ListingTasks> and every button opens a task in it.
import { PlaceSearch } from "@/components/place-search";
import { AdminDeleteConfirmation } from "@/components/admin-delete-confirmation";
import {
  AlertCircle,
  BedDouble,
  Check,
  EyeOff,
  FilePlus2,
  Undo2,
  UserRound,
} from "@/components/admin-icons";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { cardCls, noteCls, SearchInput, StatusPill, textLink } from "@/components/admin-ui";
import { primaryButton, ResponsiveModal, secondaryButton } from "@/components/admin-overlay";
import {
  Counter,
  FieldLabel,
  ReasonField,
  RoundIcon,
  TextField,
} from "@/components/admin-listings-kit";
import { OptionPills } from "@/components/admin-users-kit";
import {
  availabilityChanges,
  availableFromLabel,
  confirmUpToDate,
  createListing,
  genderLabel,
  homeTypes,
  listingById,
  listingSteps,
  setListingStatus,
  statusLabel,
  updateAvailability,
  useListingDb,
  type ListingBasics,
  type ListingGender,
  type ListingStatus,
} from "@/lib/admin-listings";
import { useLandlordDb, verificationTone, type Landlord } from "@/lib/admin-landlords";
import { useCan } from "@/lib/admin-team";
import { useUniversityDb } from "@/lib/admin-universities";
import { cn } from "@/lib/utils";

export type ListingTask =
  | { kind: "add" }
  | { kind: "availability"; listingId: string }
  | { kind: "delete"; listingId: string; title: string }
  | { kind: "hidden" | "draft"; listingId: string }
  | { kind: "not-ready"; listingId: string; problems: string[] };

/** Renders whichever task is open. Keeps the last one while the window animates closed. */
export function ListingTasks({
  task,
  onClose,
  onDeleted,
}: {
  task: ListingTask | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [last, setLast] = useState<ListingTask | null>(task);
  if (task && task !== last) setLast(task);
  const t = task ?? last;
  const open = task !== null;
  const onOpenChange = (o: boolean) => {
    if (!o) onClose();
  };
  if (!t) return null;
  const key = JSON.stringify(t);
  if (t.kind === "add")
    return <AddListingModal key={key} open={open} onOpenChange={onOpenChange} />;
  if (t.kind === "availability")
    return (
      <AvailabilityModal
        key={key}
        listingId={t.listingId}
        open={open}
        onOpenChange={onOpenChange}
      />
    );
  if (t.kind === "not-ready")
    return (
      <NotReadyModal
        key={key}
        listingId={t.listingId}
        problems={t.problems}
        open={open}
        onOpenChange={onOpenChange}
      />
    );
  if (t.kind === "delete")
    return (
      <AdminDeleteConfirmation
        targetType="listing"
        targetId={t.listingId}
        targetLabel={t.title}
        open={open}
        onOpenChange={onOpenChange}
        onDeleted={onDeleted ?? onClose}
      />
    );
  return (
    <StatusReasonModal
      key={key}
      listingId={t.listingId}
      to={t.kind}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}

/** Go live, or say what's missing. Returns the task to open when it can't. */
export function tryGoLive(
  listingId: string,
  title: string,
  campuses: Parameters<typeof setListingStatus>[2],
): ListingTask | null {
  const problems = setListingStatus(listingId, "live", campuses);
  if (problems.length) return { kind: "not-ready", listingId, problems };
  toast.success(`${title} is live`);
  return null;
}

/* ── Add a listing ── */

function AddListingModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const navigate = useNavigate();
  const landlords = useLandlordDb().landlords.filter((l) => l.active);
  const campusList = useUniversityDb().campuses;
  const noCampuses = campusList.length === 0;
  const [at, setAt] = useState<{ lat: number; lng: number } | null>(null);
  const can = useCan();
  const [b, setB] = useState<ListingBasics>({
    title: "",
    area: "",
    city: "Lusaka",
    gender: "mixed",
    homeType: "Boarding house",
    landlordId: null,
  });
  const [error, setError] = useState("");
  const set = <K extends keyof ListingBasics>(k: K, v: ListingBasics[K]) => {
    setB((p) => ({ ...p, [k]: v }));
    setError("");
  };
  const formId = "add-listing-form";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!b.title.trim()) return setError("Add a listing name.");
    if (!at || !b.area.trim() || !b.city.trim())
      return setError("Choose the property's location from the address search.");
    const id = createListing(b, at, campusList);
    toast.success("Saved as a draft");
    onOpenChange(false);
    void navigate({ to: "/admin/listings/$id", params: { id }, search: { step: "location" } });
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<RoundIcon icon={FilePlus2} size="lg" />}
      title="Add a listing"
      description="Start with the basics. You can finish the rest later."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} className={primaryButton}>
            Save and continue
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3 text-[13px]">
            <span className="font-medium text-foreground">Basics</span>
            <span className="tabular-nums text-muted-foreground">1 of {listingSteps.length}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
            <div
              className="h-full w-[14.285%] rounded-full bg-primary transition-[width] duration-300"
              aria-hidden
            />
          </div>
        </div>
        {noCampuses && (
          <p role="note" className={cn(noteCls, "text-pretty")}>
            There are no universities or campuses yet. You can save this draft now, but it can't go
            live until it is linked to a nearby campus.{" "}
            {can("universities") ? (
              <Link to="/admin/universities" search={{ add: true }} className={textLink}>
                Add a university first
              </Link>
            ) : (
              "Ask someone who manages universities to add one first."
            )}
          </p>
        )}
        <div className="space-y-4">
          <TextField
            id="n-title"
            label="Listing name"
            value={b.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Kabulonga shared house"
            autoComplete="off"
            note="Use the real name of the property or a clear, memorable label."
          />
          <div className="space-y-2">
            <PlaceSearch
              label="Find the address"
              onPick={(pl) => {
                setB((p) => ({ ...p, area: pl.area || p.area, city: pl.city || p.city }));
                setAt({ lat: pl.lat, lng: pl.lng });
                setError("");
              }}
            />
            <p className="text-xs text-muted-foreground">
              Choose the address to fill in the area and city. You can adjust the map pin next.
            </p>
          </div>
          <OptionPills<ListingGender>
            label="Who can live here"
            value={b.gender}
            onChange={(v) => set("gender", v)}
            options={(Object.keys(genderLabel) as ListingGender[]).map((g) => ({
              value: g,
              label: genderLabel[g],
            }))}
          />
          <OptionPills
            label="Home type"
            value={b.homeType}
            onChange={(v) => set("homeType", v)}
            options={homeTypes.map((t) => ({ value: t, label: t }))}
          />
        </div>
        <div>
          <LandlordPicker
            landlords={landlords}
            value={b.landlordId}
            onChange={(id) => set("landlordId", id)}
            noneLabel="Choose later"
            label="Landlord"
            hint={
              can("landlords") ? (
                <Link to="/admin/landlords" search={{ add: true }} className={textLink}>
                  Add a landlord
                </Link>
              ) : undefined
            }
          />
        </div>
        {error && (
          <p role="alert" className="text-[13px] text-destructive">
            {error}
          </p>
        )}
      </form>
    </ResponsiveModal>
  );
}

/** Pick one landlord from cards, with a search box when there are many. Real radio inputs underneath. */
export function LandlordPicker({
  landlords,
  value,
  onChange,
  noneLabel,
  hint,
  label = "Landlord",
}: {
  landlords: Landlord[];
  value: string | null;
  onChange: (id: string | null) => void;
  noneLabel: string;
  hint?: ReactNode;
  label?: string;
}) {
  const name = useId();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase().replace(/\s/g, "");
  const shown = [...landlords]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter(
      (l) =>
        !needle ||
        l.id === value ||
        [l.name, l.phone].some((f) => f.toLowerCase().replace(/\s/g, "").includes(needle)),
    );
  const options: { id: string | null; title: string; sub?: string; l?: Landlord }[] = [
    { id: null, title: noneLabel },
    ...shown.map((l) => ({ id: l.id, title: l.name, sub: l.phone, l })),
  ];
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <FieldLabel hint={hint}>{label}</FieldLabel>
      {landlords.length > 6 && (
        <SearchInput
          value={q}
          onChange={setQ}
          placeholder="Find by name or phone"
          label="Find a landlord"
          className="mb-2 sm:w-full"
        />
      )}
      <div className="grid max-h-80 gap-2 overflow-y-auto p-0.5">
        {options.map((o) => {
          const on = o.id === value;
          return (
            <label
              key={o.id ?? "none"}
              className={cn(
                "relative flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition-[scale,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                on ? "border-primary bg-subtle" : "hover:border-foreground/25",
              )}
            >
              <input
                type="radio"
                name={name}
                checked={on}
                onChange={() => onChange(o.id)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full border bg-background",
                  on && "border-primary",
                )}
              >
                {on && <span className="size-2 rounded-full bg-primary" />}
              </span>
              {!o.l && <UserRound className="size-4 text-muted-foreground" aria-hidden />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{o.title}</span>
                {o.sub && (
                  <span className="block truncate text-xs tabular-nums text-muted-foreground">
                    {o.sub}
                  </span>
                )}
              </span>
              {o.l && !o.l.active && <StatusPill status="ended" label="Deactivated" />}
              {o.l && o.l.active && o.l.verification === "verified" && (
                <StatusPill status={verificationTone.verified} label="Verified" />
              )}
            </label>
          );
        })}
        {landlords.length === 0 ? (
          <p className="px-1 py-2 text-sm text-muted-foreground">
            There are no landlords yet. You can pick one later, once you have added them.
          </p>
        ) : (
          shown.length === 0 && (
            <p className="px-1 py-2 text-sm text-muted-foreground">Nobody matches “{q}”.</p>
          )
        )}
      </div>
    </fieldset>
  );
}

/* ── Rooms free ── */

function AvailabilityModal({
  listingId,
  open,
  onOpenChange,
}: {
  listingId: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const l = listingById(useListingDb(), listingId);
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries((l?.rooms ?? []).map((r) => [r.id, r.available])),
  );
  if (!l) return null;
  const changes = availabilityChanges(l, counts);
  const total = l.rooms.reduce((t, r) => t + (counts[r.id] ?? r.available), 0);
  const save = () => {
    if (changes.length === 0) {
      confirmUpToDate(l.id);
      toast.success(`${l.title} marked as checked today`);
    } else {
      changes.forEach((c) => updateAvailability(l.id, c.roomId, c.available));
      toast.success(
        changes.length === 1 ? "Rooms free updated" : `${changes.length} room types updated`,
      );
    }
    onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size={l.rooms.length > 2 ? "lg" : "md"}
      icon={<RoundIcon icon={BedDouble} size="lg" />}
      title={`Rooms free at ${l.title}`}
      description="Each change saves to the log. If nothing has changed, mark it as checked so it drops off the not-updated list."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="button" onClick={save} className={primaryButton}>
            {changes.length === 0 ? (
              <>
                <Check className="size-4" aria-hidden /> Nothing changed, still correct
              </>
            ) : (
              `Save ${changes.length} change${changes.length === 1 ? "" : "s"}`
            )}
          </button>
        </>
      }
    >
      {l.rooms.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          This listing has no rooms yet. Add them in the editor.
        </p>
      ) : (
        <>
          <ul
            className={cn(
              "grid gap-3",
              l.rooms.length > 2 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2",
            )}
          >
            {l.rooms.map((r) => {
              const n = counts[r.id] ?? r.available;
              return (
                <li
                  key={r.id}
                  className={cn(
                    cardCls,
                    "flex flex-col gap-3 p-4 transition-[border-color] duration-150",
                    n !== r.available && "border-primary",
                  )}
                >
                  <div className="min-w-0">
                    <p className="font-medium">{r.name || "Unnamed room"}</p>
                    <p className="text-[13px] tabular-nums text-muted-foreground">
                      K{r.price.toLocaleString()} a month · {availableFromLabel(r.availableFrom)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground">
                      {n !== r.available ? (
                        <>
                          Was <span className="tabular-nums">{r.available}</span>
                        </>
                      ) : (
                        "Free now"
                      )}
                    </span>
                    <Counter
                      value={n}
                      onChange={(v) => setCounts((p) => ({ ...p, [r.id]: v }))}
                      label={`${r.name} free`}
                      size="lg"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[13px] text-muted-foreground">
            <span className="font-medium tabular-nums text-foreground">{total}</span> free in total.
          </p>
        </>
      )}
    </ResponsiveModal>
  );
}

/* ── Hide, or back to draft ── */

const hideReasons = [
  "Fully booked",
  "Landlord asked us to",
  "Prices need checking",
  "Photos need replacing",
];

function StatusReasonModal({
  listingId,
  to,
  open,
  onOpenChange,
}: {
  listingId: string;
  to: Extract<ListingStatus, "hidden" | "draft">;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const l = listingById(useListingDb(), listingId);
  const campuses = useUniversityDb().campuses;
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const formId = "listing-status-form";
  if (!l) return null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError("Add a reason. It goes in the log so the team knows why.");
    setListingStatus(l.id, to, campuses, reason.trim());
    toast.success(to === "hidden" ? `${l.title} is hidden` : `${l.title} is back to draft`);
    onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      icon={
        <RoundIcon
          icon={to === "hidden" ? EyeOff : Undo2}
          size="lg"
          tone="bg-subtle text-muted-foreground"
        />
      }
      title={to === "hidden" ? `Hide ${l.title}?` : `Move ${l.title} back to draft?`}
      description="Students won't see it until it goes live again."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} className={primaryButton}>
            {to === "hidden" ? "Hide listing" : "Move to draft"}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="space-y-4">
        <div className={noteCls}>
          <p className="font-medium text-foreground">What happens</p>
          <ul className="mt-1 space-y-1 text-pretty">
            <li>It comes off the site straight away.</li>
            <li>Rooms, photos and history stay as they are.</li>
            <li>
              {to === "hidden"
                ? "Put it live again any time from the list."
                : "It needs to pass the go-live checks again."}
            </li>
          </ul>
          <p className="mt-2">Now: {statusLabel[l.status]}</p>
        </div>
        <ReasonField
          id="ls-reason"
          value={reason}
          onChange={(v) => {
            setReason(v);
            setError("");
          }}
          suggestions={
            to === "hidden" ? hideReasons : ["Needs a lot of changes", "Added by mistake"]
          }
          placeholder={
            to === "hidden"
              ? "e.g. Fully booked until January"
              : "e.g. Landlord is changing the rooms"
          }
          error={error}
        />
      </form>
    </ResponsiveModal>
  );
}

/* ── Not ready to go live ── */

function NotReadyModal({
  listingId,
  problems,
  open,
  onOpenChange,
}: {
  listingId: string;
  problems: string[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const l = listingById(useListingDb(), listingId);
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      icon={<RoundIcon icon={AlertCircle} size="lg" tone="bg-destructive/10 text-destructive" />}
      title={`${l?.title ?? "This listing"} can't go live yet`}
      description="Students only see complete listings. Here's what's missing."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Not now
          </button>
          <Link
            to="/admin/listings/$id"
            params={{ id: listingId }}
            search={{ step: "review" }}
            onClick={() => onOpenChange(false)}
            className={primaryButton}
          >
            Finish the listing
          </Link>
        </>
      }
    >
      <ul className={cn(cardCls, "divide-y")}>
        {problems.map((p) => (
          <li key={p} className="flex items-start gap-2 px-4 py-3 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />{" "}
            <span className="min-w-0">{p}</span>
          </li>
        ))}
      </ul>
    </ResponsiveModal>
  );
}
