// Task windows for landlords: add or edit contact details, record verification checks, and
// deactivate or reactivate. Each is a ResponsiveModal: wide and side by side on desktop, a bottom
// drawer on phones. The Landlords page renders one <LandlordTasks> and every button opens a task in it.
import { AlertTriangle, BadgeCheck, Ban, RotateCcw, UserPlus, UserRoundPen } from "lucide-react";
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
import { cn } from "@/lib/utils";

export type LandlordTask = { kind: "add" } | { kind: "edit" | "verify" | "active"; id: string };

export function LandlordTasks({
  task,
  onClose,
  onCreated,
}: {
  task: LandlordTask | null;
  onClose: () => void;
  onCreated: (id: string) => void;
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
  });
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
      icon={<RoundIcon icon={l ? UserRoundPen : UserPlus} size="lg" />}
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
          <button type="submit" form={formId} disabled={!dirty} className={primaryButton}>
            {l ? "Save details" : "Add landlord"}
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
            id="l-name"
            label="Full name"
            value={v.name}
            onChange={set("name")}
            autoComplete="off"
            placeholder="e.g. Grace Banda"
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
        <div className="space-y-5">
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
          <p role="alert" className="text-sm font-medium text-destructive md:col-span-2">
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
      icon={
        <RoundIcon
          icon={BadgeCheck}
          size="lg"
          tone="bg-sky-500/10 text-sky-700 dark:text-sky-300"
        />
      }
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
      <div className="grid gap-6 md:grid-cols-2 md:gap-x-10">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">What you've checked</legend>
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
        <div className="space-y-5">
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
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm dark:bg-red-500/10"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />{" "}
              Still to check: {missing.join(", ")}.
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
          icon={deactivating ? Ban : RotateCcw}
          size="lg"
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
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className={cn("grid gap-6", deactivating && live > 0 && "md:grid-cols-2 md:gap-x-10")}
      >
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
