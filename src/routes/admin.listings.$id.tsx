import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  GripVertical,
  ImagePlus,
  Link2,
  MapPin,
  Plus,
  Rocket,
  Star,
  Trash2,
  X,
} from "@/components/admin-icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { adminHead, SegmentedControl, StatusPill } from "@/components/admin-ui";
import { press, primaryButton, secondaryButton, softField } from "@/components/admin-overlay";
import {
  Chips as ChipList,
  Counter,
  DateChoice,
  easeOut,
  FieldLabel,
  FileButton,
  NumberText,
  Section,
  TextField,
} from "@/components/admin-listings-kit";
import {
  LandlordPicker,
  ListingTasks,
  tryGoLive,
  type ListingTask,
} from "@/components/admin-listings-tasks";
import { iconPill, OptionPills, pillInk, pillSoft, ring } from "@/components/admin-users-kit";
import { PlaceSearch } from "@/components/place-search";
import { ListingLocationMap } from "@/components/listing-location-map";
import type { LocalPlaceOption, Place } from "@/lib/mapbox";
import { VerifiedBadge } from "@/components/verified-badge";
import { cn } from "@/lib/utils";
import {
  availableFromLabel,
  changedParts,
  computedDistance,
  confirmUpToDate,
  coverPhoto,
  daysSinceUpdate,
  duplicateRoom,
  genderLabel,
  goLiveProblems,
  addPhotoFiles,
  homeTypes,
  isListingStep,
  isStale,
  listingById,
  listingSteps,
  autoLinkCampuses,
  NEARBY_KM,
  moveItem,
  newId,
  nextStatuses,
  priceRange,
  saveListing,
  saveUploadedListingPhoto,
  setListingFeatured,
  statusLabel,
  suggestedAmenities,
  suggestedRules,
  totalAvailable,
  useListingDb,
  type Listing,
  type ListingGender,
  type ListingPhoto,
  type ListingRoom,
  type ListingStatus,
  type ListingStep,
} from "@/lib/admin-listings";
import { videoLink } from "@/lib/video";
import {
  campusLabel,
  googleMapsUrl,
  isValidLatLng,
  useUniversityDb,
  type UniversityDb,
} from "@/lib/admin-universities";
import { landlordById, useLandlordDb, type LandlordDb } from "@/lib/admin-landlords";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { fmtDate, fmtDateTime, fmtShortDateTime } from "@/lib/admin-users";
import { useCan } from "@/lib/admin-team";

// The listing editor. Looking at a listing happens in the drawer on the Listings page
// (/admin/listings?listing=<id>); this page is only for editing, so a plain /admin/listings/<id>
// (old links, the activity log) opens the drawer instead. ?edit=1 opens the first edit step,
// ?step=… moves through the listing setup, ?preview=1 shows what students see.
type Search = {
  step?: ListingStep | undefined;
  preview?: boolean | undefined;
  edit?: boolean | undefined;
};
const flag = (v: unknown) =>
  v === true || v === "true" || v === "1" || v === 1 ? true : undefined;

export const Route = createFileRoute("/admin/listings/$id")({
  head: () =>
    adminHead("Edit listing", "Edit a home, its photos, rooms, availability and nearby campuses."),
  validateSearch: (s: Record<string, unknown>): Search => ({
    step: isListingStep(s["step"]) ? s["step"] : undefined,
    preview: flag(s["preview"]),
    edit: flag(s["edit"]),
  }),
  beforeLoad: ({ params, search }) => {
    if (!search.step && !search.preview && !search.edit)
      throw redirect({ to: "/admin/listings", search: { listing: params.id }, replace: true });
    if (search.edit && !search.step && !search.preview)
      throw redirect({
        to: "/admin/listings/$id",
        params: { id: params.id },
        search: { step: "basics" },
        replace: true,
      });
  },
  component: ListingPage,
});

const card = "rounded-2xl border bg-card p-5 md:p-6";

function ListingPage() {
  const { id } = Route.useParams();
  const stored = listingById(useListingDb(), id);
  if (!stored) {
    return (
      <div className={cn(card, "flex flex-col items-start gap-3")}>
        <Building2 className="size-6 text-muted-foreground" aria-hidden />
        <h1 className="text-[22px] font-medium tracking-[-0.04em]">
          We couldn't find this listing
        </h1>
        <p className="text-sm text-muted-foreground">
          It may have been removed, or the link is wrong.
        </p>
        <Link to="/admin/listings" className={pillSoft}>
          Back to listings
        </Link>
      </div>
    );
  }
  return <Editor key={id} stored={stored} />;
}

