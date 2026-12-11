import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Trash2 } from "@/components/admin-icons";
import { FieldLabel, RoundIcon } from "@/components/admin-listings-kit";
import {
  dangerButton,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
  softField,
} from "@/components/admin-overlay";
import { deleteListing } from "@/lib/admin-listings";
import { deleteLandlord } from "@/lib/admin-landlords";
import { requestAdminDeletionCode } from "@/lib/db/admin-deletion";
import { cn } from "@/lib/utils";

type TargetType = "listing" | "landlord";

export function AdminDeleteConfirmation({
  targetType,
  targetId,
  targetLabel,
  open,
  onOpenChange,
  onDeleted,
}: {
  targetType: TargetType;
  targetId: string;
  targetLabel: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
}) {
  const [challenge, setChallenge] = useState<{ id: string; sentTo: string } | null>(null);
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      setChallenge(null);
      setCode("");
      setConfirmation("");
      setBusy(false);
      setError("");
    }
  }, [open]);

  const sendCode = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await requestAdminDeletionCode({ targetType, targetId });
      setChallenge({ id: result.challengeId, sentTo: result.sentTo });
      setCode("");
      setConfirmation("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the confirmation code.");
    } finally {
      setBusy(false);
    }
  };

  const deleteTarget = async () => {
    if (!challenge || !/^\d{8}$/.test(code) || confirmation !== "DELETE") return;
    setBusy(true);
    setError("");
    try {
      if (targetType === "listing") await deleteListing(targetId, challenge.id, code, confirmation);
      else await deleteLandlord(targetId, challenge.id, code, confirmation);
      toast.success(`${targetLabel} permanently deleted`);
      onDeleted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete this item.");
    } finally {
      setBusy(false);
    }
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && busy) return;
    onOpenChange(next);
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={handleOpenChange}
      size="sm"
      icon={<RoundIcon icon={Trash2} size="lg" tone="bg-destructive/10 text-destructive" />}
      title={`Permanently delete ${targetLabel}?`}
      description="This cannot be undone. We will email an 8-digit code to the admin security mailbox before anything is removed."
      footer={
        <>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={busy}
            className={secondaryButton}
          >
            Cancel
          </button>
          {challenge ? (
            <button
              type="button"
              onClick={() => void deleteTarget()}
              disabled={busy || !/^\d{8}$/.test(code) || confirmation !== "DELETE"}
              className={dangerButton}
            >
              {busy ? "Deleting…" : "Delete permanently"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void sendCode()}
              disabled={busy}
              className={primaryButton}
            >
              {busy ? "Sending…" : "Email confirmation code"}
            </button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
          <p className="flex items-start gap-2 font-medium text-foreground">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            {targetType === "listing"
              ? "The listing and its rooms will be permanently removed. Its R2 photos will remain."
              : "A landlord can only be deleted after all their listings have been deleted."}
          </p>
          <p className="mt-2 text-muted-foreground">
            R2 photos will not be deleted and may remain publicly accessible. Legacy photos in
            Supabase Storage will still be removed when applicable.
          </p>
        </div>

        {challenge ? (
          <>
            <p className="text-sm text-muted-foreground">
              Code sent to <span className="font-medium text-foreground">{challenge.sentTo}</span>.
              It expires in 10 minutes and can only be used once.
            </p>
            <div>
              <FieldLabel htmlFor="admin-delete-code">8-digit email code</FieldLabel>
              <input
                id="admin-delete-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className={cn(softField, "mt-1")}
              />
            </div>
            <div>
              <FieldLabel htmlFor="admin-delete-confirmation">
                Type <span className="font-bold text-destructive">DELETE</span> to continue
              </FieldLabel>
              <input
                id="admin-delete-confirmation"
                type="text"
                autoComplete="off"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                className={cn(softField, "mt-1")}
              />
            </div>
            <button
              type="button"
              onClick={() => void sendCode()}
              disabled={busy}
              className="text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-50"
            >
              Send a new code
            </button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            No changes happen until the code is entered and you type DELETE.
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </ResponsiveModal>
  );
}
