// Task windows for landlords: add or edit contact details, record verification checks, and
// deactivate or reactivate. Each is a ResponsiveModal: a centred window on desktop, a bottom drawer
// on phones. The Landlords page renders one <LandlordTasks> and every button opens a task in it.
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  RotateCcw,
  UserPlus,
  UserRoundPen,
} from "@/components/admin-icons";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AdminDeleteConfirmation } from "@/components/admin-delete-confirmation";
import {
  dangerButton,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
} from "@/components/admin-overlay";
import {
  FieldLabel,
  ReasonField,
  RoundIcon,
  TextField,
  ToggleCard,
} from "@/components/admin-listings-kit";
import { OptionPills } from "@/components/admin-users-kit";
import {
  checkLabel,
  createLandlord,
  landlordById,
  setLandlordActive,
  setVerification,
  updateLandlord,
  useLandlordDb,
  verificationLabel,
  verificationMissing,
  type Landlord,
  type LandlordInput,
  type Verification,
  type VerificationChecks,
} from "@/lib/admin-landlords";
import { hideListingsOfLandlord, listingsOfLandlord, useListingDb } from "@/lib/admin-listings";
import { fmtDate } from "@/lib/admin-users";
import { IMAGE_ACCEPT, uploadImage } from "@/lib/db/uploads";
import { cn } from "@/lib/utils";

export type LandlordTask =
  | { kind: "add" }
  | { kind: "edit" | "verify" | "active"; id: string }
  | { kind: "delete"; id: string; name: string };

export function LandlordTasks({
  task,
  onClose,
  onCreated,
  onDeleted,
}: {
  task: LandlordTask | null;
  onClose: () => void;
  onCreated: (id: string) => void;
  onDeleted: () => void;
}) {
  const db = useLandlordDb();
  const [last, setLast] = useState<LandlordTask | null>(task);
  if (task && task !== last) setLast(task);
  const t = task ?? last;
  const open = task !== null;
  const onOpenChange = (o: boolean) => {
    if (!o) onClose();
  };
  if (!t) return null;
  const key = JSON.stringify(t);
  if (t.kind === "add")
    return <ContactModal key={key} open={open} onOpenChange={onOpenChange} onCreated={onCreated} />;
  const l = landlordById(db, t.id);
  if (!l) return null;
  if (t.kind === "edit")
    return (
      <ContactModal key={key} l={l} open={open} onOpenChange={onOpenChange} onCreated={onCreated} />
    );
  if (t.kind === "delete")
    return (
      <AdminDeleteConfirmation
        targetType="landlord"
        targetId={l.id}
        targetLabel={t.name}
        open={open}
        onOpenChange={onOpenChange}
        onDeleted={() => {
          onClose();
          onDeleted();
        }}
      />
    );
  if (t.kind === "verify")
    return <VerifyModal key={key} l={l} open={open} onOpenChange={onOpenChange} />;
  return <ActiveModal key={key} l={l} open={open} onOpenChange={onOpenChange} />;
}

/* ── Add or edit contact details ── */

type WaMode = "same" | "other" | "none";