function Editor({ stored }: { stored: Listing }) {
  const { step, preview } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const uniDb = useUniversityDb();
  const landlordDb = useLandlordDb();
  const auditLog = useAuditLog();
  const can = useCan();
  const [d, setD] = useState<Listing>(stored);
  // What `d` started from: unsaved changes are the difference between the two.
  const [base, setBase] = useState<Listing>(stored);
  const [task, setTask] = useState<ListingTask | null>(null);
  const dirtyParts = changedParts(base, d);
  const dirty = dirtyParts.length > 0;
  // Pick up changes saved elsewhere (e.g. the quick availability edit) when nothing is unsaved here.
  useEffect(() => {
    if (!dirty) {
      setD(stored);
      setBase(stored);
    }
  }, [stored]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof Listing>(k: K, v: Listing[K]) => setD((p) => ({ ...p, [k]: v }));
  // A picked address fills area, city and the map point, then links the campuses nearby.
  const onPlace = (pl: Place) => {
    setD((p) =>
      autoLinkCampuses(
        { ...p, area: pl.area || p.area, city: pl.city || p.city, lat: pl.lat, lng: pl.lng },
        uniDb.campuses,
      ),
    );
    toast.success("Location set. Nearby campuses linked.");
  };
  const campusPlaces = useMemo(
    () =>
      uniDb.campuses.filter(isValidLatLng).map((campus) => {
        const university = uniDb.universities.find((item) => item.id === campus.universityId);
        const label = [university?.name, campus.name, campus.city, "Zambia"]
          .filter((part): part is string => Boolean(part?.trim()))
          .join(", ");
        return {
          place: {
            label,
            area: campus.name,
            city: campus.city,
            lat: campus.lat,
            lng: campus.lng,
          },
          searchText: university?.short ?? "",
        };
      }),
    [uniDb.campuses, uniDb.universities],
  );
  const onAutoLink = (radiusKm: number) => {
    const before = d.campuses.length;
    const next = autoLinkCampuses(d, uniDb.campuses, radiusKm);
    setD(next);
    const n = next.campuses.length - before;
    toast(
      n > 0
        ? `Linked ${n} campus${n === 1 ? "" : "es"} within ${radiusKm} km`
        : `No new campuses within ${radiusKm} km`,
    );
  };
  const save = (quiet = false) => {
    const changed = saveListing(d, uniDb.campuses);
    setBase(d);
    if (changed && !quiet) toast.success("Saved");
    return changed;
  };
  const discard = () => {
    setD(stored);
    setBase(stored);
    toast("Changes discarded");
  };
  const changeStatus = (to: ListingStatus) => {
    if (dirty) save(true);
    if (to === "live") {
      const t = tryGoLive(d.id, d.title, uniDb.campuses);
      if (t) setTask(t);
      return !t;
    }
    setTask({ kind: to, listingId: d.id });
    return false;
  };

  const missing = goLiveProblems(d, uniDb.campuses);
  const stale = isStale(stored);
  const history = entriesFor(auditLog, "listings", stored.id);
  const stepIndex = step ? listingSteps.findIndex((s) => s.id === step) : -1;
  const goStep = (s: ListingStep | undefined) =>
    navigate({ search: (p) => ({ ...p, step: s, edit: s ? undefined : true }) });
  const landlord = landlordById(landlordDb, d.landlordId);

  const sections: Record<
    Exclude<ListingStep, "review">,
    { title: string; description?: string; body: ReactNode }
  > = {
    basics: {
      title: "Basics",
      description: "Where the home is, who it's for, and who lets it.",
      body: (
        <Basics
          d={d}
          set={set}
          landlordDb={landlordDb}
          onPlace={onPlace}
          campusPlaces={campusPlaces}
        />
      ),
    },
    location: {
      title: "Map location",
      description: "Distances to campuses are worked out from this.",
      body: <Location d={d} set={set} onPlace={onPlace} campusPlaces={campusPlaces} />,
    },
    photos: {
      title: "Photos",
      description: "The first photo is the cover unless you pick another.",
      body: (
        <div className="space-y-6">
          <PhotosEditor
            listingId={d.id}
            photos={d.photos}
            onChange={(v) => set("photos", v)}
            onUploaded={async (photo) => {
              const saved = await saveUploadedListingPhoto(d.id, photo, uniDb.campuses);
              if (!saved)
                throw new Error("The uploaded photo could not be saved. Try Save changes.");
              setBase((current) =>
                current.photos.some((existing) => existing.id === photo.id)
                  ? current
                  : { ...current, photos: [...current.photos, photo] },
              );
            }}
            coverId={coverPhoto(d)?.id ?? null}
            onCover={(pid) => set("coverPhotoId", pid)}
          />
          <VideoField value={d.videoUrl ?? ""} onChange={(v) => set("videoUrl", v)} />
        </div>
      ),
    },
    rooms: {
      title: "Rooms",
      description: "Add each room type's price, security deposit, description and availability.",
      body: <Rooms listingId={d.id} rooms={d.rooms} onChange={(v) => set("rooms", v)} />,
    },
    details: { title: "Amenities and house rules", body: <Details d={d} set={set} /> },
    campuses: {
      title: "Nearby campuses",
      description: "Students search by campus, so link every one that's close.",
      body: <Campuses d={d} set={set} uniDb={uniDb} onAutoLink={onAutoLink} />,
    },
  };

  const statusButtons = nextStatuses(stored.status).map((s) => (
    <button
      key={s}
      type="button"
      onClick={() => changeStatus(s)}
      className={cn(s === "live" ? primaryButton : secondaryButton, "h-11 px-5 text-sm")}
    >
      {s === "live" ? (
        <>
          <Rocket className="size-4" aria-hidden />{" "}
          {stored.status === "hidden" ? "Put live again" : "Go live"}
        </>
      ) : s === "hidden" ? (
        "Hide"
      ) : (
        "Back to draft"
      )}
    </button>
  ));

  const header = (
    <>
      <Link
        to="/admin/listings"
        search={{ listing: stored.id }}
        className={cn(
          "-ml-2 mb-3 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-medium text-muted-foreground hover:text-foreground md:min-h-9",
          press,
        )}
      >
        <ChevronLeft className="size-4" aria-hidden /> Listings
      </Link>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="min-w-0 break-words text-[28px] font-medium leading-tight tracking-[-0.045em] md:text-[34px]">
              {d.title || "Untitled listing"}
            </h1>
            <StatusPill status={stored.status} label={statusLabel[stored.status]} />
          </div>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {d.area}, {d.city} · created {fmtDate(stored.createdAt)} · last updated{" "}
            {fmtDateTime(stored.updatedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={!!preview}
            onClick={() =>
              navigate({
                search: (p) => ({
                  ...p,
                  preview: preview ? undefined : true,
                  edit: p.step ? p.edit : true,
                }),
              })
            }
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold",
              press,
              preview
                ? "bg-foreground text-background hover:bg-foreground/85"
                : "bg-muted hover:bg-foreground/10",
            )}
          >
            <Eye className="size-4" aria-hidden /> {preview ? "Back to editing" : "Preview"}
          </button>
          {!step && (
            <button
              type="button"
              aria-pressed={!!stored.featured}
              onClick={() => {
                const next = !stored.featured;
                setListingFeatured(stored.id, next);
                toast.success(
                  next
                    ? stored.status === "live"
                      ? "Featured. It now shows first in search."
                      : "Featured. It shows first in search once it's live."
                    : "No longer featured.",
                );
              }}
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold",
                press,
                stored.featured
                  ? "bg-foreground text-background hover:bg-foreground/85"
                  : "bg-muted hover:bg-foreground/10",
              )}
            >
              <Star className="size-4" weight={stored.featured ? "fill" : "regular"} aria-hidden />
              {stored.featured ? "Featured" : "Feature in search"}
            </button>
          )}
          {!step && statusButtons}
        </div>
      </div>
      {stale && (
        <div className="mb-6 flex flex-col gap-3 rounded-3xl bg-amber-50 p-5 sm:flex-row sm:items-center dark:bg-amber-500/10">
          <Clock className="size-5 shrink-0 text-foreground/70" aria-hidden />
          <p className="min-w-0 flex-1 text-pretty text-sm">
            <span className="font-semibold">Not updated for {daysSinceUpdate(stored)} days.</span>{" "}
            Check prices and free rooms with the landlord.
          </p>
          <button
            type="button"
            onClick={() => {
              confirmUpToDate(stored.id);
              toast.success("Marked as checked today");
            }}
            className={cn(pillSoft, "bg-background hover:bg-background/70")}
          >
            <Check className="size-4" aria-hidden /> Still correct
          </button>
        </div>
      )}
    </>
  );

  const tasks = <ListingTasks task={task} onClose={() => setTask(null)} />;

  if (preview) {
    return (
      <>
        {header}
        {dirty && <p className="mb-4 text-sm text-muted-foreground">Showing unsaved changes.</p>}
        <Preview l={d} uniDb={uniDb} landlordDb={landlordDb} />
        <SaveBar parts={dirtyParts} onSave={() => save()} onDiscard={discard} />
        {tasks}
      </>
    );
  }

  if (step) {
    const isLast = step === "review";
    const next = listingSteps[stepIndex + 1]?.id;
    const prev = listingSteps[stepIndex - 1]?.id;
    return (
      <>
        {header}
        <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
          <aside className="min-w-0 lg:sticky lg:top-4">
            <Stepper
              current={stepIndex}
              onSelect={(id) => {
                save(true);
                goStep(id);
              }}
            />
          </aside>
          <main className="min-w-0">
            {isLast ? (
              <div className="space-y-5">
                <section className={card}>
                  <div className="mb-2 text-[13px] font-medium text-muted-foreground">
                    Step {stepIndex + 1} of {listingSteps.length}
                  </div>
                  <h2 className="text-[20px] font-medium tracking-[-0.04em]">Ready to go live?</h2>
                  <div className="mt-3">
                    {missing.length ? (
                      <Missing items={missing} />
                    ) : (
                      <ReadyLine>
                        Everything's in place. Check the preview below, then put it live.
                      </ReadyLine>
                    )}
                  </div>
                </section>
                <Preview l={d} uniDb={uniDb} landlordDb={landlordDb} />
              </div>
            ) : (
              <EditorCard
                eyebrow={`Step ${stepIndex + 1} of ${listingSteps.length}`}
                title={sections[step].title}
                description={sections[step].description}
              >
                {sections[step].body}
              </EditorCard>
            )}
          </main>
        </div>
        <div className="sticky bottom-0 z-20 -mx-4 mt-5 border-t bg-background/95 px-4 py-3 backdrop-blur md:mx-0 md:px-0">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => {
                save(true);
                goStep(prev);
              }}
              disabled={!prev}
              className={cn(secondaryButton, "h-11 px-5 text-sm")}
            >
              <ArrowLeft className="size-4" aria-hidden /> Back
            </button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  save(true);
                  goStep(undefined);
                }}
                className={cn(secondaryButton, "h-11 bg-transparent px-5 text-sm")}
              >
                Save and edit everything
              </button>
              {isLast ? (
                <button
                  type="button"
                  onClick={() => {
                    save(true);
                    toast.success("Kept as a draft");
                    void navigate({ to: "/admin/listings" });
                  }}
                  className={cn(secondaryButton, "h-11 px-5 text-sm")}
                >
                  Keep as draft
                </button>
              ) : null}
              {isLast && stored.status !== "live" ? (
                <button
                  type="button"
                  disabled={missing.length > 0}
                  onClick={() => {
                    if (changeStatus("live")) goStep(undefined);
                  }}
                  className={cn(primaryButton, "h-11 px-5 text-sm")}
                >
                  <Rocket className="size-4" aria-hidden /> Go live
                </button>
              ) : !isLast ? (
                <button
                  type="button"
                  onClick={() => {
                    save(true);
                    goStep(next);
                  }}
                  className={cn(primaryButton, "h-11 px-5 text-sm")}
                >
                  Save and continue <ArrowRight className="size-4" aria-hidden />
                </button>
              ) : null}
            </div>
          </div>
        </div>
        {tasks}
      </>
    );
  }

  return (
    <>
      {header}
      <div className="grid gap-5 xl:grid-cols-[180px_minmax(0,1fr)_280px] lg:grid-cols-[180px_minmax(0,1fr)] lg:items-start">
        <aside className="hidden lg:block lg:sticky lg:top-4">
          <EditSectionNav />
        </aside>
        <div className="min-w-0 space-y-5">
          {(Object.keys(sections) as (keyof typeof sections)[]).map((k) => (
            <EditorCard
              key={k}
              id={`section-${k}`}
              title={sections[k].title}
              description={sections[k].description}
            >
              {sections[k].body}
            </EditorCard>
          ))}
        </div>
        <aside className="hidden space-y-5 xl:sticky xl:top-4 xl:block xl:col-start-3 xl:row-start-1">
          {stored.status !== "live" && (
            <section className={card}>
              <h2 className="mb-3 text-[17px] font-medium tracking-[-0.03em]">
                Before it can go live
              </h2>
              {missing.length ? (
                <Missing items={missing} />
              ) : (
                <ReadyLine>Ready to go live.</ReadyLine>
              )}
            </section>
          )}
          <section className={card}>
            <p className="text-sm text-muted-foreground">Rooms free</p>
            <p className="mt-1 text-[34px] font-medium leading-none tracking-[-0.04em] tabular-nums">
              {totalAvailable(d)}
            </p>
            <p className="mt-2 text-[13px] text-muted-foreground">
              across {d.rooms.length} room type{d.rooms.length === 1 ? "" : "s"}
            </p>
          </section>
          <section className={card}>
            <Section title="Changes by the team">
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No changes yet.</p>
              ) : (
                <ol className="space-y-4">
                  {history.slice(0, 8).map((e) => (
                    <li key={e.id} className="border-l-2 border-border pl-4">
                      <p className="text-pretty text-sm">{e.summary}</p>
                      {e.reason && (
                        <p className="mt-0.5 text-[13px] text-muted-foreground">
                          Reason: {e.reason}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {e.by} · {fmtShortDateTime(e.at)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </Section>
          </section>
          {can("landlords") && landlord && (
            <Link
              to="/admin/landlords"
              search={{ landlord: landlord.id }}
              className={cn(pillSoft, "w-full")}
            >
              Open {landlord.name.split(" ")[0]}'s details{" "}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </aside>
      </div>
      <SaveBar parts={dirtyParts} onSave={() => save()} onDiscard={discard} />
      {tasks}
    </>
  );
}

function EditorCard({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string | undefined;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={cn(card, "scroll-mt-6")}
    >
      {eyebrow && <p className="mb-2 text-[13px] font-medium text-muted-foreground">{eyebrow}</p>}
      <h2
        id={id ? `${id}-title` : undefined}
        className="text-[20px] font-medium leading-tight tracking-[-0.04em]"
      >
        {title}
      </h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Slides up from the bottom when something is unsaved. */
function SaveBar({
  parts,
  onSave,
  onDiscard,
}: {
  parts: string[];
  onSave: () => void;
  onDiscard: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {parts.length > 0 && (
        <motion.div
          role="region"
          aria-label="Unsaved changes"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.26, ease: easeOut } }}
          exit={
            reduce
              ? { opacity: 0, transition: { duration: 0.12 } }
              : { opacity: 0, y: 16, transition: { duration: 0.16, ease: easeOut } }
          }
          className="sticky bottom-4 z-30 mx-auto mt-6 flex max-w-2xl flex-col gap-3 rounded-3xl bg-foreground p-3 pl-5 text-background shadow-soft sm:flex-row sm:items-center"
        >
          <p className="min-w-0 flex-1 text-sm">
            <span className="font-semibold">Unsaved changes</span>
            <span className="text-background/70">: {parts.join(", ")}</span>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onDiscard}
              className={cn(
                "inline-flex h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold text-background hover:bg-background/10 sm:flex-none",
                press,
              )}
            >
              Discard
            </button>
            <button
              type="button"
              onClick={onSave}
              className={cn(
                "inline-flex h-11 flex-1 items-center justify-center rounded-full bg-background px-5 text-sm font-semibold text-foreground hover:bg-background/90 sm:flex-none",
                press,
              )}
            >
              Save changes
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** A calm, vertical task rail on desktop and compact progress strip on phones. */
function Stepper({ current, onSelect }: { current: number; onSelect: (id: ListingStep) => void }) {
  const currentRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);
  return (
    <nav aria-label="Listing setup steps" className="min-w-0">
      <div className="mb-3 lg:hidden">
        <div className="mb-2 flex items-center justify-between text-[13px]">
          <span className="font-medium">{listingSteps[current]?.label}</span>
          <span className="tabular-nums text-muted-foreground">
            {current + 1} of {listingSteps.length}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${((current + 1) / listingSteps.length) * 100}%` }}
            aria-hidden
          />
        </div>
      </div>
      <ol className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {listingSteps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={s.id}>
              <button
                ref={i === current ? currentRef : undefined}
                type="button"
                onClick={() => onSelect(s.id)}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "inline-flex h-10 min-w-max items-center gap-2 rounded-lg px-2 text-[13px] font-medium lg:h-11 lg:w-full",
                  press,
                  state === "current"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-subtle hover:text-foreground",
                  state === "todo" && "text-muted-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-7 items-center justify-center rounded-md text-[11px] font-semibold tabular-nums",
                    state === "current"
                      ? "bg-primary text-primary-foreground"
                      : state === "done"
                        ? "bg-foreground text-background"
                        : "bg-subtle",
                  )}
                >
                  {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                {s.label}
                {state !== "current" && (
                  <span className="sr-only">{state === "done" ? "(done)" : "(to do)"}</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function EditSectionNav() {
  return (
    <nav aria-label="Listing sections" className="rounded-2xl border bg-card p-2">
      {listingSteps
        .filter((item) => item.id !== "review")
        .map((item) => (
          <a
            key={item.id}
            href={`#section-${item.id}`}
            className={cn(
              "flex min-h-10 items-center rounded-lg px-3 text-[13px] font-medium text-muted-foreground",
              press,
              "hover:bg-subtle hover:text-foreground",
            )}
          >
            {item.label}
          </a>
        ))}
    </nav>
  );
}

function ReadyLine({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm">
      <CheckCircle2
        className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
        aria-hidden
      />
      {children}
    </p>
  );
}

function Missing({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
          <span className="min-w-0">{x}</span>
        </li>
      ))}
    </ul>
  );
}

type SetFn = <K extends keyof Listing>(k: K, v: Listing[K]) => void;

function Basics({
  d,
  set,
  landlordDb,
  onPlace,
  campusPlaces,
}: {
  d: Listing;
  set: SetFn;
  landlordDb: LandlordDb;
  onPlace: (p: Place) => void;
  campusPlaces: LocalPlaceOption[];
}) {
  const options = landlordDb.landlords.filter((l) => l.active || l.id === d.landlordId);
  const current = landlordById(landlordDb, d.landlordId);
  const note =
    current && !current.active
      ? "This landlord is deactivated."
      : current && current.verification !== "verified"
        ? "This landlord isn't verified yet, so the listing won't show the Verified landlord badge."
        : null;
  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-x-10">
      <div className="space-y-5">
        <TextField
          id="b-title"
          label="Listing name"
          value={d.title}
          onChange={(e) => set("title", e.target.value)}
          autoComplete="off"
        />
        <PlaceSearch
          onPick={onPlace}
          label="Find the address"
          value={[d.area, d.city].filter(Boolean).join(", ")}
          localPlaces={campusPlaces}
        />
        <OptionPills<ListingGender>
          label="Who can live here"
          value={d.gender}
          onChange={(v) => set("gender", v)}
          options={(Object.keys(genderLabel) as ListingGender[]).map((g) => ({
            value: g,
            label: genderLabel[g],
          }))}
        />
        <OptionPills
          label="Home type"
          value={d.homeType}
          onChange={(v) => set("homeType", v)}
          options={homeTypes.map((t) => ({ value: t, label: t }))}
        />
      </div>
      <div className="space-y-2">
        <LandlordPicker
          landlords={options}
          value={d.landlordId}
          onChange={(id) => set("landlordId", id)}
          noneLabel="No landlord picked"
        />
        {note && <p className="text-[13px] text-muted-foreground">{note}</p>}
      </div>
      <div className="md:col-span-2">
        <FieldLabel htmlFor="b-desc">Description</FieldLabel>
        <textarea
          id="b-desc"
          rows={4}
          value={d.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="What's it like to live here?"
          className={cn(softField, "resize-y")}
        />
      </div>
    </div>
  );
}

function VideoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const wrong = value.trim() !== "" && !videoLink(value);
  return (
    <div>
      <TextField
        id="b-video"
        label="Video tour"
        hint="Optional"
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste a YouTube link"
        autoComplete="off"
        note="Shown on the listing page. An unlisted YouTube video works."
      />
      {wrong && (
        <p role="alert" className="mt-1.5 text-[13px] text-destructive">
          That isn't a YouTube link, so it won't be saved.
        </p>
      )}
    </div>
  );
}

function Location({
  d,
  set,
  onPlace,
  campusPlaces,
}: {
  d: Listing;
  set: SetFn;
  onPlace: (p: Place) => void;
  campusPlaces: LocalPlaceOption[];
}) {
  const point = { lat: d.lat ?? NaN, lng: d.lng ?? NaN };
  const ok = isValidLatLng(point);
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:gap-x-10">
      <div className="space-y-5">
        <PlaceSearch
          onPick={onPlace}
          value={[d.area, d.city].filter(Boolean).join(", ")}
          localPlaces={campusPlaces}
        />
        <div>
          <FieldLabel htmlFor="loc-lat">Latitude</FieldLabel>
          <NumberText
            id="loc-lat"
            value={d.lat}
            onChange={(v) => set("lat", v)}
            placeholder="-15.4195"
          />
        </div>
        <div>
          <FieldLabel htmlFor="loc-lng">Longitude</FieldLabel>
          <NumberText
            id="loc-lng"
            value={d.lng}
            onChange={(v) => set("lng", v)}
            placeholder="28.3420"
          />
        </div>
        <p className="text-pretty text-[13px] text-muted-foreground">
          Search above, or paste the numbers yourself: in Google Maps, right-click the house and
          click the numbers at the top to copy them.
        </p>
      </div>
      {ok ? (
        <div className="space-y-2">
          <ListingLocationMap
            lat={point.lat}
            lng={point.lng}
            onChange={(next) => {
              set("lat", next.lat);
              set("lng", next.lng);
            }}
          />
          <p className="text-[13px] text-muted-foreground">
            Click the map or drag the marker to adjust the location.
          </p>
          <a
            href={googleMapsUrl(point)}
            target="_blank"
            rel="noreferrer"
            className={cn(
              "inline-flex min-h-11 items-center gap-1 rounded-full text-sm font-semibold underline-offset-4 hover:underline md:min-h-8",
              ring,
            )}
          >
            Open in Google Maps <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      ) : (
        <div className="flex min-h-40 items-center justify-center gap-3 rounded-2xl bg-muted/60 px-4 py-6 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden />
          {d.lat !== null || d.lng !== null
            ? "Enter a valid latitude and longitude to see the map."
            : "No map location yet."}
        </div>
      )}
    </div>
  );
}

