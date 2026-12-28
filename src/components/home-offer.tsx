// First step for a student asking about a home: real bed spaces left, the refund for a taken bed,
// and a January reminder for students who aren't ready.
import { useState } from "react";
import { ShieldCheck } from "@/components/icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { button } from "@/components/calm-ui";
import { teamChatLink } from "@/components/contact-landlord";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { formatKwacha, roomsLeft, type Home, type Room } from "@/lib/homes";
import { cn } from "@/lib/utils";

/** Above this, a bed count reads as "plenty of time", so the headline doesn't lead with it. */
const FEW_BEDS = 15;

const spaces = (count: number) => `${count} ${count === 1 ? "space" : "spaces"}`;
const bedSpaces = (count: number) => `${count} bed ${count === 1 ? "space" : "spaces"}`;

/** Students browse in December and book in January, so rush wording only shows in December. */
export const beforeJanuaryRush = (now = new Date()) => now.getMonth() === 11;

/** We recommend 15 January at the latest, so the button shows until the day before. */
export const canRemind = (now = new Date()) =>
  now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() < 15);

/** Only ever states the counts the listing holds. */
export function offerHeadline(home: Home, room: Room | null, now = new Date()): string {
  const total = roomsLeft(home);
  if (total === 0) return "Find another home before it fills up";
  if (room && room.availableRooms === 0)
    return `This room is full, but ${bedSpaces(total)} ${total === 1 ? "is" : "are"} left here`;
  const left = room ? room.availableRooms : total;
  if (left <= FEW_BEDS)
    return `${left === 1 ? "Only 1 bed space" : bedSpaces(left)} left. Message the landlord early`;
  return beforeJanuaryRush(now)
    ? "Choose your bed space before January"
    : "Message the landlord early";
}

export function OfferIntro({ home, room }: { home: Home; room: Room | null }) {
  const [all, setAll] = useState(false);
  const rooms = [...home.rooms].sort(
    (a, b) =>
      Number(b.id === room?.id) - Number(a.id === room?.id) ||
      Number(b.availableRooms > 0) - Number(a.availableRooms > 0) ||
      a.price - b.price,
  );
  // The room they asked about and the best value ones first; the rest are one tap away.
  const shown = all ? rooms : rooms.slice(0, 2);
  return (
    <>
      <h1 className="type-page mt-5 text-balance">{offerHeadline(home, room)}</h1>
      <p className="mt-1 text-pretty text-muted-foreground">
        {roomsLeft(home) === 0
          ? "This home is fully booked, so you can't message its landlord. Your pass works for every other home with space."
          : beforeJanuaryRush()
            ? "Most students start looking in January. Message the landlord early, view for free and choose before they do."
            : "Message the landlord early on WhatsApp, view for free and choose before someone else does."}
      </p>
      {rooms.length > 0 && (
        <ul className="mt-4 divide-y rounded-2xl border bg-card px-4 text-sm tabular-nums">
          {shown.map((item) => {
            const full = item.availableRooms === 0;
            return (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <span className={cn("min-w-0", full && "text-muted-foreground")}>
                  <span className={cn("block truncate font-medium", full && "line-through")}>
                    {item.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatKwacha(item.price)} a month
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 text-[13px] font-medium",
                    full
                      ? "text-muted-foreground"
                      : item.availableRooms <= 3
                        ? "text-primary"
                        : "text-success",
                  )}
                >
                  {full ? "Full" : `${spaces(item.availableRooms)} left`}
                </span>
              </li>
            );
          })}
          {rooms.length > shown.length && (
            <li>
              <button
                type="button"
                onClick={() => setAll(true)}
                className="min-h-11 w-full text-left text-[13px] font-medium text-primary"
              >
                See all {rooms.length} room types
              </button>
            </li>
          )}
        </ul>
      )}
    </>
  );
}

export function TakenPromise() {
  return (
    <div className="mt-3 flex gap-2.5 rounded-2xl border border-success/25 bg-success/5 p-4">
      <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
      <div className="min-w-0 text-[13px] leading-5">
        <p className="text-sm font-semibold">What if it's already taken?</p>
        <p className="text-pretty text-muted-foreground">
          Tell us. Once we confirm it, you choose your money back or 30 free days. Your pass also
          works for every other home on Instay.{" "}
          <TenantProtectionLink className="font-medium text-foreground underline decoration-dotted underline-offset-4 hover:text-primary">
            How it works
          </TenantProtectionLink>
        </p>
      </div>
    </div>
  );
}

