// Task windows for universities: add or edit a university (name, short name, logo), add or edit a
// campus (with its map location), and delete a campus. Each is a ResponsiveModal: wide and side by
// side on desktop, a bottom drawer on phones.
import {
  AlertTriangle,
  ExternalLink,
  GraduationCap,
  ImagePlus,
  MapPin,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  dangerButton,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
} from "@/components/admin-overlay";
import {
  FieldLabel,
  FileButton,
  NumberText,
  ReasonField,
  RoundIcon,
  TextField,
} from "@/components/admin-listings-kit";
import { UniLogo } from "@/components/admin-universities-drawer";
import { pillSoft, ring } from "@/components/admin-users-kit";
import { listingsUsingCampus, unlinkCampus, useListingDb } from "@/lib/admin-listings";
import {
  createCampus,
  createUniversity,
  deleteCampus,
  googleMapsUrl,
  isValidLatLng,
  osmEmbedUrl,
  updateCampus,
  uploadLogo,
  updateUniversity,
  useUniversityDb,
  type AdminUniversity,
  type Campus,
} from "@/lib/admin-universities";
import { cn } from "@/lib/utils";

export type UniversityTask =
  | { kind: "add" }
  | { kind: "edit"; id: string }
  | { kind: "campus"; universityId: string; campusId: string | null }
  | { kind: "delete-campus"; campusId: string };

