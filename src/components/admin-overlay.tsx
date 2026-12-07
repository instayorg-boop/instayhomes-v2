// Admin overlays in the public site's style (see report-home.tsx), animated with Framer Motion:
// - ResponsiveModal: a task window. Desktop: a wide window that fades and grows in. Phones: a bottom
//   drawer that slides up and can be dragged down by its handle to close.
// - DetailDrawer: looking at one record. Desktop: a panel from the right. Phones: a tall bottom drawer.
// Radix Dialog gives focus trapping, Escape, outside-click and scroll locking; Motion does the movement.
// With reduced motion they fade instead of sliding (the global CSS rule can't stop JS animation).
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { X } from "lucide-react";
import {
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

const ring =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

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

/* ── Motion ── */

const easeOut = [0.23, 1, 0.32, 1] as const;
/** iOS-like sheet curve: fast start, long soft landing. */
const easeDrawer = [0.32, 0.72, 0, 1] as const;

/** Phone or not, known on the very first render on the client, so a window never opens as the wrong kind. */
const phoneQuery = "(max-width: 767px)";
function useIsPhone() {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(phoneQuery);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(phoneQuery).matches,
    () => false,
  );
}

type Kind = "sheet" | "panel" | "window";
type DragHandle = { onPointerDown: (e: ReactPointerEvent) => void; style: { touchAction: "none" } };

function motionFor(kind: Kind, reduce: boolean) {
  if (reduce) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.2 } },
      exit: { opacity: 0, transition: { duration: 0.15 } },
    };
  }
  if (kind === "sheet") {
    return {
      initial: { y: "100%" },
      animate: { y: 0, transition: { duration: 0.45, ease: easeDrawer } },
      exit: { y: "100%", transition: { duration: 0.28, ease: easeDrawer } },
    };
  }
  if (kind === "panel") {
    return {
      initial: { x: "100%" },
      animate: { x: 0, transition: { duration: 0.42, ease: easeDrawer } },
      exit: { x: "100%", transition: { duration: 0.26, ease: easeDrawer } },
    };
  }
  return {
    initial: { opacity: 0, scale: 0.96, y: 8 },
    animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.24, ease: easeOut } },
    exit: { opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.16, ease: easeOut } },
  };
}

/** Radix Dialog with Motion doing the enter and exit. */
function MotionDialog({
  open,
  onOpenChange,
  kind,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: Kind;
  className: string;
  children: (drag: DragHandle | null) => ReactNode;
}) {
  const reduce = Boolean(useReducedMotion());
  const controls = useDragControls();
  const m = motionFor(kind, reduce);

  // Phones: drag the handle or header down to close. A quick flick closes too, however short.
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) onOpenChange(false);
  };
  const drag: DragHandle | null =
    kind === "sheet" && !reduce
      ? { onPointerDown: (e) => controls.start(e), style: { touchAction: "none" } }
      : null;
  const dragProps = drag
    ? {
        drag: "y" as const,
        dragControls: controls,
        dragListener: false,
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0, bottom: 0.7 },
        onDragEnd,
      }
    : {};

  const content = (
    <motion.div {...m} {...dragProps} className={className}>
      {children(drag)}
    </motion.div>
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-black/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.3, ease: easeOut } }}
                exit={{ opacity: 0, transition: { duration: 0.2, ease: easeOut } }}
              />
            </DialogPrimitive.Overlay>
            {kind === "window" ? (
              // Centred by a wrapper, so Motion owns the window's own transform.
              <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-6">
                <DialogPrimitive.Content asChild forceMount>
                  {content}
                </DialogPrimitive.Content>
              </div>
            ) : (
              <DialogPrimitive.Content asChild forceMount>
                {content}
              </DialogPrimitive.Content>
            )}
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

function Handle({ drag }: { drag: DragHandle | null }) {
  return (
    <div
      {...(drag ?? {})}
      className="flex shrink-0 cursor-grab justify-center pb-1 pt-3 active:cursor-grabbing"
      aria-hidden
    >
      <span className="h-1.5 w-12 rounded-full bg-muted-foreground/25" />
    </div>
  );
}

