// Contact flow: browsing is free; chatting with a landlord on WhatsApp needs Instay Plus.
//   has a plan → open WhatsApp with a ready-to-send message (one tap), then a sheet with a way
//                out if WhatsApp didn't open
//   no WhatsApp on file → a sheet to call or text the landlord instead
//   no plan    → /plans, remembering the page, home and room they came from
import { Link, useNavigate } from "@tanstack/react-router";
import { usePostHog } from "@posthog/react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  MessageSquareText,
  Phone,
  RotateCcw,
  ShieldCheck,
  UserRound,
  X,
} from "@/components/icons";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { button, link as inlineLink } from "@/components/calm-ui";
import { VerifiedIcon } from "@/components/verified-badge";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { useIsMobile } from "@/hooks/use-mobile";
import { recordContact } from "@/lib/activity";
import { contactMessage, isFullyBooked, type Home, type Room } from "@/lib/homes";
import { shortDate, teamWhatsApp, usePlus, usePlusStatus } from "@/lib/plus";

const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const press = `transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97] ${focusRing}`;
// The window leaves a little faster than it arrives.
const dialogMotion = "ease-out data-[state=closed]:duration-150";

/** WhatsApp-green action, darker than the logo green so white text stays readable. */
export const whatsappButton = `inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-[#128C4A] px-3.5 text-sm font-medium text-white hover:bg-[#0F7A40] disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:active:scale-100 ${press}`;

/** The same button on a full home or room: greyed, but it still opens the reason when tapped. */
export const fullButton = `inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-muted px-3.5 text-sm font-medium text-muted-foreground hover:bg-selected ${press}`;

export type ContactTarget = { message: string; phone: string };

export function whatsappLink({ message, phone }: ContactTarget) {
  const digits = phone.replace(/\D/g, "");
  // With no number on file, wa.me without a number lets the user pick the chat themselves.
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** A WhatsApp link to the Instay Homes team, or null when no team number is configured. */
export function teamChatLink(message: string): string | null {
  return teamWhatsApp ? whatsappLink({ phone: teamWhatsApp, message }) : null;
}

// "compose" comes first: who they're about to message, the message (editable), then a button to
// open WhatsApp. Jumping straight out of the site with no warning felt abrupt.
type Sheet = {
  kind: "compose" | "opened" | "no-whatsapp" | "full";
  message: string;
  room: Room | null;
} | null;

export function useContactLandlord(home: Home) {
  const plan = usePlus();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<Sheet>(null);
  const posthog = usePostHog();

  const contact = (room: Room | null) => {
    // Nobody can message about a full home or a full room, with or without a plan: say why.
    if (isFullyBooked(home) || room?.availableRooms === 0) {
      posthog?.capture("contact_blocked_full", { home_id: home.id, room_id: room?.id });
      setSheet({ kind: "full", message: "", room });
      return;
    }
    const message = contactMessage(home, room);
    if (!plan) {
      posthog?.capture("contact_plan_required", { home_id: home.id, room_id: room?.id });
      void navigate({
        to: "/plans",
        search: {
          from: window.location.pathname + window.location.search,
          home: home.id,
          room: room?.id,
        },
      });
      return;
    }
    if (!home.landlord.whatsapp) {
      recordContact(home.id, room?.id);
      posthog?.capture("landlord_contacted", {
        home_id: home.id,
        room_id: room?.id,
        channel: "phone",
      });
      setSheet({ kind: "no-whatsapp", message, room });
      return;
    }
    setSheet({ kind: "compose", message, room });
  };

  /** From the compose step: open WhatsApp with their (possibly edited) message. */
  const send = (message: string, room: Room | null) => {
    recordContact(home.id, room?.id);
    posthog?.capture("landlord_contacted", {
      home_id: home.id,
      room_id: room?.id,
      channel: "whatsapp",
    });
    window.open(
      whatsappLink({ phone: home.landlord.whatsapp, message }),
      "_blank",
      "noopener,noreferrer",
    );
    setSheet({ kind: "opened", message, room });
  };

  return {
    plan,
    contact,
    sheet: <ContactSheet home={home} sheet={sheet} onSend={send} onClose={() => setSheet(null)} />,
  };
}

// ---------- Compose step ----------
// Phones: one column in a bottom sheet. Desktop: a wide window, the home and landlord on the
// left, the message and send on the right, sized to fit without scrolling.

type ComposeProps = {
  home: Home;
  initialMessage: string;
  room: Room | null;
  onSend: (message: string, room: Room | null) => void;
  onCancel: () => void;
};

/** The editable message, styled like a sent WhatsApp bubble so it's clear what the landlord reads. */
function MessageField({
  message,
  setMessage,
  initialMessage,
  rows,
  autoFocus = false,
  onSubmit,
}: {
  message: string;
  setMessage: (message: string) => void;
  initialMessage: string;
  rows: number;
  autoFocus?: boolean;
  onSubmit?: () => void;
}) {
  const edited = message !== initialMessage;
  return (
    <div>
      <div className="flex h-5 items-end justify-between gap-3">
        <label htmlFor="contact-message" className="font-medium">
          Your message
        </label>
        {edited && (
          <button
            type="button"
            onClick={() => setMessage(initialMessage)}
            className={`inline-flex items-center gap-1 rounded-md text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground animate-in fade-in-0 duration-150 ${focusRing}`}
          >
            <RotateCcw className="size-3" /> Reset
          </button>
        )}
      </div>
      <div className="mt-1.5 rounded-[20px] rounded-tr-md bg-[#D9FDD3] p-1 ring-1 ring-black/[0.06] transition-[box-shadow] duration-150 ease-out focus-within:ring-2 focus-within:ring-[#128C4A]/45 dark:bg-[#144D37]">
        <textarea
          id="contact-message"
          value={message}
          rows={rows}
          autoFocus={autoFocus}
          // Start with the cursor after the text, ready to add to it.
          onFocus={(event) => {
            const end = event.currentTarget.value.length;
            event.currentTarget.setSelectionRange(end, end);
          }}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (onSubmit && event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              onSubmit();
            }
          }}
          className="block w-full resize-none bg-transparent px-3 py-1.5 text-base leading-6 text-[#111B21] outline-none dark:text-white md:text-sm md:leading-6"
        />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        Change anything you like. You'll still press send in WhatsApp yourself.
      </p>
    </div>
  );
}