export function UniversityTasks({
  task,
  onClose,
  onCreated,
}: {
  task: UniversityTask | null;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const db = useUniversityDb();
  const [last, setLast] = useState<UniversityTask | null>(task);
  if (task && task !== last) setLast(task);
  const t = task ?? last;
  const open = task !== null;
  const onOpenChange = (o: boolean) => {
    if (!o) onClose();
  };
  if (!t) return null;
  const key = JSON.stringify(t);
  if (t.kind === "add")
    return (
      <UniversityModal key={key} open={open} onOpenChange={onOpenChange} onCreated={onCreated} />
    );
  if (t.kind === "edit") {
    const u = db.universities.find((x) => x.id === t.id);
    return u ? (
      <UniversityModal
        key={key}
        u={u}
        open={open}
        onOpenChange={onOpenChange}
        onCreated={onCreated}
      />
    ) : null;
  }
  if (t.kind === "campus") {
    const c = t.campusId ? (db.campuses.find((x) => x.id === t.campusId) ?? null) : null;
    return (
      <CampusModal
        key={key}
        universityId={t.universityId}
        campus={c}
        open={open}
        onOpenChange={onOpenChange}
      />
    );
  }
  const c = db.campuses.find((x) => x.id === t.campusId);
  return c ? (
    <DeleteCampusModal key={key} campus={c} open={open} onOpenChange={onOpenChange} />
  ) : null;
}

/* ── Add or edit a university ── */

function UniversityModal({
  u,
  open,
  onOpenChange,
  onCreated,
}: {
  u?: AdminUniversity;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: (id: string) => void;
}) {
  const [name, setName] = useState(u?.name ?? "");
  const [short, setShort] = useState(u?.short ?? "");
  const [logo, setLogo] = useState(u?.logo ?? "");
  const [warn, setWarn] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const dirty = !u || name !== u.name || short !== u.short || logo !== u.logo;
  const formId = "university-form";
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !short.trim()) return setError("Add the full name and a short name.");
    setBusy(true);
    try {
      if (u) {
        await updateUniversity(u.id, { name, short, logo });
        toast.success("Saved");
        onOpenChange(false);
        return;
      }
      const id = await createUniversity({ name, short, logo });
      toast.success(`Added ${name.trim()}. Now add its campuses.`);
      onOpenChange(false);
      onCreated(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const upload = async (f: File) => {
    setWarn("");
    setUploading(true);
    try {
      setLogo(await uploadLogo(f));
    } catch (err) {
      setWarn(err instanceof Error ? err.message : "Couldn't upload that image.");
    } finally {
      setUploading(false);
    }
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      icon={<RoundIcon icon={u ? Pencil : GraduationCap} size="lg" />}
      title={u ? `Edit ${u.short}` : "Add a university"}
      description={
        u ? "Changes go in the log." : "Then add its campuses, so listings can link to them."
      }
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={!dirty || busy || uploading}
            className={primaryButton}
          >
            {u ? "Save details" : "Add university"}
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className="grid gap-6 md:grid-cols-2 md:gap-x-10"
      >
        <div className="space-y-5">
          <TextField
            id="u-name"
            label="Full name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="e.g. University of Zambia"
            autoComplete="off"
          />
          <TextField
            id="u-short"
            label="Short name"
            value={short}
            onChange={(e) => {
              setShort(e.target.value);
              setError("");
            }}
            placeholder="e.g. UNZA"
            autoComplete="off"
          />
        </div>
        <div>
          <FieldLabel htmlFor="u-logo" hint="Optional">
            Logo
          </FieldLabel>
          <div className="flex items-start gap-4">
            <UniLogo u={{ logo, short: short || "?" }} className="size-20" />
            <div className="min-w-0 flex-1 space-y-2">
              <FileButton
                onFiles={(f) => {
                  if (f[0]) void upload(f[0]);
                }}
                className={cn(pillSoft, "w-full")}
              >
                <ImagePlus className="size-4" aria-hidden />{" "}
                {uploading ? "Uploading..." : "Upload a logo"}
              </FileButton>
              <p className="text-[13px] text-muted-foreground">
                JPG, PNG, WebP or GIF, up to 2 MB. SVG logos are not supported.
              </p>
              <input
                id="u-logo"
                value={logo}
                onChange={(e) => setLogo(e.target.value.trim())}
                placeholder="Or paste an image link"
                className="block h-11 w-full rounded-full border border-transparent bg-muted px-4 text-sm outline-none transition-[background-color,border-color] duration-150 placeholder:text-muted-foreground/80 focus:border-foreground/20 focus:bg-background md:h-10"
              />
              {logo && (
                <button
                  type="button"
                  onClick={() => setLogo("")}
                  className={cn(
                    "min-h-11 rounded-full px-1 text-[13px] font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground md:min-h-8",
                    ring,
                  )}
                >
                  Remove logo
                </button>
              )}
            </div>
          </div>
          {warn && (
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm dark:bg-amber-500/10">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {warn}
            </p>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive md:col-span-2">
            {error}
          </p>
        )}
      </form>
    </ResponsiveModal>
  );
}

/* ── Add or edit a campus ── */

function CampusModal({
  universityId,
  campus,
  open,
  onOpenChange,
}: {
  universityId: string;
  campus: Campus | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const u = useUniversityDb().universities.find((x) => x.id === universityId);
  const [name, setName] = useState(campus?.name ?? "");
  const [city, setCity] = useState(campus?.city ?? "");
  const [lat, setLat] = useState<number | null>(campus?.lat ?? null);
  const [lng, setLng] = useState<number | null>(campus?.lng ?? null);
  const [error, setError] = useState("");
  const point = { lat: lat ?? NaN, lng: lng ?? NaN };
  const valid = isValidLatLng(point);
  const formId = "campus-form";
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim()) return setError("Add the campus name and city.");
    if (!valid)
      return setError("Add a valid map location: latitude -90 to 90, longitude -180 to 180.");
    setBusy(true);
    try {
      if (campus) await updateCampus(campus.id, { name, city, ...point });
      else await createCampus(universityId, { name, city, ...point });
      toast.success(campus ? "Campus saved" : `Added campus ${name.trim()}`);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<RoundIcon icon={MapPin} size="lg" />}
      title={campus ? `Edit ${campus.name}` : `Add a campus${u ? ` to ${u.short}` : ""}`}
      description="The map location is used to work out how far each listing is."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} disabled={busy} className={primaryButton}>
            {campus ? "Save campus" : "Add campus"}
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className="grid gap-6 md:grid-cols-2 md:gap-x-10"
      >
        <div className="space-y-5">
          <TextField
            id="c-name"
            label="Campus name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="e.g. Ridgeway"
            autoComplete="off"
          />
          <TextField
            id="c-city"
            label="City"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setError("");
            }}
            placeholder="e.g. Lusaka"
            autoComplete="off"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor="c-lat">Latitude</FieldLabel>
              <NumberText
                id="c-lat"
                value={lat}
                onChange={(v) => {
                  setLat(v);
                  setError("");
                }}
                placeholder="-15.3925"
              />
            </div>
            <div>
              <FieldLabel htmlFor="c-lng">Longitude</FieldLabel>
              <NumberText
                id="c-lng"
                value={lng}
                onChange={(v) => {
                  setLng(v);
                  setError("");
                }}
                placeholder="28.3283"
              />
            </div>
          </div>
          <p className="text-pretty text-[13px] text-muted-foreground">
            In Google Maps, right-click the campus gate and click the numbers at the top to copy
            them.
          </p>
        </div>
        <div>
          {valid ? (
            <div className="space-y-2">
              <iframe
                title="Campus on the map"
                src={osmEmbedUrl(point)}
                className="h-56 w-full rounded-2xl border md:h-72"
                loading="lazy"
              />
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
            <div className="flex h-full min-h-40 items-center justify-center gap-2 rounded-2xl bg-muted/60 px-4 text-center text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0" aria-hidden />{" "}
              {lat !== null || lng !== null
                ? "Enter a valid latitude and longitude to see the map."
                : "The map shows here once you add the location."}
            </div>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive md:col-span-2">
            {error}
          </p>
        )}
      </form>
    </ResponsiveModal>
  );
}

