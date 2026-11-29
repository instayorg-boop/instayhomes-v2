import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle, AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Building2, Check, CheckCircle2, Clock, ExternalLink, Eye,
  GripVertical, ImagePlus, MapPin, Plus, Star, Trash2, X,
} from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, BackLink, cardCls, DetailLayout, EmptyState, Feed, FeedItem, Field, fieldSelectCls, focusRing, KpiCard,
  Notice, PageHeader, Panel, SearchInput, StatusPill, textLink, Toolbar,
} from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { VerifiedBadge } from "@/components/verified-badge";
import { cn } from "@/lib/utils";
import {
  availableFromLabel, changedParts, computedDistance, confirmUpToDate, coverPhoto, daysSinceUpdate, genderLabel, goLiveProblems,
  homeTypes, isListingStep, isStale, listingById, listingSteps, moveItem, newId, nextStatuses, priceRange, saveListing,
  setListingStatus, statusLabel, suggestedAmenities, suggestedRules, totalAvailable, useListingDb,
  type Listing, type ListingGender, type ListingPhoto, type ListingRoom, type ListingStatus, type ListingStep,
} from "@/lib/admin-listings";
import { BIG_IMAGE_BYTES, campusLabel, googleMapsUrl, isValidLatLng, osmEmbedUrl, readFileAsDataUrl, useUniversityDb, type UniversityDb } from "@/lib/admin-universities";
import { landlordById, useLandlordDb, type LandlordDb } from "@/lib/admin-landlords";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { fmtDate, fmtDateTime } from "@/lib/admin-users";
import { useCan } from "@/lib/admin-team";

type Search = { step?: ListingStep | undefined; preview?: boolean | undefined };

export const Route = createFileRoute("/admin/listings/$id")({
  head: () => adminHead("Edit listing", "Edit a home, its photos, rooms, availability and nearby campuses."),
  validateSearch: (s: Record<string, unknown>): Search => ({
    step: isListingStep(s["step"]) ? s["step"] : undefined,
    preview: s["preview"] === true || s["preview"] === "1" || s["preview"] === 1 ? true : undefined,
  }),
  component: ListingPage,
});

/** The native file picker, styled like an outline button. */
const fileInputCls = cn(
  "block max-w-full rounded-sm text-xs text-muted-foreground file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-solid file:border-border file:bg-background file:px-3 file:text-sm file:font-medium file:text-foreground file:shadow-xs hover:file:bg-muted",
  focusRing,
);