function ContactModal({
  l,
  open,
  onOpenChange,
  onCreated,
}: {
  l?: Landlord;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: (id: string) => void;
}) {
  const [v, setV] = useState<LandlordInput>({
    name: l?.name ?? "",
    phone: l?.phone ?? "",
    whatsapp: l?.whatsapp ?? "",
    email: l?.email ?? "",
    photo: l?.photo ?? "",
  });
  const [uploading, setUploading] = useState(false);
  const [wa, setWa] = useState<WaMode>(
    !l || (l.whatsapp && l.whatsapp === l.phone) ? "same" : l.whatsapp ? "other" : "none",
  );
  const [error, setError] = useState("");
  const input: LandlordInput = {
    ...v,
    whatsapp: wa === "same" ? v.phone : wa === "none" ? "" : v.whatsapp,
  };
  const dirty =
    !l || (Object.keys(input) as (keyof LandlordInput)[]).some((k) => input[k].trim() !== l[k]);
  const set = (k: keyof LandlordInput) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setV((p) => ({ ...p, [k]: e.target.value }));
    setError("");
  };
  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const photo = await uploadImage(file, "photo", { kind: "landlord" });
      setV((p) => ({ ...p, photo }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not upload the photo.");
    } finally {
      setUploading(false);
    }
  };
  const formId = "landlord-contact-form";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.name.trim() || !input.phone.trim())
      return setError("Add their name and a phone number.");
    if (wa === "other" && !input.whatsapp.trim())
      return setError("Add the WhatsApp number, or pick another option.");
    if (l) {
      updateLandlord(l.id, input);
      toast.success("Contact details saved");
      onOpenChange(false);
      return;
    }
    const id = createLandlord(input);
    toast.success(`Added ${input.name.trim()}. Now record what you've checked.`);
    onOpenChange(false);
    onCreated(id);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      icon={<RoundIcon size="lg" icon={l ? UserRoundPen : UserPlus} />}
      title={l ? `Edit ${l.name}'s contact details` : "Add a landlord"}
      description={
        l
          ? "Changes go in the log."
          : "Their contact details first. You can record checks straight after."
      }
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={!dirty || uploading}
            className={primaryButton}
          >
            {l ? "Save details" : "Add landlord"}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="space-y-4">
        <div className="space-y-4">
          <div>
            <FieldLabel hint="Optional">Photo</FieldLabel>
            <div className="flex items-center gap-3">
              {v.photo ? (
                <img src={v.photo} alt="" className="size-14 shrink-0 rounded-full object-cover" />
              ) : (
                <RoundIcon size="lg" icon={UserRoundPen} />
              )}
              <label
                className={cn(
                  secondaryButton,
                  "cursor-pointer focus-within:ring-2",
                  uploading && "pointer-events-none opacity-60",
                )}
              >
                {uploading ? "Uploading…" : v.photo ? "Change photo" : "Add photo"}
                <input
                  type="file"
                  accept={IMAGE_ACCEPT}
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    void pickPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {v.photo && (
                <button
                  type="button"
                  onClick={() => setV((p) => ({ ...p, photo: "" }))}
                  className="text-[13px] text-muted-foreground underline underline-offset-4"
                >
                  Remove
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Shown to students on this landlord's listings.
            </p>
          </div>
          <TextField
            id="l-name"
            label="Full name"
            value={v.name}
            onChange={set("name")}
            autoComplete="off"
            placeholder="Full name"
          />
          <TextField
            id="l-phone"
            label="Phone for calls"
            type="tel"
            value={v.phone}
            onChange={set("phone")}
            autoComplete="off"
            placeholder="+260 97…"
          />
          <TextField
            id="l-email"
            label="Email"
            hint="Optional"
            type="email"
            value={v.email}
            onChange={set("email")}
            autoComplete="off"
          />
        </div>
        <div className="space-y-3">
          <OptionPills<WaMode>
            label="WhatsApp"
            value={wa}
            onChange={(m) => {
              setWa(m);
              setError("");
            }}
            options={[
              { value: "same", label: "Same number" },
              { value: "other", label: "Another number" },
              { value: "none", label: "Calls only" },
            ]}
          />
          {wa === "other" && (
            <TextField
              id="l-wa"
              label="WhatsApp number"
              type="tel"
              value={v.whatsapp}
              onChange={set("whatsapp")}
              autoComplete="off"
              placeholder="+260 96…"
            />
          )}
          <p className="text-pretty text-[13px] text-muted-foreground">
            {wa === "none"
              ? "Students will only see a Call button for this landlord."
              : "Students can message them on WhatsApp from the listing."}
          </p>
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

/* ── Verification ── */

function VerifyModal({
  l,
  open,
  onOpenChange,
}: {
  l: Landlord;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [checks, setChecks] = useState<VerificationChecks>(l.checks);
  const [status, setStatus] = useState<Verification>(l.verification);
  const [reason, setReason] = useState("");
  const missing = status === "verified" ? verificationMissing(checks) : [];
  const dirty = status !== l.verification || JSON.stringify(checks) !== JSON.stringify(l.checks);
  const save = () => {
    const problems = setVerification(l.id, status, checks, reason.trim() || null);
    if (problems.length) {
      toast.error(`Can't mark as verified yet: ${problems.join(", ")}`);
      return;
    }
    toast.success("Verification saved");
    onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<RoundIcon size="lg" icon={BadgeCheck} tone="bg-info/10 text-info" />}
      title={`Checks for ${l.name}`}
      description={
        'The site shows "Verified landlord" with a blue tick, and tells students we checked their NRC and proof they own or manage the home.'
      }
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!dirty || missing.length > 0}
            className={primaryButton}
          >
            Save checks
          </button>
        </>
      }
    >
      <div className="grid gap-5 md:grid-cols-2">
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">What you've checked</legend>
          <div className="space-y-2">
            {(Object.keys(checkLabel) as (keyof VerificationChecks)[]).map((k) => (
              <ToggleCard
                key={k}
                checked={checks[k]}
                onChange={(on) => setChecks((p) => ({ ...p, [k]: on }))}
                title={checkLabel[k]}
                sub={k === "visited" ? "Optional" : "Needed to verify"}
              />
            ))}
          </div>
          {l.verifiedAt && (
            <p className="mt-3 text-[13px] text-muted-foreground">
              Verified {fmtDate(l.verifiedAt)}
              {l.verifiedBy ? ` by ${l.verifiedBy}` : ""}.
            </p>
          )}
        </fieldset>
        <div className="space-y-4">
          <OptionPills<Verification>
            label="Status"
            value={status}
            onChange={setStatus}
            options={(["unverified", "pending", "verified"] as Verification[]).map((s) => ({
              value: s,
              label: verificationLabel[s],
            }))}
          />
          {missing.length > 0 && (
            <p role="alert" className="flex items-start gap-2 text-[13px] text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> Still to check:{" "}
              {missing.join(", ")}.
            </p>
          )}
          <TextField
            id="v-reason"
            label="Note for the log"
            hint="Optional"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Saw the title deed at the house"
            autoComplete="off"
          />
        </div>
      </div>
    </ResponsiveModal>
  );
}