/* ── Delete a campus ── */

function DeleteCampusModal({
  campus,
  open,
  onOpenChange,
}: {
  campus: Campus;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const used = listingsUsingCampus(useListingDb(), campus.id).map((l) => l.title);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const formId = "delete-campus-form";
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (used.length > 0 && !reason.trim())
      return setError("Add a reason. Listings change too, so the team needs to know why.");
    setBusy(true);
    try {
      await deleteCampus(campus.id, reason.trim() || null);
      const n = used.length ? unlinkCampus(campus.id, campus.name, reason.trim() || null) : 0;
      toast.success(
        n
          ? `Deleted ${campus.name} and unlinked it from ${n} listing${n === 1 ? "" : "s"}`
          : `Deleted ${campus.name}`,
      );
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      icon={<RoundIcon icon={Trash2} size="lg" tone="bg-destructive/10 text-destructive" />}
      title={`Delete ${campus.name}?`}
      description={
        used.length === 0
          ? "No listings use this campus."
          : `${used.length} listing${used.length === 1 ? " uses" : "s use"} this campus. Deleting it unlinks it from ${used.length === 1 ? "that listing" : "them"}.`
      }
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} disabled={busy} className={dangerButton}>
            {used.length ? "Unlink and delete" : "Delete campus"}
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className={cn("grid gap-6", used.length > 0 && "md:grid-cols-2 md:gap-x-10")}
      >
        {used.length > 0 && (
          <div className="rounded-2xl bg-muted/60 p-4">
            <p className="text-sm font-semibold">Listings that lose this campus</p>
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
              {used.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="mt-3 text-pretty text-[13px] text-muted-foreground">
              A live listing with no campus left needs a new one before it can go live again.
            </p>
          </div>
        )}
        <ReasonField
          id="del-reason"
          value={reason}
          onChange={(v) => {
            setReason(v);
            setError("");
          }}
          optional={used.length === 0}
          suggestions={["Campus closed", "Added by mistake", "Merged into another campus"]}
          placeholder="e.g. Campus closed, merged into Great East Road"
          error={error}
        />
      </form>
    </ResponsiveModal>
  );
}