function CloseButton() {
  return (
    <DialogPrimitive.Close
      aria-label="Close"
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground hover:bg-foreground/10",
        press,
      )}
    >
      <X className="size-5" />
    </DialogPrimitive.Close>
  );
}

function Heading({ title, description }: { title: ReactNode; description?: ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <DialogPrimitive.Title className={titleCls}>{title}</DialogPrimitive.Title>
      {description ? (
        <DialogPrimitive.Description className={descCls}>{description}</DialogPrimitive.Description>
      ) : (
        <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
      )}
    </div>
  );
}

type OverlayProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Shown left of the title, e.g. a round icon. */
  icon?: ReactNode;
  children: ReactNode;
  /** Buttons. Stacked full width on phones, right-aligned on desktop. */
  footer?: ReactNode;
};

const sheetCls =
  "fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-3xl bg-background shadow-soft outline-none";

/** A task window (give access, invite someone, confirm): a wide window on desktop, a bottom drawer on phones. */
export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,
  footer,
  size = "md",
}: OverlayProps & { size?: "sm" | "md" | "lg" }) {
  const isPhone = useIsPhone();
  if (isPhone) {
    return (
      <MotionDialog
        open={open}
        onOpenChange={onOpenChange}
        kind="sheet"
        className={cn(sheetCls, "max-h-[92svh]")}
      >
        {(drag) => (
          <>
            <Handle drag={drag} />
            <div {...(drag ?? {})} className="flex items-start gap-3 px-5 pb-1 pt-2">
              <Heading title={title} description={description} />
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-5 pt-4">
              {children}
            </div>
            {footer && (
              <div className="flex shrink-0 flex-col-reverse gap-2 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 [&>*]:w-full">
                {footer}
              </div>
            )}
          </>
        )}
      </MotionDialog>
    );
  }
  return (
    <MotionDialog
      open={open}
      onOpenChange={onOpenChange}
      kind="window"
      className={cn(
        // Desktop windows are landscape rectangles: wide, and content laid out side by side.
        "pointer-events-auto flex max-h-[85svh] w-full flex-col rounded-3xl bg-background shadow-soft outline-none",
        size === "sm" ? "max-w-2xl" : size === "lg" ? "max-w-4xl" : "max-w-3xl",
      )}
    >
      {() => (
        <>
          <div className="flex items-start gap-4 px-8 pt-8">
            {icon}
            <Heading title={title} description={description} />
            <CloseButton />
          </div>
          <div className="min-h-0 overflow-y-auto px-8 py-6">{children}</div>
          {footer && (
            <div className="flex shrink-0 justify-end gap-2 border-t px-8 py-5">{footer}</div>
          )}
        </>
      )}
    </MotionDialog>
  );
}

/** Looking at one record from a list: a panel from the right on desktop, a tall bottom drawer on phones. */
export function DetailDrawer({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,
  footer,
}: OverlayProps) {
  const isPhone = useIsPhone();
  if (isPhone) {
    return (
      <MotionDialog
        open={open}
        onOpenChange={onOpenChange}
        kind="sheet"
        className={cn(sheetCls, "h-[94svh]")}
      >
        {(drag) => (
          <>
            <Handle drag={drag} />
            <div {...(drag ?? {})} className="flex items-start gap-3 px-5 pb-4 pt-2">
              {icon}
              <Heading title={title} description={description} />
              <CloseButton />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
              {children}
            </div>
            {footer && (
              <div className="flex shrink-0 flex-wrap gap-2 border-t px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 [&>*]:flex-1">
                {footer}
              </div>
            )}
          </>
        )}
      </MotionDialog>
    );
  }
  return (
    <MotionDialog
      open={open}
      onOpenChange={onOpenChange}
      kind="panel"
      className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-xl flex-col bg-background shadow-soft outline-none"
    >
      {() => (
        <>
          <div className="flex items-start gap-4 border-b px-7 pb-5 pt-7">
            {icon}
            <Heading title={title} description={description} />
            <CloseButton />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 py-6">
            {children}
          </div>
          {footer && (
            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t px-7 py-4">
              {footer}
            </div>
          )}
        </>
      )}
    </MotionDialog>
  );
}