/* ── Deactivate or reactivate ── */

function ActiveModal({
  l,
  open,
  onOpenChange,
}: {
  l: Landlord;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const live = listingsOfLandlord(useListingDb(), l.id).filter((x) => x.status === "live").length;
  const [reason, setReason] = useState("");
  const [hide, setHide] = useState(true);
  const [error, setError] = useState("");
  const deactivating = l.active;
  const formId = "landlord-active-form";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError("Add a reason. It goes in the log so the team knows why.");
    setLandlordActive(l.id, !deactivating, reason.trim());
    const n = deactivating && hide ? hideListingsOfLandlord(l.id, reason.trim()) : 0;
    toast.success(
      deactivating
        ? `Deactivated ${l.name}${n ? ` and hid ${n} listing${n === 1 ? "" : "s"}` : ""}`
        : `Reactivated ${l.name}`,
    );
    onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      icon={
        <RoundIcon
          size="lg"
          icon={deactivating ? Ban : RotateCcw}
          tone={deactivating ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}
        />
      }
      title={deactivating ? `Deactivate ${l.name}?` : `Reactivate ${l.name}?`}
      description={
        deactivating
          ? "They stay on record with their listings and history. You can reactivate them later."
          : "Their hidden listings stay hidden until you put them live again."
      }
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            className={deactivating ? dangerButton : primaryButton}
          >
            {deactivating ? "Deactivate" : "Reactivate"}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="space-y-4">
        {deactivating && live > 0 && (
          <div>
            <FieldLabel>Their listings</FieldLabel>
            <ToggleCard
              checked={hide}
              onChange={setHide}
              title={`Also hide their ${live} live listing${live === 1 ? "" : "s"}`}
              sub="Students won't find homes they can't take any more."
            />
          </div>
        )}
        <ReasonField
          id="a-reason"
          value={reason}
          onChange={(x) => {
            setReason(x);
            setError("");
          }}
          suggestions={
            deactivating
              ? ["Sold the house", "Not letting to students", "Couldn't be reached"]
              : ["Letting again"]
          }
          placeholder={deactivating ? "e.g. Sold the house" : "e.g. Letting again from January"}
          error={error}
        />
      </form>
    </ResponsiveModal>
  );
}
