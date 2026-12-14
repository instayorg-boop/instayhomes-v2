// Shared short summary; full terms are available on /money-back.
import { CheckCircle2, ShieldCheck, X } from "@/components/icons";
import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";

// Centred modal, 568px at most; a bottom sheet under 640px. The close button moves to the top left.
const modal =
  "flex max-h-[min(85dvh,780px)] max-w-[568px] flex-col gap-0 overflow-hidden p-0 shadow-xl sm:rounded-2xl max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[92dvh] max-sm:translate-y-0 max-sm:rounded-t-2xl [&>button:last-child]:left-3 [&>button:last-child]:right-auto [&>button:last-child]:top-3 [&>button:last-child]:rounded-full [&>button:last-child]:p-2";

const protectionPerks = [
  [
    "Landlords checked before they list",
    "We check each landlord's NRC and proof they own or manage the home, and review the photos, before it goes live.",
  ],
  [
    "Check the latest rent and deposit",
    "Landlords set rent and deposits, and these can change over time. Confirm the current amount before paying and report a listing if its price is wrong.",
  ],
  [
    "We act on every report",
    "We review reports and act on dishonest listings. A routine price update or a change made after you contacted a landlord does not automatically qualify for a Plus refund. We review claims where the listing was materially misleading when you contacted them.",
  ],
] as const;

export const protectionBadgeImage =
  "https://ailsausnebzlvikttqkh.supabase.co/storage/v1/object/public/companyPics/Mint%20Green%20Shield%20Checkmark%20Badge.png";

export function ProtectionPerks() {
  return (
    <ul className="divide-y">
      {protectionPerks.map(([title, body]) => (
        <li key={title} className="flex gap-3 py-3 first:pt-0 last:pb-0">
          <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-emerald-600" />
          <div className="min-w-0">
            <p className="font-medium">{title}</p>
            <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A "Covered by our Money-back Promise" link that opens the details in place. */
export function TenantProtectionLink({
  className = "",
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children ?? (
          <>
            <ShieldCheck className="size-4" /> Covered by our Money-back Promise
          </>
        )}
      </button>
      <TenantProtectionSheet open={open} onOpenChange={setOpen} />
    </>
  );
}

export function TenantProtectionSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const description =
    "What happens if a home you contacted is fake, already taken or materially different from its listing.";
  const body = (
    <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3 rounded-xl border bg-card p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted">
          <img src={protectionBadgeImage} alt="" className="size-8 object-contain" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold">
            Money back if it&apos;s fake, taken or materially misrepresented
          </p>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
            If a home you contacted is fake, already taken or materially different from its listing,
            tell us within your 30 days. For price differences, include the amount listed and what
            the landlord quoted. Routine price updates, or changes made afterwards, do not
            automatically qualify; we review whether the listing was materially misleading when you
            contacted them. This promise comes with Self-service and Assisted. If we confirm a
            covered issue, choose a refund of your Plus payment or 30 free days.
          </p>
        </div>
      </div>
      <ProtectionPerks />
      <Link
        to="/money-back"
        className="mt-4 inline-flex min-h-10 items-center font-medium text-primary underline-offset-4 hover:underline"
      >
        Read the full Money-back Promise
      </Link>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[92dvh] overflow-hidden rounded-t-2xl">
          <div className="relative flex min-h-14 shrink-0 items-center justify-center border-b px-14">
            <button
              type="button"
              aria-label="Close"
              onClick={() => onOpenChange(false)}
              className="absolute left-3 rounded-full p-2 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <DrawerTitle className="font-sans text-sm font-semibold leading-5 tracking-normal">
              Money-back Promise
            </DrawerTitle>
            <DrawerDescription className="sr-only">{description}</DrawerDescription>
          </div>
          {body}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={modal}>
        <div className="flex min-h-14 shrink-0 items-center justify-center border-b px-14">
          <DialogTitle className="font-sans text-sm font-semibold leading-5 tracking-normal">
            Money-back Promise
          </DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
        </div>
        {body}
      </DialogContent>
    </Dialog>
  );
}
