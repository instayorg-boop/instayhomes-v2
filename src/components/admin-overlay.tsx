// Admin overlays in the public site's style (see report-home.tsx): a centred window on desktop that
// becomes a bottom drawer on phones, and a side panel for looking at one record (a user, a team member)
// without leaving the list. Use these instead of separate detail pages.
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

const ring = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Press feedback shared by every overlay button. */
export const press = `transition-[scale,background-color,border-color,color,opacity] duration-150 ease-out active:scale-[0.97] disabled:active:scale-100 disabled:cursor-not-allowed disabled:opacity-40 ${ring}`;

/** Round pill buttons, as on the public pages. */
export const primaryButton = cn(
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-[15px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:hover:bg-primary",
  press,
);
export const secondaryButton = cn(
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-muted px-6 text-[15px] font-semibold text-foreground hover:bg-foreground/10",
  press,
);
export const dangerButton = cn(
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-destructive px-7 text-[15px] font-semibold text-destructive-foreground hover:bg-destructive/90",
  press,
);

/** Soft filled field, as in the report form. Use on custom inputs and textareas. */
export const softField =
  "block w-full rounded-2xl border border-transparent bg-muted px-4 py-3 text-base outline-none transition-[background-color,border-color,box-shadow] duration-150 ease-out placeholder:text-muted-foreground/80 focus:border-foreground/20 focus:bg-background focus:shadow-[0_0_0_4px_var(--color-muted)]";

const titleCls = "text-[22px] font-medium leading-tight tracking-[-0.045em] text-foreground";
const descCls = "mt-1 text-pretty text-sm text-muted-foreground";

function CloseButton({ as: Close }: { as: typeof DialogClose | typeof SheetClose | typeof DrawerClose }) {
  return (
    <Close
      aria-label="Close"
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground hover:bg-foreground/10", press)}
    >
      <X className="size-5" />
    </Close>
  );
}

type OverlayProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Shown left of the title on desktop, e.g. a round icon or an avatar. */
  icon?: ReactNode;
  children: ReactNode;
  /** Buttons. Stacked full width on phones, right-aligned on desktop. */
  footer?: ReactNode;
};

/** A task window (give access, invite someone, confirm): a centred window on desktop, a bottom drawer on phones. */
export function ResponsiveModal({ open, onOpenChange, title, description, icon, children, footer, size = "md" }: OverlayProps & { size?: "sm" | "md" | "lg" }) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[92svh] rounded-t-3xl border-0">
          <div className="overflow-y-auto px-5 pt-4">
            <DrawerTitle className={titleCls}>{title}</DrawerTitle>
            {description ? <DrawerDescription className={descCls}>{description}</DrawerDescription> : <DrawerDescription className="sr-only">{title}</DrawerDescription>}
            <div className="mt-5">{children}</div>
          </div>
          {footer && <div className="flex flex-col-reverse gap-2 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 [&>*]:w-full">{footer}</div>}
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[85svh] flex-col gap-0 rounded-3xl border-0 p-0 shadow-soft ease-out data-[state=closed]:duration-150 [&>button:last-child]:hidden",
          // Desktop windows are landscape rectangles: wide, and content laid out side by side.
          size === "sm" ? "max-w-2xl" : size === "lg" ? "max-w-4xl" : "max-w-3xl",
        )}
      >
        <div className="flex items-start gap-4 px-8 pt-8">
          {icon}
          <div className="min-w-0 flex-1">
            <DialogTitle className={titleCls}>{title}</DialogTitle>
            {description ? <DialogDescription className={descCls}>{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
          </div>
          <CloseButton as={DialogClose} />
        </div>
        <div className="min-h-0 overflow-y-auto px-8 py-6">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t px-8 py-5">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}

/** Looking at one record from a list: a panel from the right on desktop, a tall bottom drawer on phones. */
export function DetailDrawer({ open, onOpenChange, title, description, icon, children, footer }: OverlayProps) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent className="h-[94svh] rounded-t-3xl border-0">
          <div className="flex items-start gap-3 px-5 pb-4 pt-4">
            {icon}
            <div className="min-w-0 flex-1">
              <DrawerTitle className={titleCls}>{title}</DrawerTitle>
              {description ? <DrawerDescription className={descCls}>{description}</DrawerDescription> : <DrawerDescription className="sr-only">{title}</DrawerDescription>}
            </div>
            <CloseButton as={DrawerClose} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">{children}</div>
          {footer && <div className="flex flex-wrap gap-2 border-t px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 [&>*]:flex-1">{footer}</div>}
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 border-0 p-0 shadow-soft ease-[cubic-bezier(0.32,0.72,0,1)] data-[state=closed]:duration-200 data-[state=open]:duration-300 motion-reduce:data-[state=closed]:slide-out-to-right-0 motion-reduce:data-[state=open]:slide-in-from-right-0 sm:max-w-xl [&>button:first-child]:hidden">
        <div className="flex items-start gap-4 border-b px-7 pb-5 pt-7">
          {icon}
          <div className="min-w-0 flex-1">
            <SheetTitle className={titleCls}>{title}</SheetTitle>
            {description ? <SheetDescription className={descCls}>{description}</SheetDescription> : <SheetDescription className="sr-only">{title}</SheetDescription>}
          </div>
          <CloseButton as={SheetClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t px-7 py-4">{footer}</div>}
      </SheetContent>
    </Sheet>
  );
}
