// Money-back Promise: the wording lives here once. The home page shows it as a section; every other
// page opens it in a bottom sheet (phones) or window (desktop) so nobody has to leave what they're doing.
import { CheckCircle2, ShieldCheck, X } from "@/components/icons";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import protectionPhoto from "@/assets/protection-student.webp";

// Centred modal, 568px at most; a bottom sheet under 640px. The close button moves to the top left.
const modal =
  "flex max-h-[min(85dvh,780px)] max-w-[568px] flex-col gap-0 overflow-hidden p-0 shadow-xl sm:rounded-2xl max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[92dvh] max-sm:translate-y-0 max-sm:rounded-t-2xl [&>button:last-child]:left-3 [&>button:last-child]:right-auto [&>button:last-child]:top-3 [&>button:last-child]:rounded-full [&>button:last-child]:p-2";

export const protectionPerks = [
  // The Terms (src/lib/legal.ts), Help and home page answers promise the same: within 30 days of
  // access, once we have checked, the student chooses a full refund or 30 free days; landlords
  // honour the listed rent, deposit and move-in date; dishonest landlords are banned. Tenant
  // Protection covers the plan payment, not the rental agreement, so say that wherever it appears.
  [
    "Money back if it's fake, taken or not as shown",
    "If a home you contacted turns out fake, already taken or not as shown, tell us within your 30 days. Once we've checked, you choose: your full payment back to your mobile money, or 30 free days.",
  ],
  [
    "Landlords checked before they list",
    "We check each landlord's NRC and proof they own or manage the home, and review the photos, before it goes live.",
  ],
  [
    "The listed price is the rule",
    "Landlords must honour the rent, deposit and move-in date they list. If a landlord changes them, report it.",
  ],
  [
    "We act on every report",
    "We look into every report, flag unfair lease terms, and remove dishonest landlords. Rent and deposits are between you and the landlord, so see the room before you pay them.",
  ],
] as const;

export function ProtectionPerks() {
  return (
    <ul className="space-y-4">
      {protectionPerks.map(([title, body]) => (
        <li key={title} className="flex gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-medium">{title}</p>
            <p className="mt-0.5 text-[13px] opacity-80">{body}</p>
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
    "What happens if a home you contacted is fake, already taken or not as shown.";
  const title = "font-sans text-sm font-semibold leading-5 tracking-normal";
  const body = (
    <div className="min-h-0 overflow-y-auto overscroll-contain p-5">
      {/* The same photo as the Money-back Promise section on the home page. */}
      <img
        src={protectionPhoto}
        alt="A student smiling while chatting over a drink"
        className="h-40 w-full rounded-2xl object-cover object-[center_42%]"
      />
      <div className="mt-4 [&_svg]:text-primary">
        <ProtectionPerks />
      </div>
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
            <DrawerTitle className={title}>Money-back Promise</DrawerTitle>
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
          <DialogTitle className={title}>Money-back Promise</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
        </div>
        {body}
      </DialogContent>
    </Dialog>
  );
}
