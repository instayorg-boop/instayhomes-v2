// Contact flow: browsing is free; chatting with a landlord on WhatsApp needs Instay Plus.
//   has a plan → open WhatsApp with a ready-to-send message (one tap), then a sheet with a way
//                out if WhatsApp didn't open
//   no WhatsApp on file → a sheet to call or text the landlord instead
//   no plan    → /plans, remembering the page, home and room they came from
import { useNavigate } from "@tanstack/react-router";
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
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { VerifiedIcon } from "@/components/verified-badge";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { recordContact } from "@/lib/activity";
import { contactMessage, type Home, type Room } from "@/lib/homes";
import { shortDate, teamWhatsApp, usePlus, usePlusStatus } from "@/lib/plus";

const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const press = `transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97] ${focusRing}`;
// The window leaves a little faster than it arrives.
const dialogMotion = "ease-out data-[state=closed]:duration-150";

/** WhatsApp-green action, darker than the logo green so white text stays readable. */
export const whatsappButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#128C4A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0F7A40] disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:active:scale-100 ${press}`;

export type ContactTarget = { message: string; phone: string };

export function whatsappLink({ message, phone }: ContactTarget) {
  const digits = phone.replace(/\D/g, "");
  // With no number on file, wa.me without a number lets the user pick the chat themselves.
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** A WhatsApp link to the Instayhomes team, or null when no team number is configured. */
export function teamChatLink(message: string): string | null {
  return teamWhatsApp ? whatsappLink({ phone: teamWhatsApp, message }) : null;
}

// "compose" comes first: who they're about to message, the message (editable), then a button to
// open WhatsApp. Jumping straight out of the site with no warning felt abrupt.
type Sheet = {
  kind: "compose" | "opened" | "no-whatsapp";
  message: string;
  room: Room | null;
} | null;

export function useContactLandlord(home: Home) {
  const plan = usePlus();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<Sheet>(null);

  const contact = (room: Room | null) => {
    const message = contactMessage(home, room);
    if (!plan) {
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
      setSheet({ kind: "no-whatsapp", message, room });
      return;
    }
    setSheet({ kind: "compose", message, room });
  };

  /** From the compose step: open WhatsApp with their (possibly edited) message. */
  const send = (message: string, room: Room | null) => {
    recordContact(home.id, room?.id);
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
        <label htmlFor="contact-message" className="text-sm font-semibold">
          Your message
        </label>
        {edited && (
          <button
            type="button"
            onClick={() => setMessage(initialMessage)}
            className={`inline-flex items-center gap-1 rounded-sm text-xs font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground animate-in fade-in-0 duration-150 ${focusRing}`}
          >
            <RotateCcw className="size-3" /> Reset
          </button>
        )}
      </div>
      <div className="mt-2 rounded-2xl rounded-tr-[4px] bg-[#D9FDD3] p-1 ring-1 ring-black/[0.06] transition-[box-shadow] duration-150 ease-out focus-within:ring-2 focus-within:ring-[#128C4A]/45 dark:bg-[#144D37]">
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
          className="block w-full resize-none bg-transparent px-3 py-2.5 text-[15px] leading-6 text-[#111B21] outline-none dark:text-white md:text-sm md:leading-6"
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
      className={`flex items-start gap-2.5 rounded-xl bg-muted px-3.5 py-3 text-xs leading-5 text-muted-foreground ${className}`}
    >
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-foreground" />
      <span>
        <span className="font-semibold text-foreground">Stay safe:</span> see the room in person
        before you pay a deposit or any rent.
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
          className={`flex items-center justify-center rounded-full bg-muted font-semibold ${className}`}
        >
          {home.landlord.firstName.trim().charAt(0).toUpperCase() || "?"}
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

const sendButton = cn(whatsappButton, "rounded-full text-[15px]");

/** Phones: a single column in the bottom sheet (its title and description sit above this). */
function ComposeBody({ home, initialMessage, room, onSend, onCancel }: ComposeProps) {
  const { firstName, whatsapp } = home.landlord;
  const [message, setMessage] = useState(initialMessage);
  return (
    <div>
      <div className="flex items-center gap-3 rounded-xl border px-3.5 py-3">
        <LandlordAvatar home={home} />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1 text-sm font-semibold">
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
        />
      </div>
      <SafetyNote className="mt-4" />

      <button
        type="button"
        disabled={!message.trim()}
        onClick={() => onSend(message.trim(), room)}
        className={`${sendButton} mt-5 h-12 w-full`}
      >
        <WhatsAppIcon className="size-5" /> Open WhatsApp
      </button>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Opens the WhatsApp app with your message
      </p>
      <button
        type="button"
        onClick={onCancel}
        className={`mt-1 flex min-h-11 w-full items-center justify-center rounded-md text-sm font-semibold text-muted-foreground hover:text-foreground ${press}`}
      >
        Not now
      </button>
    </div>
  );
}

const nextSteps = (firstName: string) => [
  "WhatsApp opens with your message",
  `You press send to ${firstName}`,
  "Ask your questions and arrange a viewing",
];

/** Desktop: a wide window. Left, the home and who they're messaging; right, the message and send. */
function ComposeDesktop({ home, initialMessage, room, onSend, onCancel }: ComposeProps) {
  const { firstName, whatsapp } = home.landlord;
  const [message, setMessage] = useState(initialMessage);
  const send = () => message.trim() && onSend(message.trim(), room);
  const cover = room?.images[0]?.src ?? home.photos[0]?.src;

  return (
    <div className="grid min-h-[520px] grid-cols-[320px_1fr]">
      {/* Left: where the message is going. */}
      <aside className="flex flex-col border-r bg-muted/40 p-6">
        <div className="relative">
          {cover ? (
            <img src={cover} alt="" className="aspect-[16/10] w-full rounded-xl object-cover" />
          ) : (
            <div className="aspect-[16/10] w-full rounded-xl bg-muted" />
          )}
          {/* Landlord overlapping the photo's bottom edge. */}
          <div className="absolute -bottom-5 left-4">
            <span className="block rounded-full ring-4 ring-background">
              <LandlordAvatar home={home} className="size-12" />
            </span>
          </div>
        </div>
        <div className="mt-8">
          <p className="flex min-w-0 items-center gap-1 text-[15px] font-semibold">
            <span className="truncate">{firstName || "Landlord"}</span>{" "}
            {home.landlordVerified && <VerifiedIcon className="size-4 shrink-0" />}
          </p>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {room ? `${room.shortName} · ` : ""}
            {home.shortTitle}
          </p>
          <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">{whatsapp}</p>
        </div>

        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          What happens next
        </p>
        <ol className="mt-3 space-y-2.5">
          {nextSteps(firstName).map((step, i) => (
            <li key={step} className="flex items-start gap-2.5 text-sm">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-background text-[11px] font-semibold tabular-nums ring-1 ring-border">
                {i + 1}
              </span>
              <span className="pt-px text-muted-foreground">{step}</span>
            </li>
          ))}
        </ol>

        {/* mt-auto pins it to the bottom; pt-6 keeps a gap from the steps when space is tight. */}
        <div className="mt-auto pt-6">
          <SafetyNote className="bg-background ring-1 ring-border" />
        </div>
      </aside>

      {/* Right: the message itself. */}
      <div className="flex flex-col p-8">
        <DialogTitle className="line-clamp-2 pr-8 text-2xl font-medium tracking-[-0.03em] wrap-anywhere">
          Message {firstName} on WhatsApp
        </DialogTitle>
        <DialogDescription className="mt-1.5 text-pretty text-sm text-muted-foreground">
          We'll open WhatsApp with this message ready to send. Nothing is sent until you press send
          there.
        </DialogDescription>

        <div className="mt-6">
          <MessageField
            message={message}
            setMessage={setMessage}
            initialMessage={initialMessage}
            rows={6}
            autoFocus
            onSubmit={send}
          />
        </div>

        {/* Ctrl/⌘ + Enter in the message also sends; no badge for it, to keep the button clean. */}
        <div className="mt-auto flex items-center justify-end gap-2.5 pt-8">
          <button
            type="button"
            onClick={onCancel}
            className={`h-11 whitespace-nowrap rounded-full border px-5 text-sm font-semibold hover:bg-muted ${press}`}
          >
            Not now
          </button>
          <button
            type="button"
            disabled={!message.trim()}
            onClick={send}
            className={`${sendButton} h-11 whitespace-nowrap px-6`}
          >
            <WhatsAppIcon className="size-4.5" /> Open WhatsApp
            <ExternalLink className="size-3.5 opacity-75" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </button>
        </div>
      </div>
    </div>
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
      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm font-semibold hover:bg-muted ${press}`}
    >
      {copied ? <Check className="size-4 text-emerald-600" /> : icon}
      {copied ? "Copied" : label}
    </button>
  );
}

const rowLink = `flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-sm font-semibold hover:bg-muted ${press}`;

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
    `Hi Instayhomes, please connect me with the landlord of ${home.title}.`,
  );

  const title =
    sheet?.kind === "compose"
      ? `Message ${firstName} on WhatsApp`
      : sheet?.kind === "no-whatsapp"
        ? `${firstName} takes calls, not WhatsApp`
        : "Opening WhatsApp…";
  const description =
    sheet?.kind === "compose"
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
      />
    ) : (
      sheet && (
        <div className="space-y-2">
          {sheet.kind === "no-whatsapp" ? (
            <>
              {phone.trim() ? (
                <>
                  <a
                    href={tel}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-md bg-foreground px-5 py-3.5 text-base font-semibold text-background hover:bg-foreground/90 ${press}`}
                  >
                    <Phone className="size-5" /> Call <span className="tabular-nums">{phone}</span>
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
                <p className="text-pretty text-sm text-muted-foreground">
                  This landlord hasn't shared a number with us yet.
                </p>
              )}
              {teamLink && (
                <p className="pt-3 text-center text-sm text-muted-foreground">
                  Prefer WhatsApp?{" "}
                  <a
                    href={teamLink}
                    target="_blank"
                    rel="noreferrer"
                    className={`rounded-sm font-semibold text-foreground underline underline-offset-4 ${focusRing}`}
                  >
                    Our team can connect you
                  </a>
                </p>
              )}
            </>
          ) : (
            <>
              <p className="pb-1 text-sm font-semibold">WhatsApp didn't open?</p>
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
          <button
            type="button"
            onClick={onClose}
            className={`mt-1 flex min-h-11 w-full items-center justify-center rounded-md text-sm font-semibold underline underline-offset-4 hover:bg-muted ${press}`}
          >
            Done
          </button>
        </div>
      )
    );

  if (isMobile) {
    return (
      <Drawer
        open={Boolean(sheet)}
        onOpenChange={(open) => !open && onClose()}
        shouldScaleBackground={false}
      >
        <DrawerContent className="max-h-[92dvh]">
          <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <DrawerTitle className="text-xl font-medium tracking-[-0.03em]">{title}</DrawerTitle>
            <DrawerDescription className="mb-5 mt-1 text-pretty text-sm text-muted-foreground">
              {description}
            </DrawerDescription>
            {body}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={Boolean(sheet)} onOpenChange={(open) => !open && onClose()}>
      {sheet?.kind === "compose" ? (
        <DialogContent
          className={`max-h-[90dvh] w-[calc(100vw-3rem)] max-w-220 gap-0 overflow-hidden p-0 sm:rounded-3xl [&>button:last-child]:right-5 [&>button:last-child]:top-5 [&>button:last-child]:rounded-full [&>button:last-child]:p-1.5 ${dialogMotion}`}
        >
          <ComposeDesktop
            key={sheet.message}
            home={home}
            initialMessage={sheet.message}
            room={sheet.room}
            onSend={onSend}
            onCancel={onClose}
          />
        </DialogContent>
      ) : (
        <DialogContent
          className={`max-h-[90dvh] max-w-sm overflow-y-auto rounded-2xl ${dialogMotion}`}
        >
          <div className="pr-6">
            <DialogTitle className="text-balance text-xl font-medium tracking-[-0.03em]">
              {title}
            </DialogTitle>
            <DialogDescription className="mt-1 text-pretty text-sm text-muted-foreground">
              {description}
            </DialogDescription>
          </div>
          {body}
        </DialogContent>
      )}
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