function ListingPage() {
  const { id } = Route.useParams();
  const stored = listingById(useListingDb(), id);
  if (!stored) {
    return (
      <div className={cardCls}>
        <EmptyState icon={Building2} title="We couldn't find this listing" action={<Link to="/admin/listings" className={textLink}>Back to listings</Link>}>
          It may have been removed, or the link is wrong.
        </EmptyState>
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
  const [hiding, setHiding] = useState<ListingStatus | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const dirtyParts = changedParts(base, d);
  const dirty = dirtyParts.length > 0;
  // Pick up changes saved elsewhere (e.g. the quick availability edit) when nothing is unsaved here.
  useEffect(() => { if (!dirty) { setD(stored); setBase(stored); } }, [stored]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof Listing>(k: K, v: Listing[K]) => setD((p) => ({ ...p, [k]: v }));
  const save = (quiet = false) => {
    const changed = saveListing(d, uniDb.campuses);
    setBase(d);
    if (changed && !quiet) toast.success("Saved");
    return changed;
  };
  const changeStatus = (to: ListingStatus, reason: string | null = null) => {
    if (dirty) save(true);
    const p = setListingStatus(d.id, to, uniDb.campuses, reason);
    setProblems(p);
    if (p.length) toast.error("Not ready to go live yet. See what's missing.");
    else toast.success(`Now ${statusLabel[to].toLowerCase()}`);
  };
  const askStatus = (to: ListingStatus) => (to === "live" ? changeStatus(to) : setHiding(to));

  const missing = goLiveProblems(d, uniDb.campuses);
  const stale = isStale(stored);
  const history = entriesFor(auditLog, "listings", stored.id);
  const stepIndex = step ? listingSteps.findIndex((s) => s.id === step) : -1;
  const goStep = (s: ListingStep | undefined) => navigate({ search: (p) => ({ ...p, step: s }) });

  const sections: Record<Exclude<ListingStep, "review">, { title: string; description?: string; body: ReactNode }> = {
    basics: { title: "Basics", body: <Basics d={d} set={set} landlordDb={landlordDb} /> },
    location: { title: "Map location", body: <Location d={d} set={set} /> },
    photos: { title: "Photos", body: <PhotosEditor photos={d.photos} onChange={(v) => set("photos", v)} coverId={coverPhoto(d)?.id ?? null} onCover={(pid) => set("coverPhotoId", pid)} /> },
    rooms: { title: "Rooms", body: <Rooms rooms={d.rooms} onChange={(v) => set("rooms", v)} /> },
    details: { title: "Amenities and house rules", body: <Details d={d} set={set} /> },
    campuses: { title: "Nearby campuses", body: <Campuses d={d} set={set} uniDb={uniDb} /> },
  };

  const header = (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/listings">All listings</BackLink>}
        title={d.title || "Untitled listing"}
        meta={<StatusPill status={stored.status} label={statusLabel[stored.status]} />}
        sub={`${d.area}, ${d.city} · created ${fmtDate(stored.createdAt)} · last updated ${fmtDateTime(stored.updatedAt)}`}
        action={
          <Toolbar>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm font-medium text-foreground shadow-xs">
              <Switch checked={!!preview} onCheckedChange={(c) => navigate({ search: (p) => ({ ...p, preview: c ? true : undefined }) })} /> Preview
            </label>
            {!step && <ActionButton variant="outline" disabled={!dirty} onClick={() => save()}>{dirty ? "Save changes" : "Saved"}</ActionButton>}
            {!step && nextStatuses(stored.status).map((s) => (
              <ActionButton key={s} variant={s === "live" ? "default" : "outline"} onClick={() => askStatus(s)}>
                {s === "live" ? (stored.status === "hidden" ? "Put live again" : "Go live") : s === "hidden" ? "Hide" : "Back to draft"}
              </ActionButton>
            ))}
          </Toolbar>
        }
      />
      {stale && (
        <Notice
          tone="warning"
          icon={Clock}
          className="mb-6"
          action={<ActionButton size="sm" variant="outline" onClick={() => { confirmUpToDate(stored.id); toast.success("Marked as checked today"); }}>Still correct</ActionButton>}
        >
          Not updated for {daysSinceUpdate(stored)} days. Check prices and availability with the landlord.
        </Notice>
      )}
      {problems.length > 0 && <Missing items={problems} />}
    </>
  );

  if (preview) {
    return (
      <>
        {header}
        {dirty && <p className="mb-4 text-sm text-muted-foreground">Showing unsaved changes.</p>}
        <Preview l={d} uniDb={uniDb} landlordDb={landlordDb} />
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
        <Stepper steps={listingSteps} current={stepIndex} onSelect={(id) => { save(true); goStep(id); }} />
        {isLast ? (
          <div className="space-y-6">
            <Panel title="Ready to go live?">
              {missing.length ? <Missing items={missing} inline /> : <ReadyLine>Everything's in place. Check the preview below, then put it live.</ReadyLine>}
            </Panel>
            <Preview l={d} uniDb={uniDb} landlordDb={landlordDb} />
          </div>
        ) : (
          <Panel title={`Step ${stepIndex + 1} of ${listingSteps.length}: ${sections[step].title}`} description={sections[step].description}>{sections[step].body}</Panel>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-5">
          <ActionButton variant="outline" onClick={() => { save(true); goStep(prev); }} disabled={!prev}><ArrowLeft /> Back</ActionButton>
          <Toolbar>
            <ActionButton variant="ghost" onClick={() => { save(true); goStep(undefined); }}>Save and edit everything</ActionButton>
            {isLast ? (
              <>
                <ActionButton variant="outline" onClick={() => { save(true); toast.success("Kept as a draft"); navigate({ to: "/admin/listings" }); }}>Keep as draft</ActionButton>
                {stored.status !== "live" && <ActionButton disabled={missing.length > 0} onClick={() => { changeStatus("live"); if (!missing.length) goStep(undefined); }}>Go live</ActionButton>}
              </>
            ) : <ActionButton onClick={() => { save(true); goStep(next); }}>Save and continue <ArrowRight /></ActionButton>}
          </Toolbar>
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      <DetailLayout
        aside={
          <>
            {stored.status !== "live" && (
              <Panel title="Before it can go live">
                {missing.length ? <Missing items={missing} inline /> : <ReadyLine>Ready to go live.</ReadyLine>}
              </Panel>
            )}
            <KpiCard
              label="Availability"
              value={totalAvailable(d)}
              hint={`rooms free across ${d.rooms.length} room type${d.rooms.length === 1 ? "" : "s"}`}
            />
            {dirty && (
              <Notice tone="warning" title="Unsaved changes" action={<ActionButton size="sm" onClick={() => save()}>Save changes</ActionButton>}>
                {dirtyParts.join(", ")}
              </Notice>
            )}
            <Panel title="Changes by the team">
              {history.length === 0 ? <p className="text-sm text-muted-foreground">No changes yet.</p> : (
                <Feed>
                  {history.map((e) => (
                    <FeedItem key={e.id} meta={`${e.by} · ${fmtDateTime(e.at)}`}>
                      <p>{e.summary}</p>
                      {e.reason && <p className="text-muted-foreground">Reason: {e.reason}</p>}
                    </FeedItem>
                  ))}
                </Feed>
              )}
            </Panel>
            {can("landlords") && d.landlordId && (
              <p className="text-sm"><Link to="/admin/landlords/$id" params={{ id: d.landlordId }} className={cn(textLink, "inline-flex items-center gap-1")}>Open the landlord's page <ArrowRight className="size-3.5" aria-hidden /></Link></p>
            )}
          </>
        }
      >
        {(Object.keys(sections) as (keyof typeof sections)[]).map((k) => (
          <Panel key={k} title={sections[k].title} description={sections[k].description}>{sections[k].body}</Panel>
        ))}
      </DetailLayout>
      {hiding && <ReasonDialog to={hiding} onClose={() => setHiding(null)} onConfirm={(r) => changeStatus(hiding, r)} />}
    </>
  );
}

/**
 * Numbered steps with done / current / to-do states. Each step is a button that saves and jumps.
 * The same stepper lives in admin.listings.new.tsx; it belongs in the admin kit once both pages settle.
 */
function Stepper({ steps, current, onSelect }: { steps: readonly { id: ListingStep; label: string }[]; current: number; onSelect: (id: ListingStep) => void }) {
  return (
    <nav aria-label="Steps" className={cn(cardCls, "mb-6 overflow-x-auto px-3 py-2.5")}>
      <ol className="flex w-max min-w-full items-center gap-1">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={s.id} className="flex shrink-0 items-center gap-1">
              {i > 0 && <span aria-hidden className={cn("h-px w-4 shrink-0 sm:w-6", i <= current ? "bg-foreground/40" : "bg-border")} />}
              <button
                type="button"
                onClick={() => onSelect(s.id)}
                aria-current={state === "current" ? "step" : undefined}
                className={cn("inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-[13px] transition-colors hover:bg-muted/70", focusRing)}
              >
                <StepDot n={i + 1} state={state} />
                <span className={cn(state === "todo" ? "text-muted-foreground" : "text-foreground", state === "current" && "font-medium")}>{s.label}</span>
                {state !== "current" && <span className="sr-only">{state === "done" ? "(done)" : "(to do)"}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepDot({ n, state }: { n: number; state: "done" | "current" | "todo" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
        state === "done" && "bg-foreground text-background",
        state === "current" && "bg-background text-foreground ring-2 ring-foreground",
        state === "todo" && "bg-muted text-muted-foreground ring-1 ring-inset ring-foreground/10",
      )}
    >
      {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : n}
    </span>
  );
}

function ReadyLine({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-foreground">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
      {children}
    </p>
  );
}

function Missing({ items, inline }: { items: string[]; inline?: boolean }) {
  const list = (
    <ul className="space-y-1.5 text-sm">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-2 text-foreground">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
          <span className="min-w-0">{x}</span>
        </li>
      ))}
    </ul>
  );
  if (inline) return list;
  return <Notice tone="danger" icon={AlertTriangle} title="Can't go live yet:" className="mb-6"><div className="mt-1.5">{list}</div></Notice>;
}

type SetFn = <K extends keyof Listing>(k: K, v: Listing[K]) => void;

function Basics({ d, set, landlordDb }: { d: Listing; set: SetFn; landlordDb: LandlordDb }) {
  const options = landlordDb.landlords.filter((l) => l.active || l.id === d.landlordId).sort((a, b) => a.name.localeCompare(b.name));
  const current = landlordById(landlordDb, d.landlordId);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Listing name" id="b-title" className="sm:col-span-2"><Input id="b-title" value={d.title} onChange={(e) => set("title", e.target.value)} className="h-10" /></Field>
      <Field label="Area" id="b-area"><Input id="b-area" value={d.area} onChange={(e) => set("area", e.target.value)} className="h-10" /></Field>
      <Field label="City" id="b-city"><Input id="b-city" value={d.city} onChange={(e) => set("city", e.target.value)} className="h-10" /></Field>
      <Field label="Who can live here" id="b-gender">
        <select id="b-gender" className={fieldSelectCls} value={d.gender} onChange={(e) => set("gender", e.target.value as ListingGender)}>
          {(Object.keys(genderLabel) as ListingGender[]).map((g) => <option key={g} value={g}>{genderLabel[g]}</option>)}
        </select>
      </Field>
      <Field label="Home type" id="b-type">
        <select id="b-type" className={fieldSelectCls} value={d.homeType} onChange={(e) => set("homeType", e.target.value as Listing["homeType"])}>
          {homeTypes.map((t) => <option key={t}>{t}</option>)}
        </select>
      </Field>
      <Field
        label="Landlord"
        id="b-landlord"
        className="sm:col-span-2"
        hint={current && !current.active ? "This landlord is deactivated." : current && current.verification !== "verified" ? "This landlord isn't verified yet, so the listing won't show the Verified landlord badge." : undefined}
      >
        <select id="b-landlord" className={fieldSelectCls} value={d.landlordId ?? ""} onChange={(e) => set("landlordId", e.target.value || null)}>
          <option value="">No landlord picked</option>
          {options.map((l) => <option key={l.id} value={l.id}>{l.name} · {l.phone}{l.active ? "" : " (deactivated)"}</option>)}
        </select>
      </Field>
      <Field label="Description" id="b-desc" className="sm:col-span-2">
        <Textarea id="b-desc" rows={4} value={d.description} onChange={(e) => set("description", e.target.value)} placeholder="What's it like to live here?" />
      </Field>
    </div>
  );
}

/** A number input that lets you type "-" or "-15." without losing it. */
function NumberInput({ id, value, onChange, placeholder, step = "any", min, className = "h-10", ariaLabel }: {
  id?: string; value: number | null; onChange: (v: number | null) => void; placeholder?: string; step?: string; min?: number; className?: string; ariaLabel?: string;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  useEffect(() => {
    const parsed = text.trim() === "" ? null : Number(text);
    if (parsed !== value && !(Number.isNaN(parsed) && value === null)) setText(value === null ? "" : String(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Input id={id} type="number" inputMode="decimal" step={step} min={min} value={text} placeholder={placeholder} aria-label={ariaLabel} className={cn("tabular-nums", className)}
      onChange={(e) => { setText(e.target.value); const n = e.target.value.trim() === "" ? null : Number(e.target.value); onChange(n === null || Number.isFinite(n) ? n : null); }} />
  );
}

function Location({ d, set }: { d: Listing; set: SetFn }) {
  const point = { lat: d.lat ?? NaN, lng: d.lng ?? NaN };
  const ok = isValidLatLng(point);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Latitude" id="loc-lat"><NumberInput id="loc-lat" value={d.lat} onChange={(v) => set("lat", v)} placeholder="-15.4195" /></Field>
        <Field label="Longitude" id="loc-lng"><NumberInput id="loc-lng" value={d.lng} onChange={(v) => set("lng", v)} placeholder="28.3420" /></Field>
      </div>
      <p className="text-xs text-pretty text-muted-foreground">In Google Maps, right-click the house and click the numbers at the top to copy them, then paste the first into Latitude and the second into Longitude. Distances to campuses are worked out from this.</p>
      {ok ? (
        <div className="space-y-2">
          <iframe title="Listing on the map" src={osmEmbedUrl(point)} className="h-64 w-full rounded-lg border" loading="lazy" />
          <a href={googleMapsUrl(point)} target="_blank" rel="noreferrer" className={cn(textLink, "inline-flex items-center gap-1 text-sm")}>Open in Google Maps <ExternalLink className="size-3.5" aria-hidden /></a>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-lg bg-muted/50 px-4 py-6 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden />
          {d.lat !== null || d.lng !== null ? "Enter a valid latitude and longitude to see the map." : "No map location yet."}
        </div>
      )}
    </div>
  );
}

/** Photos as tiles with drag-and-drop reordering, earlier/later buttons, alt text, and an optional cover choice. */
function PhotosEditor({ photos, onChange, coverId, onCover, compact }: { photos: ListingPhoto[]; onChange: (v: ListingPhoto[]) => void; coverId?: string | null; onCover?: (id: string) => void; compact?: boolean }) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [url, setUrl] = useState("");
  const [warn, setWarn] = useState("");
  const add = (src: string, alt = "") => onChange([...photos, { id: newId("ph"), src, alt }]);
  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const big = [...files].filter((f) => f.size > BIG_IMAGE_BYTES);
    setWarn(big.length ? `${big.map((f) => `${f.name} (${(f.size / 1024 / 1024).toFixed(1)} MB)`).join(", ")}: over 1 MB. Photos are kept in this browser for now, which fills up fast. Smaller files or image links are better.` : "");
    const added = await Promise.all([...files].filter((f) => f.type.startsWith("image/")).map(async (f) => ({ id: newId("ph"), src: await readFileAsDataUrl(f), alt: f.name.replace(/\.[^.]+$/, "") })));
    onChange([...photos, ...added]);
  };
  return (
    <div className="space-y-3">
      {photos.length === 0 ? (
        <div className="flex items-center gap-3 rounded-lg bg-muted/50 px-4 py-5 text-sm text-muted-foreground">
          <ImagePlus className="size-4 shrink-0" aria-hidden /> No photos yet.
        </div>
      ) : (
        <ul className={cn("grid gap-3", compact ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")}>
          {photos.map((p, i) => {
            const isCover = !!onCover && coverId === p.id;
            return (
              <li
                key={p.id}
                draggable
                onDragStart={() => setDrag(i)}
                onDragEnd={() => { setDrag(null); setOver(null); }}
                onDragOver={(e) => { e.preventDefault(); if (over !== i) setOver(i); }}
                onDragLeave={() => setOver((o) => (o === i ? null : o))}
                onDrop={(e) => { e.preventDefault(); if (drag !== null) onChange(moveItem(photos, drag, i)); setDrag(null); setOver(null); }}
                className={cn(
                  "group flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card shadow-xs transition-[opacity,box-shadow] duration-150",
                  drag === i && "opacity-50",
                  over === i && drag !== null && drag !== i && "ring-2 ring-foreground/40",
                )}
              >
                <div className="relative aspect-[4/3] cursor-grab bg-muted active:cursor-grabbing">
                  <img src={p.src} alt={p.alt} draggable={false} className="size-full object-cover" />
                  <span className="absolute left-2 top-2 flex items-center gap-1">
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-background/90 px-1 text-[11px] font-semibold tabular-nums text-foreground shadow-xs">{i + 1}</span>
                    {isCover && (
                      <span className="inline-flex h-5 items-center gap-1 rounded-md bg-foreground px-1.5 text-[11px] font-medium text-background shadow-xs">
                        <Star className="size-3 fill-current" aria-hidden /> Cover
                      </span>
                    )}
                  </span>
                  <span className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-md bg-background/90 text-muted-foreground shadow-xs ring-1 ring-foreground/10 group-hover:text-foreground" title="Drag to reorder" aria-hidden>
                    <GripVertical className="size-4" />
                  </span>
                </div>
                <div className="space-y-2 p-2">
                  <Input value={p.alt} onChange={(e) => onChange(photos.map((x) => (x.id === p.id ? { ...x, alt: e.target.value } : x)))} placeholder="What's in the photo" aria-label={`Photo ${i + 1} description`} className="h-8 min-w-0 text-sm" />
                  <div className="flex items-center gap-0.5">
                    {onCover && (
                      <Button type="button" size="sm" variant="ghost" className={cn("h-7 px-2 text-xs", isCover && "bg-muted")} onClick={() => onCover(p.id)} aria-pressed={isCover} title="Use as cover photo">
                        <Star className={cn("size-3.5", isCover && "fill-current")} /> {isCover ? "Cover" : <span className={compact ? "sr-only" : "sr-only sm:not-sr-only"}>Make cover</span>}
                      </Button>
                    )}
                    <span className="ml-auto flex items-center gap-0.5">
                      <Button type="button" size="icon" variant="ghost" className="size-7" disabled={i === 0} onClick={() => onChange(moveItem(photos, i, i - 1))} aria-label="Move up" title="Move earlier"><ArrowLeft /></Button>
                      <Button type="button" size="icon" variant="ghost" className="size-7" disabled={i === photos.length - 1} onClick={() => onChange(moveItem(photos, i, i + 1))} aria-label="Move down" title="Move later"><ArrowRight /></Button>
                      <Button type="button" size="icon" variant="ghost" className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => onChange(photos.filter((x) => x.id !== p.id))} aria-label="Remove photo" title="Remove photo"><Trash2 /></Button>
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {photos.length > 1 && <p className="text-xs text-muted-foreground">Drag to reorder, or use the arrows.</p>}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-3">
        <input type="file" accept="image/*" multiple aria-label="Add photos from this device" className={cn(fileInputCls, "max-w-64")} onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
        <form className="flex min-w-0 flex-1 basis-56 gap-2" onSubmit={(e) => { e.preventDefault(); if (/^(https?:|data:image\/)/.test(url.trim())) { add(url.trim()); setUrl(""); } else toast.error("Paste a link that starts with http"); }}>
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Or paste an image link" aria-label="Image link" className="h-9 min-w-0" />
          <ActionButton type="submit" variant="outline" disabled={!url.trim()}>Add</ActionButton>
        </form>
      </div>
      {warn && <Notice tone="warning" icon={AlertTriangle} className="p-3">{warn}</Notice>}
    </div>
  );
}

function Rooms({ rooms, onChange }: { rooms: ListingRoom[]; onChange: (v: ListingRoom[]) => void }) {
  const setRoom = (rid: string, patch: Partial<ListingRoom>) => onChange(rooms.map((r) => (r.id === rid ? { ...r, ...patch } : r)));
  return (
    <div className="space-y-4">
      {rooms.length === 0 && <p className="rounded-lg bg-muted/50 px-4 py-5 text-sm text-muted-foreground">No rooms yet. Add each type of room, e.g. "Single room" or "Shared room (2 people)".</p>}
      {rooms.map((r, i) => (
        <div key={r.id} className="rounded-lg border">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2">
            <p className="text-[13px] font-medium text-foreground">
              <span className="tabular-nums text-muted-foreground">{i + 1}.</span> {r.name || "Unnamed room"}
            </p>
            <span className="flex items-center gap-0.5">
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2" disabled={i === 0} onClick={() => onChange(moveItem(rooms, i, i - 1))}><ArrowUp /> Up</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2" disabled={i === rooms.length - 1} onClick={() => onChange(moveItem(rooms, i, i + 1))}><ArrowDown /> Down</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => onChange(rooms.filter((x) => x.id !== r.id))}><Trash2 /> Remove room</Button>
            </span>
          </div>
          <div className="p-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Room name" id={`r-name-${r.id}`}><Input id={`r-name-${r.id}`} value={r.name} onChange={(e) => setRoom(r.id, { name: e.target.value })} className="h-10" /></Field>
              <Field label="Price per month (K)" id={`r-price-${r.id}`}><NumberInput id={`r-price-${r.id}`} step="1" min={0} value={r.price} onChange={(v) => setRoom(r.id, { price: v ?? 0 })} /></Field>
              <Field label="How many free" id={`r-av-${r.id}`}><NumberInput id={`r-av-${r.id}`} step="1" min={0} value={r.available} onChange={(v) => setRoom(r.id, { available: Math.max(0, Math.floor(v ?? 0)) })} /></Field>
              <Field
                label="Available from"
                id={`r-from-${r.id}`}
                hint={<>{availableFromLabel(r.availableFrom)}{r.availableFrom && <>{" · "}<button type="button" className={cn(textLink, "text-xs underline")} onClick={() => setRoom(r.id, { availableFrom: "" })}>Available now</button></>}</>}
              >
                <Input id={`r-from-${r.id}`} type="date" value={r.availableFrom} onChange={(e) => setRoom(r.id, { availableFrom: e.target.value })} className="h-10" />
              </Field>
            </div>
            <div className="mt-5">
              <p className="mb-2 text-[13px] font-medium text-foreground">Photos of this room</p>
              <PhotosEditor compact photos={r.photos} onChange={(v) => setRoom(r.id, { photos: v })} />
            </div>
          </div>
        </div>
      ))}
      <ActionButton type="button" variant="outline" onClick={() => onChange([...rooms, { id: newId("room"), name: "", price: 0, available: 1, availableFrom: "", photos: [] }])}><Plus /> Add room type</ActionButton>
    </div>
  );
}

function Chips({ items, onChange, placeholder, suggestions, label }: { items: string[]; onChange: (v: string[]) => void; placeholder: string; suggestions: string[]; label: string }) {
  const [v, setV] = useState("");
  const add = (x: string) => { const t = x.trim(); if (t && !items.some((i) => i.toLowerCase() === t.toLowerCase())) onChange([...items, t]); };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {items.length === 0 && <span className="text-sm text-muted-foreground">None yet.</span>}
        {items.map((i) => (
          <button
            type="button"
            key={i}
            onClick={() => onChange(items.filter((x) => x !== i))}
            title="Remove"
            className={cn("inline-flex h-7 items-center gap-1 rounded-full bg-muted pl-3 pr-2 text-sm text-foreground ring-1 ring-inset ring-foreground/10 transition-colors hover:bg-muted/60", focusRing)}
          >
            {i} <X className="size-3.5 text-muted-foreground" aria-label="remove" />
          </button>
        ))}
      </div>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(v); setV(""); }}>
        <Input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} aria-label={`Add ${label.toLowerCase()}`} className="h-10" />
        <ActionButton type="submit" variant="outline" className="h-10">Add</ActionButton>
      </form>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {suggestions.filter((s) => !items.includes(s)).map((s) => (
          <button type="button" key={s} onClick={() => add(s)} className={cn("h-6 rounded-full border border-dashed px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted hover:text-foreground", focusRing)}>+ {s}</button>
        ))}
      </div>
    </div>
  );
}

function Details({ d, set }: { d: Listing; set: SetFn }) {
  return (
    <div className="space-y-6">
      <div><h3 className="mb-2 text-[13px] font-medium text-foreground">Amenities</h3><Chips label="Amenities" items={d.amenities} onChange={(v) => set("amenities", v)} placeholder="e.g. Backup power" suggestions={suggestedAmenities} /></div>
      <div className="border-t pt-6"><h3 className="mb-2 text-[13px] font-medium text-foreground">House rules</h3><Chips label="House rules" items={d.rules} onChange={(v) => set("rules", v)} placeholder="e.g. Quiet after 22:00" suggestions={suggestedRules} /></div>
    </div>
  );
}

function Campuses({ d, set, uniDb }: { d: Listing; set: SetFn; uniDb: UniversityDb }) {
  const [q, setQ] = useState("");
  const can = useCan();
  const hasMap = isValidLatLng({ lat: d.lat ?? NaN, lng: d.lng ?? NaN });
  const linked = new Map(d.campuses.map((c) => [c.campusId, c]));
  const toggle = (campusId: string, on: boolean) => {
    const c = uniDb.campuses.find((x) => x.id === campusId)!;
    const dist = computedDistance(d, c);
    set("campuses", on ? [...d.campuses, { campusId, distanceKm: dist ?? 0, manual: dist === null }] : d.campuses.filter((x) => x.campusId !== campusId));
  };
  const setDist = (campusId: string, v: number | null, manual: boolean) =>
    set("campuses", d.campuses.map((x) => (x.campusId === campusId ? { ...x, distanceKm: v ?? 0, manual } : x)));
  const needle = q.trim().toLowerCase();
  const groups = uniDb.universities
    .map((u) => ({ u, campuses: uniDb.campuses.filter((c) => c.universityId === u.id && (!needle || `${u.name} ${u.short} ${c.name} ${c.city}`.toLowerCase().includes(needle))) }))
    .filter((g) => g.campuses.length)
    // Same city first, then by name.
    .sort((a, b) => Number(b.campuses.some((c) => c.city === d.city)) - Number(a.campuses.some((c) => c.city === d.city)) || a.u.name.localeCompare(b.u.name));
  const orphans = d.campuses.filter((c) => !uniDb.campuses.some((x) => x.id === c.campusId));

  return (
    <div className="space-y-4">
      {!hasMap && <Notice tone="warning" icon={MapPin} className="p-3">Add the map location first and distances are worked out for you. Until then, type them in.</Notice>}
      <p className="text-xs text-pretty text-muted-foreground">Distances are straight-line ("as the crow flies"). Type over one to set your own, e.g. the walking distance.</p>
      <SearchInput value={q} onChange={setQ} placeholder="Find a university or campus" label="Find a campus" />
      {orphans.length > 0 && (
        <Notice
          tone="danger"
          icon={AlertTriangle}
          className="p-3"
          action={<ActionButton type="button" size="sm" variant="outline" onClick={() => set("campuses", d.campuses.filter((c) => !orphans.includes(c)))}>Remove</ActionButton>}
        >
          {orphans.length} linked campus{orphans.length === 1 ? " was" : "es were"} deleted.
        </Notice>
      )}
      <div className="space-y-5">
        {groups.map(({ u, campuses }) => (
          <div key={u.id}>
            <h3 className="mb-1.5 text-[13px] font-semibold text-foreground">{u.name} <span className="font-normal text-muted-foreground">({u.short})</span></h3>
            <ul className="divide-y rounded-lg border">
              {campuses.map((c) => {
                const lc = linked.get(c.id);
                const auto = computedDistance(d, c);
                return (
                  <li key={c.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 transition-colors", lc ? "bg-muted/40" : "hover:bg-muted/40")}>
                    <label className="flex min-w-48 flex-1 cursor-pointer items-center gap-2.5 text-sm text-foreground">
                      <Checkbox checked={!!lc} onCheckedChange={(on) => toggle(c.id, on === true)} />
                      <span className={cn(lc && "font-medium")}>{c.name}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">· {c.city}{!lc && auto !== null ? ` · ${auto} km` : ""}</span>
                    </label>
                    {lc && (
                      <span className="flex flex-wrap items-center gap-2 text-sm text-foreground">
                        <NumberInput step="0.1" min={0} value={lc.manual || auto === null ? lc.distanceKm : auto} onChange={(v) => setDist(c.id, v, true)} className="h-8 w-20" ariaLabel={`Distance to ${c.name} in km`} />
                        km
                        {lc.manual && auto !== null && <button type="button" className={cn(textLink, "text-xs underline")} onClick={() => setDist(c.id, auto, false)}>Use map ({auto} km)</button>}
                        {!lc.manual && <span className="text-xs text-muted-foreground">from the map</span>}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {groups.length === 0 && <p className="rounded-lg bg-muted/50 px-4 py-5 text-sm text-muted-foreground">No campuses match.</p>}
      </div>
      {can("universities") && <p className="text-xs text-muted-foreground">Campus missing? <Link to="/admin/universities" className={cn(textLink, "underline")}>Add it under Universities</Link>.</p>}
    </div>
  );
}

/** Read-only: roughly what students see. */
function Preview({ l, uniDb, landlordDb }: { l: Listing; uniDb: UniversityDb; landlordDb: LandlordDb }) {
  const cover = coverPhoto(l);
  const others = l.photos.filter((p) => p.id !== cover?.id);
  const landlord = landlordById(landlordDb, l.landlordId);
  const range = priceRange(l);
  const campuses = [...l.campuses].sort((a, b) => a.distanceKm - b.distanceKm);
  return (
    <section className={cn(cardCls, "overflow-hidden")} aria-label="Preview">
      <p className="flex items-center gap-1.5 border-b bg-muted/50 px-5 py-2.5 text-xs font-medium text-muted-foreground"><Eye className="size-3.5" aria-hidden /> Preview: what students see</p>
      {cover ? <img src={cover.src} alt={cover.alt} className="aspect-[16/7] w-full object-cover" /> : <div className="flex aspect-[16/7] items-center justify-center bg-muted text-sm text-muted-foreground">No photos yet</div>}
      {others.length > 0 && <div className="flex gap-2 overflow-x-auto p-2">{others.map((p) => <img key={p.id} src={p.src} alt={p.alt} className="h-20 w-28 shrink-0 rounded-lg object-cover" />)}</div>}
      <div className="space-y-6 p-5 md:p-6">
        <div>
          <h2 className="text-[22px] font-medium leading-tight tracking-[-0.03em] text-foreground">{l.title || "Untitled listing"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{l.homeType} · {genderLabel[l.gender]} · {l.area}, {l.city}</p>
          {range && <p className="mt-2 font-medium tabular-nums text-foreground">From K{range.min.toLocaleString()} / month</p>}
          {campuses.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-sm text-foreground">{campuses.map((c) => <li key={c.campusId} className="tabular-nums">{c.distanceKm} km from {campusLabel(uniDb, c.campusId)} campus</li>)}</ul>
          )}
          {landlord && <p className="mt-3 text-sm text-foreground">Hosted by {landlord.name.split(" ")[0]} {landlord.verification === "verified" && landlord.active && <VerifiedBadge className="ml-1 text-sm" />}</p>}
        </div>
        {l.description && <p className="whitespace-pre-wrap text-sm text-foreground">{l.description}</p>}
        <div>
          <h3 className="mb-2 text-[15px] font-semibold text-foreground">Rooms</h3>
          {l.rooms.length === 0 ? <p className="text-sm text-muted-foreground">No rooms yet.</p> : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {l.rooms.map((r) => (
                <li key={r.id} className="rounded-lg border p-3">
                  {r.photos[0] && <img src={r.photos[0].src} alt={r.photos[0].alt} className="mb-2.5 aspect-video w-full rounded-md object-cover" />}
                  <p className="font-medium text-foreground">{r.name || "Unnamed room"}</p>
                  <p className="text-sm tabular-nums text-foreground">K{r.price.toLocaleString()} / month</p>
                  <p className="text-xs text-muted-foreground">{r.available === 0 ? "Fully booked" : `${r.available} free`} · {availableFromLabel(r.availableFrom)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><h3 className="mb-1.5 text-[15px] font-semibold text-foreground">What's included</h3><ul className="list-disc space-y-0.5 pl-5 text-sm text-foreground">{l.amenities.map((a) => <li key={a}>{a}</li>)}</ul></div>
          <div><h3 className="mb-1.5 text-[15px] font-semibold text-foreground">House rules</h3><ul className="list-disc space-y-0.5 pl-5 text-sm text-foreground">{l.rules.map((a) => <li key={a}>{a}</li>)}</ul></div>
        </div>
      </div>
    </section>
  );
}

function ReasonDialog({ to, onClose, onConfirm }: { to: ListingStatus; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{to === "hidden" ? "Hide this listing?" : "Move back to draft?"}</DialogTitle>
          <DialogDescription>Students won't see it until it goes live again.</DialogDescription>
        </DialogHeader>
        <Field label="Reason" id="st-reason">
          <Textarea id="st-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Fully booked until January" />
        </Field>
        <DialogFooter className="gap-2 border-t pt-4">
          <ActionButton variant="outline" onClick={onClose}>Cancel</ActionButton>
          <ActionButton disabled={!reason.trim()} onClick={() => { onConfirm(reason.trim()); onClose(); }}>{to === "hidden" ? "Hide" : "Move to draft"}</ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