/** The same promise in one line, right above the pay button, where people hesitate. */
export function RefundNote() {
  return (
    <p className="mt-5 flex items-center justify-center gap-1.5 text-[13px] font-medium lg:justify-start">
      <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden />
      Already taken? You can get your money back.
    </p>
  );
}

const remindLink = (home: Home) =>
  teamChatLink(
    `Hi Instay Homes, I'm not ready yet. Please remind me about ${home.title} in January.`,
  );

// The going-back prompt shows once per visit, and never after they already asked for a reminder.
const OFFERED_KEY = "instayhomes-reminder-offered";
export function reminderOffered(): boolean {
  try {
    return window.sessionStorage.getItem(OFFERED_KEY) === "1";
  } catch {
    return true; // Storage blocked: skip the prompt instead of showing it every time.
  }
}
export function markReminderOffered() {
  try {
    window.sessionStorage.setItem(OFFERED_KEY, "1");
  } catch {
    // Storage blocked: the prompt is already skipped.
  }
}

/**
 * Shown when a student goes back without choosing. Whatever they pick, onLeave takes them where
 * they were going, so it never costs a second tap on back.
 */
export function GoingBackSheet({
  home,
  open,
  onLeave,
}: {
  home: Home;
  open: boolean;
  onLeave: (choice: "remind" | "no") => void;
}) {
  const isMobile = useIsMobile();
  const link = remindLink(home);
  const [Title, Description] = isMobile
    ? [DrawerTitle, DrawerDescription]
    : [DialogTitle, DialogDescription];
  const body = (
    <div>
      <Title className="type-subtitle">Not ready yet?</Title>
      <Description className="mt-1.5 text-pretty text-sm text-muted-foreground">
        We can remind you about {home.title} on WhatsApp in January. It&apos;s free and you
        don&apos;t need an account.
      </Description>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          onClick={() => onLeave("remind")}
          className={cn(button.primary, "mt-5 h-11 w-full text-[15px]")}
        >
          <WhatsAppIcon className="size-4" /> Remind me in January
        </a>
      )}
      <button
        type="button"
        onClick={() => onLeave("no")}
        className={cn(button.ghost, "mt-2 h-11 w-full")}
      >
        No thanks, go back
      </button>
    </div>
  );
  const close = (next: boolean) => {
    if (!next) onLeave("no");
  };
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={close} shouldScaleBackground={false}>
        <DrawerContent className="rounded-t-2xl">
          <div className="px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="block max-w-sm p-5 shadow-xl sm:rounded-2xl">{body}</DialogContent>
    </Dialog>
  );
}

/**
 * Second choice under the main button, for students who aren't ready. It only opens WhatsApp with
 * the message written, so it works without an account.
 */
export function RemindMe({ home, onClick }: { home: Home; onClick: () => void }) {
  const link = remindLink(home);
  if (!canRemind() || !link) return null;
  return (
    <a
      href={link}
      target="_blank"
      rel="noreferrer"
      onClick={() => {
        markReminderOffered();
        onClick();
      }}
      className={cn(button.outline, "mt-2.5 h-11 w-full text-[15px]")}
    >
      <WhatsAppIcon className="size-4 text-[#128C4A]" /> Remind me in January
    </a>
  );
}

/** The small text links under the buttons on the first step, still 44px tall to tap. */
export const quietLink =
  "inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-foreground underline decoration-dotted underline-offset-4 hover:text-primary";

/** For students whose parents decide: the home, the cost and the refund in one message. */
export function SendToParent({
  home,
  price,
  onClick,
}: {
  home: Home;
  price: string;
  onClick: () => void;
}) {
  const url = `https://instayhomes.com/listing?home=${encodeURIComponent(home.id)}`;
  const link = `https://wa.me/?text=${encodeURIComponent(
    `Hi, I found a place to stay for school: ${home.title} in ${home.area}. Instay Homes checked the landlord. It costs ${price} to contact them and viewings are free. If it turns out to be taken, we can get the ${price} back. Please have a look: ${url}`,
  )}`;
  return (
    <a href={link} target="_blank" rel="noreferrer" onClick={onClick} className={quietLink}>
      Send to a parent
    </a>
  );
}
