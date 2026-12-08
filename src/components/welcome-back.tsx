// Home page, signed in: a hello, where Plus stands, and the landlords they've already messaged.
import { Link } from "@tanstack/react-router";
import { Home as HomeIcon, Phone } from "@/components/icons";
import { button } from "@/components/calm-ui";
import { PlusStatusCard } from "@/components/plus-status";
import { whatsappLink } from "@/components/contact-landlord";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { useContacted, type Contacted } from "@/lib/activity";
import { contactMessage, homeById, useCatalog } from "@/lib/homes";
import { firstName, usePlus, usePlusStatus, usePlusUser } from "@/lib/plus";

/** "today", "yesterday", "3 days ago" */
export function ago(at: number) {
  const days = Math.floor((Date.now() - at) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

/** The messaged homes we can still show (a home that has been taken down drops out). */
export function useMessagedRows(contacted: Contacted[]) {
  useCatalog(contacted.slice(0, 4).map((c) => c.homeId));
  return contacted.flatMap((c) => {
    const home = homeById(c.homeId);
    return home ? [{ ...c, home, room: home.rooms.find((r) => r.id === c.roomId) ?? null }] : [];
  });
}

export function WelcomeBack() {
  const user = usePlusUser();
  const status = usePlusStatus();
  const contacted = useContacted();
  const messaged = useMessagedRows(contacted).length;
  // A greeting with nothing under it is just noise.
  if (!user || (status.state === "none" && messaged === 0)) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <h2 className="type-page">Welcome back, {firstName(user)}</h2>
      <div
        className={`mt-3 grid grid-cols-[minmax(0,1fr)] items-start gap-3 ${messaged && status.state !== "none" ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]" : "lg:max-w-xl"}`}
      >
        {status.state !== "none" && <PlusStatusCard status={status} from="/" compact />}
        {messaged > 0 && <MessagedLandlords contacted={contacted} />}
      </div>
    </section>
  );
}

export function MessagedLandlords({
  contacted,
  title = "Landlords you've messaged",
}: {
  contacted: Contacted[];
  title?: string;
}) {
  const plan = usePlus();
  const rows = useMessagedRows(contacted);
  if (rows.length === 0) return null;
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <p className="type-title flex min-h-12 items-center border-b px-4 py-2">{title}</p>
      <ul className="divide-y">
        {rows.slice(0, 4).map(({ home, room, at }) => {
          const removed = home.status === "removed";
          return (
            <li key={home.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted">
              <Link
                to="/listing"
                search={{ home: home.id }}
                className="group flex min-w-0 flex-1 items-center gap-3 rounded-lg"
              >
                {home.photos[0] ? (
                  <img
                    src={home.photos[0].src}
                    alt=""
                    className={`size-12 shrink-0 rounded-lg bg-muted object-cover ${removed ? "grayscale" : ""}`}
                  />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <HomeIcon className="size-5 text-muted-foreground" aria-hidden />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-medium group-hover:text-primary">
                    {home.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {removed
                      ? "No longer listed"
                      : `${home.landlord.firstName || "Landlord"} · messaged ${ago(at)}`}
                  </span>
                </span>
              </Link>
              {plan &&
                !removed &&
                (home.landlord.whatsapp ? (
                  <a
                    href={whatsappLink({
                      phone: home.landlord.whatsapp,
                      message: contactMessage(home, room),
                    })}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Message ${home.landlord.firstName} again on WhatsApp`}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#128C4A] text-white transition-[scale,background-color] duration-150 ease-out hover:bg-[#0F7A40] active:scale-[0.97]"
                  >
                    <WhatsAppIcon className="size-4" />
                  </a>
                ) : (
                  <a
                    href={`tel:${home.landlord.phone.replace(/\s/g, "")}`}
                    aria-label={`Call ${home.landlord.firstName}`}
                    className={button.icon}
                  >
                    <Phone className="size-4" />
                  </a>
                ))}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
