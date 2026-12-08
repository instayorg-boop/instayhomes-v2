// Edit name, phone and university for the signed-in student (saved to their profile).
import { button, input } from "@/components/calm-ui";
import { useEffect, useState, type FormEvent } from "react";
import { UniversityPicker } from "@/components/university-picker";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { updateProfile } from "@/lib/auth";
import type { PlusUser } from "@/lib/plus";
import { joinName, splitName } from "@/lib/signin";
import { useUniversities } from "@/lib/universities";

const field = `${input} mt-1.5 font-normal`;
// Centred modal, 568px at most; a bottom sheet under 640px. The close button moves to the top left.
const modal =
  "flex max-h-[min(85dvh,780px)] max-w-[568px] flex-col gap-0 overflow-hidden p-0 shadow-xl sm:rounded-2xl max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[92dvh] max-sm:translate-y-0 max-sm:rounded-t-2xl [&>button:last-child]:left-3 [&>button:last-child]:right-auto [&>button:last-child]:top-3 [&>button:last-child]:rounded-full [&>button:last-child]:p-2";

export function EditProfileDialog({
  user,
  open,
  onOpenChange,
}: {
  user: PlusUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const list = useUniversities();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [phone, setPhone] = useState("");
  const [uniId, setUniId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Start from what's saved each time it opens.
  useEffect(() => {
    if (!open) return;
    const parts = splitName(user.name);
    setFirst(parts.first);
    setLast(parts.last);
    setPhone(user.phone);
    setUniId(user.universityId);
    setError(null);
    setBusy(false);
  }, [open, user.name, user.phone, user.universityId]);

  const uniName = uniId ? (list.find((u) => u.id === uniId)?.name ?? "Your university") : null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!first.trim() || busy) return;
    setBusy(true);
    setError(null);
    const { error: failure } = await updateProfile({
      name: joinName(first, last),
      phone,
      universityId: uniId,
    });
    setBusy(false);
    if (failure) {
      setError("We couldn't save your changes. Check your connection and try again.");
      return;
    }
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        {/* A form modal doesn't close on an outside click, so typing isn't lost. */}
        <DialogContent className={modal} onInteractOutside={(event) => event.preventDefault()}>
          <div className="flex min-h-14 shrink-0 items-center justify-center border-b px-14">
            <DialogTitle className="font-sans text-sm font-semibold leading-5 tracking-normal">
              Edit your details
            </DialogTitle>
          </div>
          <form onSubmit={(event) => void submit(event)} className="flex min-h-0 flex-col">
            <div className="space-y-4 overflow-y-auto overscroll-contain p-5">
              <DialogDescription>Your name is shared with landlords you message.</DialogDescription>
              <div className="grid grid-cols-2 gap-3">
                <label className="block font-medium">
                  First name
                  <input
                    required
                    autoComplete="given-name"
                    value={first}
                    onChange={(event) => setFirst(event.target.value)}
                    className={field}
                  />
                </label>
                <label className="block font-medium">
                  Last name
                  <input
                    autoComplete="family-name"
                    value={last}
                    onChange={(event) => setLast(event.target.value)}
                    className={field}
                  />
                </label>
              </div>
              <label className="block font-medium">
                Phone <span className="font-normal text-muted-foreground">(optional)</span>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+260 97 000 0000"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className={field}
                />
              </label>
              {(list.length > 0 || uniId) && (
                <div className="font-medium">
                  University <span className="font-normal text-muted-foreground">(optional)</span>
                  <div className="mt-1.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className={`${input} min-w-0 flex-1 truncate text-left font-normal`}
                    >
                      {uniName ?? (
                        <span className="text-muted-foreground">Choose your university</span>
                      )}
                    </button>
                    {uniId && (
                      <button type="button" onClick={() => setUniId(null)} className={button.ghost}>
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              )}
              {error && (
                <p role="alert" className="text-[13px] text-destructive">
                  {error}
                </p>
              )}
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={() => onOpenChange(false)} className={button.outline}>
                Cancel
              </button>
              <button type="submit" disabled={busy || !first.trim()} className={button.primary}>
                {busy ? "Saving" : "Save"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <UniversityPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        initialQuery=""
        onPick={(uni) => setUniId(uni.id)}
      />
    </>
  );
}
