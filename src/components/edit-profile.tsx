// Edit name, phone and university for the signed-in student (saved to their profile).
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { UniversityPicker } from "@/components/university-picker";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { updateProfile } from "@/lib/auth";
import type { PlusUser } from "@/lib/plus";
import { joinName, splitName } from "@/lib/signin";
import { useUniversities } from "@/lib/universities";

const field =
  "mt-2 h-12 w-full rounded-md border-2 bg-background px-4 text-base font-normal outline-none transition-colors duration-150 ease-out focus:border-foreground";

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
        <DialogContent className="max-w-sm">
          <div>
            <DialogTitle className="text-lg font-semibold">Edit your details</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-muted-foreground">
              Your name is shared with landlords you message.
            </DialogDescription>
          </div>
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-semibold">
                First name
                <input
                  required
                  autoComplete="given-name"
                  value={first}
                  onChange={(event) => setFirst(event.target.value)}
                  className={field}
                />
              </label>
              <label className="block text-sm font-semibold">
                Last name
                <input
                  autoComplete="family-name"
                  value={last}
                  onChange={(event) => setLast(event.target.value)}
                  className={field}
                />
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Phone <span className="font-normal text-muted-foreground">(optional)</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className={field}
              />
            </label>
            {(list.length > 0 || uniId) && (
              <div className="text-sm font-semibold">
                University <span className="font-normal text-muted-foreground">(optional)</span>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="h-12 min-w-0 flex-1 truncate rounded-md border-2 bg-background px-4 text-left text-base font-normal outline-none transition-colors duration-150 ease-out hover:bg-muted focus-visible:border-foreground"
                  >
                    {uniName ?? (
                      <span className="text-muted-foreground">Choose your university</span>
                    )}
                  </button>
                  {uniId && (
                    <button
                      type="button"
                      onClick={() => setUniId(null)}
                      className="rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || !first.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-foreground px-5 py-3.5 text-base font-semibold text-background outline-none transition-[scale,opacity] duration-150 ease-out hover:bg-foreground/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.98] disabled:opacity-60"
            >
              {busy && <Loader2 className="size-5 animate-spin" />} Save
            </button>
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