function SafetyNote({ className = "" }: { className?: string }) {
  return (
    <p
      className={`flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-[13px] leading-5 text-muted-foreground ${className}`}
    >
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-foreground" />
      <span>
        <span className="font-medium text-foreground">Stay safe:</span> see the room in person
        before you pay a security deposit or any rent.
      </span>
    </p>
  );
}

/** Landlord photo with a small WhatsApp badge. */
function LandlordAvatar({ home, className = "size-11" }: { home: Home; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="relative shrink-0">
      {failed || !home.landlord.photo ? (
        <span
          className={`flex items-center justify-center rounded-full bg-muted text-muted-foreground ${className}`}
        >
          <UserRound className="size-1/2" aria-hidden />
        </span>
      ) : (
        <img
          src={home.landlord.photo}
          alt=""
          onError={() => setFailed(true)}
          className={`rounded-full object-cover ${className}`}
        />
      )}
      <span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-[#25D366] ring-2 ring-background">
        <WhatsAppIcon className="size-3 text-white" />
      </span>
    </span>
  );
}

const nextSteps = (firstName: string) => [
  "WhatsApp opens with your message",
  `You press send to ${firstName}`,
  "Ask your questions and arrange a viewing",
];

/** Who they're messaging and the editable message, with the actions pinned below. */
function ComposeBody({
  home,
  initialMessage,
  room,
  onSend,
  onCancel,
  desktop,
}: ComposeProps & { desktop: boolean }) {
  const { firstName, whatsapp } = home.landlord;
  const [message, setMessage] = useState(initialMessage);
  const send = () => message.trim() && onSend(message.trim(), room);
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
        <p className="mb-4 text-pretty text-muted-foreground">
          We'll open WhatsApp with this message ready to send. Nothing is sent until you press send
          there.
        </p>
        <div className="flex items-center gap-3 rounded-xl border p-3">
          <LandlordAvatar home={home} />
          <span className="min-w-0 flex-1">
            <span className="flex min-w-0 items-center gap-1 font-medium">
              <span className="truncate">{firstName || "Landlord"}</span>{" "}
              {home.landlordVerified && <VerifiedIcon className="size-4 shrink-0" />}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {room ? `${room.shortName} · ` : ""}
              {home.shortTitle}
            </span>
            <span className="block text-xs tabular-nums text-muted-foreground">{whatsapp}</span>
          </span>
        </div>

        <div className="mt-4">
          <MessageField
            message={message}
            setMessage={setMessage}
            initialMessage={initialMessage}
            rows={4}
            autoFocus={desktop}
            // Ctrl/⌘ + Enter in the message also sends.
            onSubmit={send}
          />
        </div>

        {desktop && (
          <>
            <p className="type-subtitle mt-4">What happens next</p>
            <ol className="mt-2 space-y-2">
              {nextSteps(firstName).map((step, i) => (
                <li key={step} className="flex items-start gap-2.5 text-[13px]">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-xs tabular-nums">
                    {i + 1}
                  </span>
                  <span className="text-muted-foreground">{step}</span>
                </li>
              ))}
            </ol>
          </>
        )}
        <SafetyNote className="mt-4" />
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={onCancel} className={button.outline}>
          Not now
        </button>
        <button type="button" disabled={!message.trim()} onClick={send} className={whatsappButton}>
          <WhatsAppIcon className="size-4" /> Open WhatsApp
          <ExternalLink className="size-3.5 opacity-75" aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </button>
      </div>
    </>
  );
}

function CopyRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
      className={`${rowLink} text-left`}
    >
      {copied ? <Check className="size-4 text-success" /> : icon}
      {copied ? "Copied" : label}
    </button>
  );
}

const rowLink = `flex min-h-11 w-full items-center gap-3 rounded-lg border px-3 py-2 font-medium hover:bg-muted ${press}`;

function ContactSheet({
  home,
  sheet,
  onSend,
  onClose,
}: {
  home: Home;
  sheet: Sheet;
  onSend: (message: string, room: Room | null) => void;
  onClose: () => void;
}) {
  const isMobile = useIsMobile();
  const { firstName, phone, whatsapp } = home.landlord;
  const tel = `tel:${phone.replace(/\s/g, "")}`;
  const teamLink = teamChatLink(
    `Hi Instay Homes, please connect me with the landlord of ${home.title}.`,
  );

  // The whole home is full, or only the room they tapped.
  const homeFull = isFullyBooked(home);

  const title =
    sheet?.kind === "full"
      ? homeFull
        ? "This home is fully booked"
        : "This room is fully booked"
      : sheet?.kind === "compose"
        ? `Message ${firstName} on WhatsApp`
        : sheet?.kind === "no-whatsapp"
          ? `${firstName} takes calls, not WhatsApp`
          : "Opening WhatsApp…";
  const description =
    sheet?.kind === "full"
      ? homeFull
        ? "All the beds here are taken, so you can't contact the landlord right now. Have a look at other homes that still have space."
        : "All the beds in this room are taken. Other rooms in this home still have space, so you can ask about those."
      : sheet?.kind === "compose"
        ? `We'll open WhatsApp with this message ready to send to ${firstName}.`
        : sheet?.kind === "no-whatsapp"
          ? `Call or text ${firstName} to ask about the room and arrange a viewing.`
          : `Your message to ${firstName} is ready in WhatsApp. Just press send.`;

  const body =
    sheet?.kind === "compose" ? (
      <ComposeBody
        key={sheet.message}
        home={home}
        initialMessage={sheet.message}
        room={sheet.room}
        onSend={onSend}
        onCancel={onClose}
        desktop={!isMobile}
      />
    ) : (
      sheet && (
        <div className="space-y-2">
          {sheet.kind === "full" ? (
            homeFull && (
              <Link
                to="/search"
                search={{ university: home.universities[0]?.id }}
                className={`${button.primary} h-11 w-full text-[15px]!`}
              >
                See other homes
              </Link>
            )
          ) : sheet.kind === "no-whatsapp" ? (
            <>
              {phone.trim() ? (
                <>
                  <a href={tel} className={`${button.primary} h-11 w-full text-[15px]!`}>
                    <Phone className="size-4" /> Call <span className="tabular-nums">{phone}</span>
                  </a>
                  <a
                    href={`sms:${phone.replace(/\s/g, "")}?body=${encodeURIComponent(sheet.message)}`}
                    className={rowLink}
                  >
                    <MessageSquareText className="size-4" /> Send your message as an SMS
                  </a>
                  <CopyRow icon={<Copy className="size-4" />} label="Copy number" value={phone} />
                </>
              ) : (
                <p className="text-pretty text-muted-foreground">
                  This landlord hasn't shared a number with us yet.
                </p>
              )}
              {teamLink && (
                <p className="pt-3 text-center text-[13px] text-muted-foreground">
                  Prefer WhatsApp?{" "}
                  <a
                    href={teamLink}
                    target="_blank"
                    rel="noreferrer"
                    className={`rounded-md ${inlineLink} ${focusRing}`}
                  >
                    Our team can connect you
                  </a>
                </p>
              )}
            </>
          ) : (
            <>
              <p className="type-subtitle pb-1">WhatsApp didn't open?</p>
              <a
                href={whatsappLink({ phone: whatsapp, message: sheet.message })}
                className={rowLink}
              >
                <WhatsAppIcon className="size-4 text-[#128C4A]" /> Try again
              </a>
              <CopyRow
                icon={<Copy className="size-4" />}
                label="Copy your message"
                value={sheet.message}
              />
              <a href={tel} className={rowLink}>
                <Phone className="size-4" /> Call <span className="tabular-nums">{phone}</span>
              </a>
              <a
                href="https://www.whatsapp.com/download"
                target="_blank"
                rel="noreferrer"
                className={rowLink}
              >
                <Download className="size-4" /> No WhatsApp? Get it free
              </a>
            </>
          )}
          <button type="button" onClick={onClose} className={`${button.ghost} mt-1 w-full`}>
            {sheet.kind === "full" ? "Close" : "Done"}
          </button>
        </div>
      )
    );

  const headerClass =
    "relative flex min-h-14 shrink-0 items-center justify-center border-b px-14 py-2 text-center";
  const titleClass = "type-subtitle text-balance wrap-anywhere";
  const content = (Description: typeof DialogDescription | typeof DrawerDescription) =>
    sheet?.kind === "compose" ? (
      <>
        <Description className="sr-only">{description}</Description>
        {body}
      </>
    ) : (
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Description className="mb-4 text-pretty text-sm text-muted-foreground">
          {description}
        </Description>
        {body}
      </div>
    );

  if (isMobile) {
    return (
      <Drawer
        open={Boolean(sheet)}
        onOpenChange={(open) => !open && onClose()}
        shouldScaleBackground={false}
      >
        <DrawerContent className="max-h-[92dvh] rounded-t-2xl">
          <div className={headerClass}>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute left-3 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <DrawerTitle className={titleClass}>{title}</DrawerTitle>
          </div>
          {content(DrawerDescription)}
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={Boolean(sheet)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        // A typed message isn't thrown away by a stray click outside.
        onInteractOutside={(event) => sheet?.kind === "compose" && event.preventDefault()}
        className={`flex max-h-[min(85dvh,780px)] max-w-[568px] flex-col gap-0 overflow-hidden p-0 shadow-xl sm:rounded-2xl [&>button:last-child]:left-3 [&>button:last-child]:right-auto [&>button:last-child]:top-3 [&>button:last-child]:rounded-full [&>button:last-child]:p-2 ${dialogMotion}`}
      >
        <div className={headerClass}>
          <DialogTitle className={titleClass}>{title}</DialogTitle>
        </div>
        {content(DialogDescription)}
      </DialogContent>
    </Dialog>
  );
}

/** Under the main button: says up front that contact is a Plus feature, so the payment step is no surprise. */
export function PlusHint({
  className = "",
  short = false,
  home,
}: {
  className?: string;
  short?: boolean;
  home?: Home;
}) {
  const status = usePlusStatus();
  if (status.state === "active" || status.state === "ending") {
    const opens =
      home && !home.landlord.whatsapp
        ? "Shows the landlord's number"
        : short
          ? "Opens WhatsApp"
          : "Opens WhatsApp with your message ready.";
    return <p className={`text-xs text-muted-foreground ${className}`}>{opens}</p>;
  }
  if (status.state === "ended") {
    return (
      <p
        className={`flex items-center gap-1 text-xs text-muted-foreground ${short ? "whitespace-nowrap" : ""} ${className}`}
      >
        <MessageCircle className="size-3 shrink-0" />{" "}
        {short
          ? `Plus ended ${shortDate(status.endsAt)}`
          : `Your Plus ended ${shortDate(status.endsAt)}. Renew to chat again.`}
      </p>
    );
  }
  // No plan yet: the button itself already says to choose access.
  return null;
}