const smallIcon = cn(iconPill, "size-11 md:size-8 text-muted-foreground hover:text-foreground");

/** Photos as tiles with drag-and-drop reordering, earlier/later buttons, descriptions, and an optional cover choice. */
function PhotosEditor({
  listingId,
  photos,
  onChange,
  onUploaded,
  coverId,
  onCover,
  compact,
}: {
  listingId: string;
  photos: ListingPhoto[];
  onChange: (v: ListingPhoto[]) => void;
  onUploaded?: (photo: ListingPhoto) => void | Promise<void>;
  coverId?: string | null;
  onCover?: (id: string) => void;
  compact?: boolean;
}) {
  const reduce = useReducedMotion();
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [url, setUrl] = useState("");
  const [warn, setWarn] = useState("");
  const [uploading, setUploading] = useState(false);
  const photosRef = useRef(photos);
  photosRef.current = photos;
  const add = (src: string, alt = "") => onChange([...photos, { id: newId("ph"), src, alt }]);
  const addFiles = async (files: FileList) => {
    setWarn("");
    setUploading(true);
    try {
      const { errors } = await addPhotoFiles([...files], listingId, async (photo) => {
        if (photosRef.current.some((existing) => existing.id === photo.id)) return;
        const next = [...photosRef.current, photo];
        photosRef.current = next;
        onChange(next);
        await onUploaded?.(photo);
      });
      setWarn(errors.join(" "));
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className="space-y-3">
      {photos.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl bg-muted/60 px-4 py-5 text-sm text-muted-foreground">
          <ImagePlus className="size-4 shrink-0" aria-hidden /> No photos yet.
        </div>
      ) : (
        <ul
          className={cn(
            "grid gap-3",
            compact ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" : "grid-cols-2 lg:grid-cols-3",
          )}
        >
          <AnimatePresence initial={false}>
            {photos.map((p, i) => {
              const isCover = !!onCover && coverId === p.id;
              return (
                <motion.li
                  key={p.id}
                  layout={reduce ? false : "position"}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={
                    reduce
                      ? { opacity: 0, transition: { duration: 0.1 } }
                      : { opacity: 0, scale: 0.96, transition: { duration: 0.15, ease: easeOut } }
                  }
                  transition={{ duration: 0.24, ease: easeOut }}
                  className="min-w-0"
                >
                  <div
                    draggable
                    onDragStart={() => setDrag(i)}
                    onDragEnd={() => {
                      setDrag(null);
                      setOver(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (over !== i) setOver(i);
                    }}
                    onDragLeave={() => setOver((o) => (o === i ? null : o))}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (drag !== null) onChange(moveItem(photos, drag, i));
                      setDrag(null);
                      setOver(null);
                    }}
                    className={cn(
                      "group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-[opacity,box-shadow] duration-150",
                      drag === i && "opacity-50",
                      over === i && drag !== null && drag !== i && "ring-2 ring-foreground/40",
                    )}
                  >
                    <div className="relative aspect-[4/3] cursor-grab bg-muted active:cursor-grabbing">
                      <img
                        src={p.src}
                        alt={p.alt}
                        draggable={false}
                        className="absolute inset-0 size-full object-cover"
                      />
                      <span className="absolute left-2 top-2 flex items-center gap-1">
                        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-background/90 px-1.5 text-[11px] font-semibold tabular-nums">
                          {i + 1}
                        </span>
                        {isCover && (
                          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-foreground px-2 text-[11px] font-semibold text-background">
                            <Star className="size-3 fill-current" aria-hidden /> Cover
                          </span>
                        )}
                      </span>
                      <span
                        className="absolute right-2 top-2 hidden size-7 items-center justify-center rounded-full bg-background/90 text-muted-foreground md:flex"
                        title="Drag to reorder"
                        aria-hidden
                      >
                        <GripVertical className="size-4" />
                      </span>
                    </div>
                    <div className="space-y-2 p-2">
                      <input
                        value={p.alt}
                        onChange={(e) =>
                          onChange(
                            photos.map((x) => (x.id === p.id ? { ...x, alt: e.target.value } : x)),
                          )
                        }
                        placeholder="What's in the photo"
                        aria-label={`Photo ${i + 1} description`}
                        className="h-10 w-full rounded-lg border-0 bg-transparent px-1 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      />
                      <div className="flex items-center gap-0.5">
                        {onCover && (
                          <button
                            type="button"
                            onClick={() => onCover(p.id)}
                            aria-pressed={isCover}
                            className={cn(
                              "inline-flex h-11 items-center gap-1 rounded-full px-2.5 text-xs font-semibold md:h-8",
                              press,
                              isCover
                                ? "bg-muted"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground",
                            )}
                          >
                            <Star
                              className={cn("size-3.5", isCover && "fill-current")}
                              aria-hidden
                            />{" "}
                            {isCover ? "Cover" : "Make cover"}
                          </button>
                        )}
                        <span className="ml-auto flex items-center">
                          <button
                            type="button"
                            className={smallIcon}
                            disabled={i === 0}
                            onClick={() => onChange(moveItem(photos, i, i - 1))}
                            aria-label={`Move photo ${i + 1} earlier`}
                          >
                            <ArrowLeft className="size-4" aria-hidden />
                          </button>
                          <button
                            type="button"
                            className={smallIcon}
                            disabled={i === photos.length - 1}
                            onClick={() => onChange(moveItem(photos, i, i + 1))}
                            aria-label={`Move photo ${i + 1} later`}
                          >
                            <ArrowRight className="size-4" aria-hidden />
                          </button>
                          <button
                            type="button"
                            className={cn(
                              smallIcon,
                              "hover:bg-destructive/10 hover:text-destructive",
                            )}
                            onClick={() => onChange(photos.filter((x) => x.id !== p.id))}
                            aria-label={`Remove photo ${i + 1}`}
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </button>
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
      {photos.length > 1 && (
        <p className="text-[13px] text-muted-foreground">Drag to reorder, or use the arrows.</p>
      )}
      <p className="text-[13px] text-muted-foreground">
        JPG, PNG, WebP or GIF, up to 8 MB each. SVG is not supported.
      </p>
      {onUploaded && (
        <p className="text-[13px] text-muted-foreground">
          Uploaded photos save automatically. Other listing changes still need Save changes.
        </p>
      )}
      <div className="flex flex-col gap-2 rounded-2xl border border-dashed p-2 sm:flex-row sm:items-center">
        <FileButton multiple onFiles={(f) => void addFiles(f)} className={cn(pillSoft, "shrink-0")}>
          <ImagePlus className="size-4" aria-hidden /> {uploading ? "Uploading..." : "Add photos"}
        </FileButton>
        <form
          className="flex min-w-0 flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (/^https?:\/\//i.test(url.trim())) {
              add(url.trim());
              setUrl("");
            } else toast.error("Paste a link that starts with http");
          }}
        >
          <div className="relative min-w-0 flex-1">
            <Link2
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Or paste an image link"
              aria-label="Image link"
              className={cn(softField, "h-11 rounded-full py-2 pl-10 text-sm md:h-9")}
            />
          </div>
          <button type="submit" disabled={!url.trim()} className={pillInk}>
            Add
          </button>
        </form>
      </div>
      {warn && (
        <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm dark:bg-amber-500/10">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {warn}
        </p>
      )}
    </div>
  );
}

function Rooms({
  listingId,
  rooms,
  onChange,
}: {
  listingId: string;
  rooms: ListingRoom[];
  onChange: (v: ListingRoom[]) => void;
}) {
  const reduce = useReducedMotion();
  const setRoom = (rid: string, patch: Partial<ListingRoom>) =>
    onChange(rooms.map((r) => (r.id === rid ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-4">
      {rooms.length === 0 && (
        <p className="rounded-2xl bg-muted/60 px-4 py-5 text-sm text-muted-foreground">
          No rooms yet. Add each type of room, e.g. "Single room" or "Shared room (2 people)".
        </p>
      )}
      <AnimatePresence initial={false}>
        {rooms.map((r, i) => (
          <motion.div
            key={r.id}
            layout={reduce ? false : "position"}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { opacity: 0, y: -4, transition: { duration: 0.15, ease: easeOut } }
            }
            transition={{ duration: 0.25, ease: easeOut }}
            className="rounded-3xl border"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 md:px-5">
              <p className="min-w-0 text-sm font-semibold">
                <span className="tabular-nums text-muted-foreground">{i + 1}.</span>{" "}
                {r.name || "Unnamed room"}
              </p>
              <span className="flex items-center">
                <button
                  type="button"
                  className={smallIcon}
                  disabled={i === 0}
                  onClick={() => onChange(moveItem(rooms, i, i - 1))}
                  aria-label={`Move ${r.name || "room"} up`}
                >
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className={smallIcon}
                  disabled={i === rooms.length - 1}
                  onClick={() => onChange(moveItem(rooms, i, i + 1))}
                  aria-label={`Move ${r.name || "room"} down`}
                >
                  <ArrowDown className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange([...rooms.slice(0, i + 1), duplicateRoom(r), ...rooms.slice(i + 1)])
                  }
                  className={cn(
                    "inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-subtle hover:text-foreground md:h-8",
                    press,
                  )}
                  aria-label={`Duplicate ${r.name || "room"} room type`}
                >
                  <Copy className="size-3.5" aria-hidden /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => onChange(rooms.filter((x) => x.id !== r.id))}
                  className={cn(
                    "inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive md:h-8",
                    press,
                  )}
                >
                  <Trash2 className="size-3.5" aria-hidden /> Remove
                </button>
              </span>
            </div>
            <div className="p-4 md:p-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <TextField
                  id={`r-name-${r.id}`}
                  label="Room name"
                  value={r.name}
                  onChange={(e) => setRoom(r.id, { name: e.target.value })}
                  autoComplete="off"
                />
                <div>
                  <FieldLabel htmlFor={`r-price-${r.id}`} hint="a month">
                    Price (K)
                  </FieldLabel>
                  <NumberText
                    id={`r-price-${r.id}`}
                    allowNegative={false}
                    value={r.price}
                    onChange={(v) => setRoom(r.id, { price: v ?? 0 })}
                  />
                </div>
                <div>
                  <FieldLabel>How many free</FieldLabel>
                  <Counter
                    value={r.available}
                    onChange={(v) => setRoom(r.id, { available: v })}
                    label={`${r.name || "Room"} free`}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor={`r-from-${r.id}`}>Available from</FieldLabel>
                  <DateChoice
                    id={`r-from-${r.id}`}
                    value={r.availableFrom}
                    onChange={(v) => setRoom(r.id, { availableFrom: v })}
                  />
                </div>
              </div>
              <div className="mt-4">
                <FieldLabel
                  htmlFor={`r-description-${r.id}`}
                  hint={`${(r.description ?? "").length} / 500 · shown on the public listing`}
                >
                  Short description
                </FieldLabel>
                <textarea
                  id={`r-description-${r.id}`}
                  rows={3}
                  maxLength={500}
                  value={r.description ?? ""}
                  onChange={(e) => setRoom(r.id, { description: e.target.value })}
                  placeholder="What makes this room type different?"
                  className={cn(softField, "resize-y")}
                />
              </div>
              <div className="mt-5">
                <p className="mb-2 text-sm font-semibold">Security deposit for this room</p>
                <div className="flex flex-wrap items-center gap-3">
                  <SegmentedControl
                    label={`Security deposit for ${r.name || "room"}`}
                    items={[
                      { id: "unset", label: "Not set" },
                      { id: "month", label: "1 month's rent" },
                      { id: "amount", label: "Set amount" },
                    ]}
                    value={
                      r.deposit === undefined ? "unset" : r.deposit === "month" ? "month" : "amount"
                    }
                    onChange={(v) =>
                      setRoom(r.id, {
                        deposit: v === "unset" ? undefined : v === "month" ? "month" : r.price,
                      })
                    }
                  />
                  {typeof r.deposit === "number" && (
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`r-deposit-${r.id}`}
                        className="text-sm text-muted-foreground"
                      >
                        K
                      </label>
                      <NumberText
                        id={`r-deposit-${r.id}`}
                        allowNegative={false}
                        value={r.deposit}
                        onChange={(v) => setRoom(r.id, { deposit: v ?? 0 })}
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-5">
                <p className="mb-2 text-sm font-semibold">Photos of this room</p>
                <PhotosEditor
                  compact
                  listingId={listingId}
                  photos={r.photos}
                  onChange={(v) => setRoom(r.id, { photos: v })}
                />
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <button
        type="button"
        onClick={() =>
          onChange([
            ...rooms,
            {
              id: newId("room"),
              name: "",
              price: 0,
              description: "",
              available: 1,
              availableFrom: "",
              photos: [],
            },
          ])
        }
        className={pillSoft}
      >
        <Plus className="size-4" aria-hidden /> Add room type
      </button>
    </div>
  );
}

function TagEditor({
  items,
  onChange,
  placeholder,
  suggestions,
  label,
}: {
  items: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  suggestions: string[];
  label: string;
}) {
  const [v, setV] = useState("");
  const add = (x: string) => {
    const t = x.trim();
    if (t && !items.some((i) => i.toLowerCase() === t.toLowerCase())) onChange([...items, t]);
  };
  const left = suggestions.filter((s) => !items.includes(s));
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{label}</h3>
      <div className="flex flex-wrap gap-2">
        {items.length === 0 && <span className="text-sm text-muted-foreground">None yet.</span>}
        {items.map((i) => (
          <button
            type="button"
            key={i}
            onClick={() => onChange(items.filter((x) => x !== i))}
            aria-label={`Remove ${i}`}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-foreground pl-4 pr-3 text-sm font-medium text-background hover:bg-foreground/85 md:min-h-9",
              press,
            )}
          >
            {i} <X className="size-3.5 opacity-70" aria-hidden />
          </button>
        ))}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add(v);
          setV("");
        }}
      >
        <input
          value={v}
          onChange={(e) => setV(e.target.value)}
          placeholder={placeholder}
          aria-label={`Add ${label.toLowerCase()}`}
          className={cn(softField, "h-11 rounded-full py-2 text-sm")}
        />
        <button type="submit" disabled={!v.trim()} className={pillSoft}>
          Add
        </button>
      </form>
      {left.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {left.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => add(s)}
              className={cn(
                "inline-flex min-h-11 items-center gap-1 rounded-full border border-dashed px-3 text-[13px] text-muted-foreground hover:border-foreground/40 hover:text-foreground md:min-h-8",
                press,
              )}
            >
              <Plus className="size-3" aria-hidden /> {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Details({ d, set }: { d: Listing; set: SetFn }) {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-x-10">
      <TagEditor
        label="Amenities"
        items={d.amenities}
        onChange={(v) => set("amenities", v)}
        placeholder="e.g. Backup power"
        suggestions={suggestedAmenities}
      />
      <TagEditor
        label="House rules"
        items={d.rules}
        onChange={(v) => set("rules", v)}
        placeholder="e.g. Quiet after 22:00"
        suggestions={suggestedRules}
      />
    </div>
  );
}

function Campuses({
  d,
  set,
  uniDb,
  onAutoLink,
}: {
  d: Listing;
  set: SetFn;
  uniDb: UniversityDb;
  onAutoLink: (radiusKm: number) => void;
}) {
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number | null>(NEARBY_KM);
  const [unlinkedCampusIds, setUnlinkedCampusIds] = useState<Set<string>>(() => new Set());
  const can = useCan();
  const hasMap = isValidLatLng({ lat: d.lat ?? NaN, lng: d.lng ?? NaN });
  const universityById = new Map(
    uniDb.universities.map((university) => [university.id, university]),
  );
  const campusById = new Map(uniDb.campuses.map((campus) => [campus.id, campus]));
  const linked = new Map(d.campuses.map((c) => [c.campusId, c]));
  const linkedCount = d.campuses.filter((campus) => campusById.has(campus.campusId)).length;
  const toggle = (campusId: string, on: boolean) => {
    if (!on) {
      setUnlinkedCampusIds((current) => new Set(current).add(campusId));
      set(
        "campuses",
        d.campuses.filter((campus) => campus.campusId !== campusId),
      );
      return;
    }
    if (linked.has(campusId)) return;
    const campus = campusById.get(campusId);
    if (!campus) {
      toast.error("That campus is no longer available. Refresh and try again.");
      return;
    }
    setUnlinkedCampusIds((current) => {
      const next = new Set(current);
      next.delete(campusId);
      return next;
    });
    const distance = computedDistance(d, campus);
    set("campuses", [
      ...d.campuses,
      { campusId, distanceKm: distance ?? 0, manual: distance === null },
    ]);
    setAdding(false);
    setQ("");
  };
  const setDist = (campusId: string, v: number | null, manual: boolean) =>
    set(
      "campuses",
      d.campuses.map((x) => (x.campusId === campusId ? { ...x, distanceKm: v ?? 0, manual } : x)),
    );
  const needle = q.trim().toLocaleLowerCase();
  const matchingCandidates =
    adding && needle.length >= 2
      ? uniDb.campuses
          .filter((campus) => {
            const university = universityById.get(campus.universityId);
            return (
              !linked.has(campus.id) &&
              `${university?.name ?? ""} ${university?.short ?? ""} ${campus.name} ${campus.city}`
                .toLocaleLowerCase()
                .includes(needle)
            );
          })
          .sort(
            (a, b) =>
              Number(b.city === d.city) - Number(a.city === d.city) || a.name.localeCompare(b.name),
          )
          .slice(0, 8)
      : [];
  const visibleCampusIds = new Set([
    ...linked.keys(),
    ...matchingCandidates.map((campus) => campus.id),
    ...unlinkedCampusIds,
  ]);
  const groups = uniDb.universities
    .map((u) => ({
      u,
      campuses: uniDb.campuses.filter(
        (campus) => campus.universityId === u.id && visibleCampusIds.has(campus.id),
      ),
    }))
    .filter((g) => g.campuses.length)
    // Same city first, then by name.
    .sort(
      (a, b) =>
        Number(b.campuses.some((c) => c.city === d.city)) -
          Number(a.campuses.some((c) => c.city === d.city)) || a.u.name.localeCompare(b.u.name),
    );
  const orphans = d.campuses.filter((campus) => !campusById.has(campus.campusId));

  return (
    <div className="space-y-4">
      {!hasMap && (
        <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm dark:bg-amber-500/10">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> Add the map location first and
          distances are worked out for you. Until then, type them in.
        </p>
      )}
      <p className="text-pretty text-[13px] text-muted-foreground">
        Distances are straight-line estimates from the map. Edit a value for your own distance, such
        as walking distance; manual values stay put when you move the map pin.
      </p>
      {hasMap && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1">
            <span className="block text-xs font-medium text-muted-foreground">Radius (km)</span>
            <NumberText
              id="campus-link-radius"
              allowNegative={false}
              value={radiusKm}
              onChange={setRadiusKm}
              className="h-10 w-24 rounded-xl py-2"
              label="Campus auto-link radius in kilometers"
            />
          </label>
          <button
            type="button"
            disabled={radiusKm === null || radiusKm <= 0}
            onClick={() => radiusKm !== null && radiusKm > 0 && onAutoLink(radiusKm)}
            className={cn(pillSoft, "min-h-11 md:min-h-9")}
          >
            <MapPin className="size-4" aria-hidden /> Link campuses within {radiusKm ?? "…"} km
          </button>
        </div>
      )}
      <button
        type="button"
        aria-expanded={adding}
        aria-controls="campus-search"
        onClick={() => {
          setAdding((current) => !current);
          setQ("");
        }}
        className={cn(pillSoft, "min-h-11 md:min-h-9")}
      >
        <Plus className="size-4" aria-hidden />
        {adding ? "Close campus search" : "Add a campus"}
      </button>
      {adding && (
        <div className="space-y-2 rounded-2xl border p-3 sm:p-4">
          <label htmlFor="campus-search" className="block text-sm font-medium">
            Search campuses to add
          </label>
          <input
            id="campus-search"
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="University, campus or city"
            autoComplete="off"
            className={cn(softField, "h-11 rounded-full py-2 text-sm")}
          />
          <p className="text-[13px] text-muted-foreground">
            Type at least 2 letters. Only matching unlinked campuses will appear.
          </p>
        </div>
      )}
      {orphans.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm dark:bg-red-500/10">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">
            {orphans.length} linked campus{orphans.length === 1 ? " was" : "es were"} deleted.
          </span>
          <button
            type="button"
            onClick={() =>
              set(
                "campuses",
                d.campuses.filter((c) => !orphans.includes(c)),
              )
            }
            className={cn(pillSoft, "bg-background")}
          >
            Remove
          </button>
        </div>
      )}
      <h3 className="text-sm font-semibold">
        {adding ? "Linked campuses and search results" : `Campuses (${linkedCount} linked)`}
      </h3>
      <div className="space-y-5">
        {groups.map(({ u, campuses }) => (
          <div key={u.id}>
            <h3 className="mb-2 text-sm font-semibold">
              {u.name} <span className="font-normal text-muted-foreground">({u.short})</span>
            </h3>
            <ul className="grid gap-2 lg:grid-cols-2">
              {campuses.map((c) => {
                const lc = linked.get(c.id);
                const auto = computedDistance(d, c);
                const distanceId = `campus-distance-${c.id}`;
                return (
                  <li
                    key={c.id}
                    className={cn(
                      "rounded-2xl border transition-[border-color,box-shadow] duration-150",
                      lc && "border-foreground shadow-[inset_0_0_0_1px_var(--color-foreground)]",
                    )}
                  >
                    <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
                      <input
                        type="checkbox"
                        checked={!!lc}
                        onChange={(e) => toggle(c.id, e.target.checked)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full transition-colors duration-150",
                          lc
                            ? "bg-foreground text-background"
                            : "shadow-[inset_0_0_0_1.5px_var(--color-border)]",
                        )}
                      >
                        {lc && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{c.name}</span>
                        <span className="block text-[13px] tabular-nums text-muted-foreground">
                          {c.city}
                          {!lc && auto !== null ? ` · ${auto} km` : ""}
                        </span>
                      </span>
                    </label>
                    {lc && (
                      <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3 text-sm">
                        <label htmlFor={distanceId} className="text-muted-foreground">
                          Distance
                        </label>
                        <NumberText
                          id={distanceId}
                          allowNegative={false}
                          value={lc.manual || auto === null ? lc.distanceKm : auto}
                          onChange={(v) => setDist(c.id, v, true)}
                          className="h-10 w-24 rounded-xl py-2"
                          label={`Distance to ${c.name} in km`}
                        />
                        km
                        {lc.manual && auto !== null && (
                          <button
                            type="button"
                            className={cn(
                              "ml-auto min-h-11 rounded-full px-2 text-[13px] font-semibold underline underline-offset-4 md:min-h-8",
                              ring,
                            )}
                            onClick={() => setDist(c.id, auto, false)}
                          >
                            Use map ({auto} km)
                          </button>
                        )}
                        {!lc.manual && auto !== null && (
                          <span className="ml-auto text-[13px] text-muted-foreground">
                            calculated from map
                          </span>
                        )}
                        {lc.manual && (
                          <span className="ml-auto text-[13px] text-muted-foreground">
                            manual override
                          </span>
                        )}
                      </div>
                    )}
                    {!lc && unlinkedCampusIds.has(c.id) && (
                      <div className="flex min-h-16 items-center justify-between gap-2 border-t px-4 py-3 text-[13px] text-muted-foreground">
                        <span>Not linked</span>
                        <span>Tap to include</span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {groups.length === 0 && (
          <p className="rounded-2xl bg-muted/60 px-4 py-5 text-sm text-muted-foreground">
            {uniDb.campuses.length === 0
              ? "There are no campuses yet. Add a university and its campus first."
              : adding && needle.length >= 2
                ? "No campuses match. Try another university, campus or city."
                : adding
                  ? "No campuses linked yet. Search above to add one."
                  : "No campuses linked yet. Link nearby campuses from the map or add one manually."}
          </p>
        )}
        {adding && needle.length >= 2 && matchingCandidates.length === 0 && groups.length > 0 && (
          <p className="px-1 text-[13px] text-muted-foreground">
            No unlinked campuses match this search.
          </p>
        )}
        {adding && matchingCandidates.length === 8 && (
          <p className="px-1 text-[13px] text-muted-foreground">
            Showing up to 8 matching campuses. Type more letters to narrow the results.
          </p>
        )}
      </div>
      {can("universities") && (
        <p className="text-[13px] text-muted-foreground">
          {uniDb.campuses.length === 0 ? "No campuses yet?" : "Campus missing?"}{" "}
          <Link
            to="/admin/universities"
            search={uniDb.universities.length === 0 ? { add: true } : {}}
            className={cn(
              "rounded-sm font-semibold text-foreground underline underline-offset-4",
              ring,
            )}
          >
            Add it under Universities
          </Link>
          .
        </p>
      )}
    </div>
  );
}

/** Read-only: roughly what students see. */
function Preview({
  l,
  uniDb,
  landlordDb,
}: {
  l: Listing;
  uniDb: UniversityDb;
  landlordDb: LandlordDb;
}) {
  const cover = coverPhoto(l);
  const others = l.photos.filter((p) => p.id !== cover?.id);
  const landlord = landlordById(landlordDb, l.landlordId);
  const range = priceRange(l);
  const campuses = [...l.campuses].sort((a, b) => a.distanceKm - b.distanceKm);
  return (
    <section className="overflow-hidden rounded-3xl border bg-card" aria-label="Preview">
      <p className="flex items-center gap-1.5 border-b bg-muted/50 px-5 py-2.5 text-xs font-medium text-muted-foreground">
        <Eye className="size-3.5" aria-hidden /> Preview: what students see
      </p>
      {cover ? (
        <img src={cover.src} alt={cover.alt} className="aspect-[16/7] w-full object-cover" />
      ) : (
        <div className="flex aspect-[16/7] items-center justify-center bg-muted text-sm text-muted-foreground">
          No photos yet
        </div>
      )}
      {others.length > 0 && (
        <div className="flex gap-2 overflow-x-auto p-2">
          {others.map((p) => (
            <img
              key={p.id}
              src={p.src}
              alt={p.alt}
              className="h-20 w-28 shrink-0 rounded-xl object-cover"
            />
          ))}
        </div>
      )}
      <div className="space-y-6 p-5 md:p-7">
        <div>
          <h2 className="text-[24px] font-medium leading-tight tracking-[-0.04em]">
            {l.title || "Untitled listing"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {l.homeType} · {genderLabel[l.gender]} · {l.area}, {l.city}
          </p>
          {range && (
            <p className="mt-2 font-semibold tabular-nums">
              From K{range.min.toLocaleString()} / month
            </p>
          )}
          {campuses.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-sm">
              {campuses.map((c) => (
                <li key={c.campusId} className="tabular-nums">
                  {c.distanceKm} km from {campusLabel(uniDb, c.campusId)} campus
                </li>
              ))}
            </ul>
          )}
          {landlord && (
            <p className="mt-3 text-sm">
              Hosted by {landlord.name.split(" ")[0]}{" "}
              {landlord.verification === "verified" && landlord.active && (
                <VerifiedBadge className="ml-1 text-sm" />
              )}
            </p>
          )}
        </div>
        {l.description && <p className="whitespace-pre-wrap text-sm">{l.description}</p>}
        <div>
          <h3 className="mb-2 text-[15px] font-semibold">Rooms</h3>
          {l.rooms.length === 0 ? (
            <p className="text-sm text-muted-foreground">No rooms yet.</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {l.rooms.map((r) => (
                <li key={r.id} className="rounded-2xl border p-3">
                  {r.photos[0] && (
                    <img
                      src={r.photos[0].src}
                      alt={r.photos[0].alt}
                      className="mb-2.5 aspect-video w-full rounded-xl object-cover"
                    />
                  )}
                  <p className="font-semibold">{r.name || "Unnamed room"}</p>
                  {r.description?.trim() && (
                    <p className="my-1 line-clamp-3 text-sm text-muted-foreground wrap-anywhere">
                      {r.description}
                    </p>
                  )}
                  <p className="text-sm tabular-nums">K{r.price.toLocaleString()} / month</p>
                  {r.deposit !== undefined && (
                    <p className="text-xs tabular-nums text-muted-foreground">
                      Security deposit:{" "}
                      {r.deposit === "month"
                        ? "1 month's rent"
                        : r.deposit > 0
                          ? `K${r.deposit.toLocaleString()}`
                          : "None"}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {r.available === 0 ? "Fully booked" : `${r.available} free`} ·{" "}
                    {availableFromLabel(r.availableFrom)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 text-[15px] font-semibold">What's included</h3>
            <ChipList items={l.amenities} />
          </div>
          <div>
            <h3 className="mb-2 text-[15px] font-semibold">House rules</h3>
            <ChipList items={l.rules} />
          </div>
        </div>
      </div>
    </section>
  );
}
