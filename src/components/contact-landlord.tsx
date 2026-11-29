// Contact flow: browsing is free; chatting with a landlord on WhatsApp needs Instayhomes Plus.
//   has a plan → open WhatsApp with a ready-to-send message (one tap), then a sheet with a way
//                out if WhatsApp didn't open
//   no WhatsApp on file → a sheet to call or text the landlord instead
//   no plan    → /plans, remembering the page, home and room they came from
import { useNavigate } from "@tanstack/react-router";
import { Check, Copy, Download, MessageCircle, MessageSquareText, Phone } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { useIsMobile } from "@/hooks/use-mobile";
import { recordContact } from "@/lib/activity";
import { contactMessage, type Home, type Room } from "@/lib/homes";
import { shortDate, teamWhatsApp, usePlus, usePlusStatus } from "@/lib/plus";

const press = "transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]";

/** WhatsApp-green action, darker than the logo green so white text stays readable. */
export const whatsappButton = `inline-flex items-center justify-center gap-2 rounded-md bg-[#128C4A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0F7A40] disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground ${press}`;

export type ContactTarget = { message: string; phone: string };

export function whatsappLink({ message, phone }: ContactTarget) {
  const digits = phone.replace(/\D/g, "");
  // With no number on file, wa.me without a number lets the user pick the chat themselves.
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

type Sheet = { kind: "opened" | "no-whatsapp"; message: string } | null;

export function useContactLandlord(home: Home) {
  const plan = usePlus();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<Sheet>(null);

  const contact = (room: Room | null) => {
    const message = contactMessage(home, room);
    if (!plan) {
      void navigate({
        to: "/plans",
        search: { from: window.location.pathname + window.location.search, home: home.id, room: room?.id },
      });
      return;
    }
    recordContact(home.id, room?.id);
    if (!home.landlord.whatsapp) {
      setSheet({ kind: "no-whatsapp", message });
      return;
    }
    window.open(whatsappLink({ phone: home.landlord.whatsapp, message }), "_blank", "noopener,noreferrer");
    setSheet({ kind: "opened", message });
  };

  return {
    plan,
    contact,
    sheet: <ContactSheet home={home} sheet={sheet} onClose={() => setSheet(null)} />,
  };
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

function ContactSheet({ home, sheet, onClose }: { home: Home; sheet: Sheet; onClose: () => void }) {
  const isMobile = useIsMobile();
  const { firstName, phone, whatsapp } = home.landlord;
  const tel = `tel:${phone.replace(/\s/g, "")}`;

  const title = sheet?.kind === "no-whatsapp" ? `${firstName} takes calls, not WhatsApp` : "Opening WhatsApp…";
  const description =
    sheet?.kind === "no-whatsapp"
      ? `Call or text ${firstName} to ask about the room and arrange a viewing.`
      : `Your message to ${firstName} is ready in WhatsApp. Just press send.`;

  const body = sheet && (
    <div className="space-y-2">
      {sheet.kind === "no-whatsapp" ? (
        <>
          <a href={tel} className={`inline-flex w-full items-center justify-center gap-2 rounded-md bg-foreground px-5 py-3.5 text-base font-semibold text-background hover:bg-foreground/90 ${press}`}>
            <Phone className="size-5" /> Call {phone}
          </a>
          <a href={`sms:${phone.replace(/\s/g, "")}?body=${encodeURIComponent(sheet.message)}`} className={rowLink}>
            <MessageSquareText className="size-4" /> Send your message as an SMS
          </a>
          <CopyRow icon={<Copy className="size-4" />} label="Copy number" value={phone} />
          <p className="pt-3 text-center text-sm text-muted-foreground">
            Prefer WhatsApp?{" "}
            <a
              href={whatsappLink({ phone: teamWhatsApp, message: `Hi Instayhomes, please connect me with the landlord of ${home.title}.` })}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-foreground underline underline-offset-4"
            >
              Our team can connect you
            </a>
          </p>
        </>
      ) : (
        <>
          <p className="pb-1 text-sm font-semibold">WhatsApp didn't open?</p>
          <a href={whatsappLink({ phone: whatsapp, message: sheet.message })} className={rowLink}>
            <WhatsAppIcon className="size-4 text-[#128C4A]" /> Try again
          </a>
          <CopyRow icon={<Copy className="size-4" />} label="Copy your message" value={sheet.message} />
          <a href={tel} className={rowLink}>
            <Phone className="size-4" /> Call {phone}
          </a>
          <a href="https://www.whatsapp.com/download" target="_blank" rel="noreferrer" className={rowLink}>
            <Download className="size-4" /> No WhatsApp? Get it free
          </a>
        </>
      )}
      <button type="button" onClick={onClose} className="w-full pt-3 text-center text-sm font-semibold underline underline-offset-4">
        Done
      </button>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={Boolean(sheet)} onOpenChange={(open) => !open && onClose()} shouldScaleBackground={false}>
        <DrawerContent>
          <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <DrawerTitle className="text-xl font-extrabold tracking-[-0.03em]">{title}</DrawerTitle>
            <DrawerDescription className="mb-5 mt-1 text-sm text-muted-foreground">{description}</DrawerDescription>
            {body}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={Boolean(sheet)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <div>
          <DialogTitle className="text-xl font-extrabold tracking-[-0.03em]">{title}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted-foreground">{description}</DialogDescription>
        </div>
        {body}
      </DialogContent>
    </Dialog>
  );
}

/** Under the main button: says up front that contact is a Plus feature, so the payment step is no surprise. */
export function PlusHint({ className = "", short = false, home }: { className?: string; short?: boolean; home?: Home }) {
  const status = usePlusStatus();
  if (status.state === "active" || status.state === "ending") {
    const opens = home && !home.landlord.whatsapp ? "Shows the landlord's number" : short ? "Opens WhatsApp" : "Opens WhatsApp with your message ready.";
    return <p className={`text-xs text-muted-foreground ${className}`}>{opens}</p>;
  }
  if (status.state === "ended") {
    return (
      <p className={`flex items-center gap-1 text-xs text-muted-foreground ${short ? "whitespace-nowrap" : ""} ${className}`}>
        <MessageCircle className="size-3 shrink-0" /> {short ? `Plus ended ${shortDate(status.endsAt)}` : `Your Plus ended ${shortDate(status.endsAt)}. Renew to chat again.`}
      </p>
    );
  }
  return (
    <p className={`flex items-center gap-1 text-xs text-muted-foreground ${short ? "whitespace-nowrap" : ""} ${className}`}>
      <MessageCircle className="size-3 shrink-0" /> {short ? "With Instayhomes Plus" : "K199 · 30 days of chats with every checked landlord"}
    </p>
  );
}
