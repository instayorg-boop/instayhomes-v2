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
import { X } from "@/components/admin-icons";
import { buttonCls, inputCls } from "@/components/admin-ui";
import {
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

const ring =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Press feedback shared by every overlay button. */
export const press = `transition-[scale,background-color,border-color,color,opacity] duration-150 ease-out active:scale-[0.97] disabled:active:scale-100 disabled:cursor-not-allowed disabled:opacity-50 ${ring}`;

/** Pill buttons. `primaryButton` once per screen area; `secondaryButton` (outline) for the rest. */
export const primaryButton = buttonCls("primary");
export const secondaryButton = buttonCls("outline");
export const ghostButton = buttonCls("ghost");
/** Outline with danger text: starts something destructive. */
export const destructiveButton = buttonCls("destructive");
/** Solid danger: only the confirm button of a confirmation. */
export const dangerButton = buttonCls("danger");

/** A text input or textarea in a form. */
export const softField = cn(inputCls, "h-auto min-h-9 py-1.5");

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
      animate: { y: 0, transition: { duration: 0.3, ease: easeDrawer } },
      exit: { y: "100%", transition: { duration: 0.2, ease: easeDrawer } },
    };
  }
  if (kind === "panel") {
    return {
      initial: { x: "100%" },
      animate: { x: 0, transition: { duration: 0.3, ease: easeDrawer } },
      exit: { x: "100%", transition: { duration: 0.2, ease: easeDrawer } },
    };
  }
  return {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: easeOut } },
    exit: { opacity: 0, scale: 0.97, transition: { duration: 0.15, ease: easeOut } },
  };
}

/** Radix Dialog with Motion doing the enter and exit. */
function MotionDialog({
  open,
  onOpenChange,
  kind,
  className,
  dismissable = true,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: Kind;
  className: string;
  /** Whether a click outside closes it. Windows holding a form don't. */
  dismissable?: boolean;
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
                animate={{ opacity: 1, transition: { duration: 0.2, ease: easeOut } }}
                exit={{ opacity: 0, transition: { duration: 0.15, ease: easeOut } }}
              />
            </DialogPrimitive.Overlay>
            {kind === "window" ? (
              // Centred by a wrapper, so Motion owns the window's own transform.
              <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-6">
                <DialogPrimitive.Content
                  asChild
                  forceMount
                  onInteractOutside={(e) => !dismissable && e.preventDefault()}
                >
                  {content}
                </DialogPrimitive.Content>
              </div>
            ) : (
              <DialogPrimitive.Content
                asChild
                forceMount
                onInteractOutside={(e) => !dismissable && e.preventDefault()}
              >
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
      className="flex shrink-0 cursor-grab justify-center pb-1 pt-2 active:cursor-grabbing"
      aria-hidden
    >
      <span className="h-1 w-10 rounded-full bg-border" />
    </div>
  );
}

function CloseButton({ className }: { className?: string }) {
  return (
    <DialogPrimitive.Close
      aria-label="Close"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle hover:text-foreground",
        press,
        className,
      )}
    >
      <X className="size-4" />
    </DialogPrimitive.Close>
  );
}

/** The description is visible when given; otherwise screen readers get the title again. */
function Description({
  title,
  description,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  className?: string;
}) {
  return description ? (
    <DialogPrimitive.Description
      className={cn("text-pretty text-sm text-muted-foreground", className)}
    >
      {description}
    </DialogPrimitive.Description>
  ) : (
    <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
  );
}

type OverlayProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Shown left of the title, e.g. an avatar. */
  icon?: ReactNode;
  children: ReactNode;
  /** Buttons, right-aligned: Cancel first, then the primary. */
  footer?: ReactNode;
};

/**
 * A task window (give access, invite someone, confirm): a centred 568px modal with a centred title
 * and the close button top-left; a bottom sheet on phones. It doesn't close on an outside click
 * unless `dismissable`. `size="lg"` is for the few with two columns of content.
 */
export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,
  footer,
  size = "md",
  dismissable = false,
}: OverlayProps & { size?: "sm" | "md" | "lg"; dismissable?: boolean }) {
  const isPhone = useIsPhone();
  return (
    <MotionDialog
      open={open}
      onOpenChange={onOpenChange}
      kind={isPhone ? "sheet" : "window"}
      dismissable={dismissable}
      className={
        isPhone
          ? "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-2xl bg-background shadow-xl outline-none"
          : cn(
              "pointer-events-auto flex max-h-[min(85dvh,780px)] w-full flex-col overflow-hidden rounded-2xl border bg-background shadow-xl outline-none",
              size === "lg" ? "max-w-3xl" : "max-w-[568px]",
            )
      }
    >
      {(drag) => (
        <>
          {isPhone && <Handle drag={drag} />}
          <div
            {...(drag ?? {})}
            className="relative flex min-h-14 shrink-0 items-center justify-center gap-2 border-b px-14 py-2 text-center"
          >
            <CloseButton className="absolute left-3 top-1/2 -translate-y-1/2" />
            {icon}
            <DialogPrimitive.Title className="type-subtitle">{title}</DialogPrimitive.Title>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-5">
            <Description title={title} description={description} className="mb-4" />
            {children}
          </div>
          {footer && (
            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
              {footer}
            </div>
          )}
        </>
      )}
    </MotionDialog>
  );
}

/**
 * Looking at one record from a list: a drawer from the right with the close button top-right, full
 * width on phones. `width`: details 320, add flows 520, previews 560 (default).
 */
export function DetailDrawer({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,
  footer,
  width = 560,
}: OverlayProps & { width?: 320 | 520 | 560 }) {
  return (
    <MotionDialog
      open={open}
      onOpenChange={onOpenChange}
      kind="panel"
      className={cn(
        "fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l bg-background shadow-xl outline-none",
        width === 320 ? "sm:max-w-80" : width === 520 ? "sm:max-w-[520px]" : "sm:max-w-[560px]",
      )}
    >
      {() => (
        <>
          <div className="flex shrink-0 items-start gap-3 border-b px-4 py-3 sm:px-6">
            {icon}
            <div className="min-w-0 flex-1 self-center">
              <DialogPrimitive.Title className="type-heading">{title}</DialogPrimitive.Title>
              <Description title={title} description={description} />
            </div>
            <CloseButton />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
            {children}
          </div>
          {footer && (
            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
              {footer}
            </div>
          )}
        </>
      )}
    </MotionDialog>
  );
}
