import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  BedDouble,
  Check,
  ChevronLeft,
  ChevronRight,
  CigaretteOff,
  CookingPot,
  Expand,
  Heart,
  Home as HomeIcon,
  KeyRound,
  Phone,
  MessageCircle,
  LogIn,
  LogOut,
  MapPin,
  PawPrint,
  Share2,
  Sofa,
  Sparkles,
  Users,
  Volume2,
  WashingMachine,
  Wifi,
  SearchX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { VerifiedIcon } from "@/components/verified-badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Availability } from "@/components/availability";
import { PlusHint, useContactLandlord, whatsappButton } from "@/components/contact-landlord";
import { HomeCard } from "@/components/home-card";
import { LoadError } from "@/components/load-error";
import { ReportHomeButton } from "@/components/report-home";
import { toggleSaved, useSavedIds } from "@/lib/activity";
import {
  defaultHome,
  formatKwacha,
  fromPrice as homeFromPrice,
  homeById,
  homeCard,
  openRooms as homeOpenRooms,
  placeName,
  similarHomes,
  type Gender,
  type Home,
  type Photo,
  type Room,
} from "@/lib/homes";
import { universityById } from "@/lib/universities";
import { cn } from "@/lib/utils";
import { pickListing } from "./-listing-worst-case";
import { DataToggle, useDataMode } from "./-search-worst-case";
import { rememberListing } from "@/lib/recent";

type ListingSearch = { home?: string | undefined };

export const Route = createFileRoute("/listing")({
  validateSearch: (search: Record<string, unknown>): ListingSearch => ({
    home: typeof search["home"] === "string" ? search["home"] : undefined,
  }),
  head: ({ match }) => {
    const home = match.search.home ? homeById(match.search.home) : defaultHome;
    if (!home || home.status === "removed") {
      return { meta: [{ title: "Home not available | Instayhomes" }, { name: "robots", content: "noindex" }] };
    }
    const uni = universityById(home.universities[0]?.id);
    const near = uni ? ` near ${uni.short}` : "";
    const cover = home.photos[0]?.src ?? "";
    return {
      meta: [
        { title: `${home.title}${near} | Instayhomes` },
        { name: "description", content: `${home.type} in ${placeName(home)}${near}, from ${formatKwacha(homeFromPrice(home))} a month. Verified landlord, covered by our Money-back Promise.` },
        { property: "og:title", content: `${home.title} | Instayhomes` },
        { property: "og:description", content: `Rooms from ${formatKwacha(homeFromPrice(home))} a month in ${placeName(home)}.` },
        { property: "og:type", content: "website" },
        { property: "og:image", content: cover },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: cover },
      ],
    };
  },
  component: ListingPage,
});

type PhotoSection = {
  id: string;
  title: string;
  photos: Photo[];
};

const genderLabel: Record<Gender, string> = {
  mixed: "Male & female spaces",
  male: "Male spaces only",
  female: "Female spaces only",
};

const amenities = [
  { icon: Wifi, label: "Wi-Fi" },
  { icon: CookingPot, label: "Shared kitchen" },
  { icon: WashingMachine, label: "Laundry area" },
  { icon: BedDouble, label: "Furnished rooms" },
  { icon: Sofa, label: "Common room" },
  { icon: KeyRound, label: "Secure gate and guard" },
  { icon: Sparkles, label: "Weekly cleaning of shared areas" },
  { icon: HomeIcon, label: "Borehole water" },
];

const houseRules = [
  { icon: LogIn, label: "Move in from 08:00" },
  { icon: LogOut, label: "Gate closes at 22:00" },
  { icon: CigaretteOff, label: "No smoking inside" },
  { icon: Volume2, label: "Quiet hours: 22:00–06:00" },
  { icon: PawPrint, label: "No pets" },
  { icon: Users, label: "Visitors until 20:00" },
];

type LightboxState = {
  title: string;
  photos: Photo[];
  index: number;
};

/** "+260 97 123 4545" → "+260 97 ••• ••45": enough to look real, not enough to use. */
const maskNumber = (number: string) => {
  const [country, prefix, ...rest] = number.split(" ");
  const tail = rest.join("");
  return `${country} ${prefix} ••• ••${tail.slice(-2)}`;
};

// Press feedback shared by every button on the page (emil-design-eng: buttons must feel heard).
const press = "transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]";

/** Picks the home from ?home=, then shows it, or the state for a missing or removed home. */
function ListingPage() {
  const { home: homeId } = Route.useSearch();
  const dataMode = useDataMode();
  const home = homeId ? homeById(homeId) : defaultHome;

  if (dataMode === "loading") return <ListingShell><ListingSkeleton /></ListingShell>;
  if (dataMode === "error") return <ListingShell><LoadError what="this home" /></ListingShell>;
  if (!home) return <ListingShell><HomeUnavailable home={null} /></ListingShell>;
  if (home.status === "removed") return <ListingShell><HomeUnavailable home={home} /></ListingShell>;
  return <HomeDetails key={home.id} home={home} />;
}

function ListingShell({ children }: { children: ReactNode }) {
  const dataMode = useDataMode();
  return (
    <div className="min-h-svh bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-12">{children}</main>
      <SiteFooter />
      <DataToggle mode={dataMode} />
    </div>
  );
}

function ListingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading this home" className="animate-pulse">
      <div className="-mx-4 h-72 bg-muted sm:mx-0 sm:h-[340px] sm:rounded-xl" />
      <div className="mx-auto mt-6 h-8 w-3/4 rounded bg-muted lg:mx-0 lg:w-1/2" />
      <div className="mx-auto mt-3 h-4 w-1/2 rounded bg-muted lg:mx-0 lg:w-1/4" />
      <div className="mt-8 flex items-center gap-4">
        <div className="size-14 rounded-full bg-muted" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-40 rounded bg-muted" />
          <div className="h-3.5 w-56 rounded bg-muted" />
        </div>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-72 rounded-xl bg-muted" />)}
      </div>
    </div>
  );
}

/** The home was taken down, or the link is wrong: say so plainly and offer similar homes. */
function HomeUnavailable({ home }: { home: Home | null }) {
  const similar = home ? similarHomes(home) : similarHomes(defaultHome).concat(defaultHome).slice(0, 3);
  const uni = home ? universityById(home.universities[0]?.id) : null;
  return (
    <div className="pt-6 md:pt-12">
      <div className="mx-auto flex max-w-lg flex-col items-center text-center">
        {home?.photos[0] ? (
          <img src={home.photos[0].src} alt="" className="size-24 rounded-2xl object-cover grayscale" />
        ) : (
          <span className="flex size-20 items-center justify-center rounded-full bg-muted">
            <SearchX className="size-8 text-muted-foreground" />
          </span>
        )}
        <h1 className="mt-6 text-[28px] font-extrabold leading-[1.05] tracking-[-0.045em] md:text-4xl">
          {home ? "This home is no longer listed" : "We couldn't find this home"}
        </h1>
        <p className="mt-2 text-[15px] text-muted-foreground">
          {home
            ? `The landlord has taken ${home.title} down, so it can't be booked. Here are similar homes nearby.`
            : "The link may be wrong or out of date. Here are some homes you can look at instead."}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link
            to="/search"
            search={uni ? { university: uni.id } : {}}
            className={`inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 ${press}`}
          >
            {uni ? `More homes near ${uni.short}` : "Search homes"}
          </Link>
        </div>
      </div>
      <h2 className="mt-14 text-xl font-extrabold tracking-[-0.035em]">Similar homes</h2>
      <div className="mt-5 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {similar.map((h) => <HomeCard key={h.id} card={homeCard(h)} />)}
      </div>
    </div>
  );
}

function HomeDetails({ home: baseHome }: { home: Home }) {
  const dataMode = useDataMode();
  const listing = pickListing(dataMode, baseHome);
  const home = listing;
  const listingRooms = listing.rooms;
  const openRooms = listingRooms.filter((room) => room.availableRooms > 0);
  const roomsLeft = openRooms.reduce((total, room) => total + room.availableRooms, 0);
  const soonest = openRooms.find((room) => room.available === "Available now") ?? openRooms[0] ?? null;
  const fromPrice = Math.min(...(openRooms.length ? openRooms : listingRooms).map((room) => room.price));

  const { contact, plan, sheet } = useContactLandlord(baseHome);
  const generalPhotos = home.photos;
  // The photo strip uses the home's photos first, then room photos, so it's never half empty.
  const stripPhotos = [...home.photos, ...home.rooms.flatMap((r) => r.images)].filter((p, i, all) => all.findIndex((q) => q.src === p.src) === i).slice(0, 5);
  const saved = useSavedIds().includes(home.id);
  const toggleSave = () => toggleSaved(home.id);
  const router = useRouter();

  // Remember this home for "Continue where you left off" on the home page.
  useEffect(() => {
    if (dataMode !== "demo") return;
    rememberListing({
      homeId: baseHome.id,
      href: `/listing?home=${baseHome.id}`,
      title: baseHome.title,
      area: placeName(baseHome),
      image: baseHome.photos[0]?.src ?? "",
      fromPrice: formatKwacha(homeFromPrice(baseHome)),
      available: homeOpenRooms(baseHome)[0]?.available ?? "Fully booked",
    });
  }, [dataMode, baseHome]);

  // Load the payment page's code in the background, so "Ask" opens it instantly.
  useEffect(() => {
    void router.preloadRoute({ to: "/plans" }).catch(() => undefined);
  }, [router]);
  const [roomGalleryId, setRoomGalleryId] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const roomGallery = listingRooms.find((room) => room.id === roomGalleryId);
  const fullScreenOpen = galleryOpen || Boolean(roomGallery) || Boolean(lightbox);

  const gallerySections: PhotoSection[] = [
    { id: "general", title: "General photos", photos: generalPhotos },
    ...listingRooms
      .filter((room) => room.images.length > 0)
      .map((room) => ({ id: room.id, title: room.name, photos: room.images })),
  ];

  const contactAbout = (room: Room | null) => {
    setRoomGalleryId(null);
    contact(room);
  };

  useEffect(() => {
    if (!fullScreenOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (lightbox) setLightbox(null);
      else if (roomGalleryId) setRoomGalleryId(null);
      else setGalleryOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [fullScreenOpen, lightbox, roomGalleryId]);

  const shareListing = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch {
      setShared(false);
    }
  };

  return (
    <div className="min-h-svh bg-background pb-24 text-foreground lg:pb-0">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-0 sm:px-12 sm:pt-5">
        {/* Above the photos on desktop: only where you are, and share / save. */}
        <div className="hidden items-center justify-between gap-4 sm:flex">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <Link to="/search" className="flex items-center gap-1 hover:text-foreground hover:underline">
              <ArrowLeft className="size-3.5" /> Search
            </Link>
            <ChevronRight className="size-3" />
            <Link to="/search" search={home.universities[0] ? { university: home.universities[0].id } : {}} className="hover:text-foreground hover:underline">{home.city}</Link>
            <ChevronRight className="size-3" />
            <span className="truncate text-foreground">{home.shortTitle}</span>
          </nav>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={shareListing} className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted ${press}`}>
              <Share2 className="size-4" /> {shared ? "Link copied" : "Share"}
            </button>
            <button
              type="button"
              aria-pressed={saved}
              onClick={toggleSave}
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium hover:bg-muted ${press}`}
            >
              <Heart className={`size-4 ${saved ? "fill-primary text-primary" : ""}`} /> {saved ? "Saved" : "Save"}
            </button>
          </div>
        </div>

        <div className="flex flex-col">
          <section aria-label="Property photos" className="relative -mx-4 sm:mx-0 sm:mt-4">
            <div className="flex h-72 snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:hidden">
              {stripPhotos.map((photo, index) => (
                <button
                  key={photo.src}
                  type="button"
                  aria-label={`Open photo ${index + 1} of ${stripPhotos.length}`}
                  onClick={() => setLightbox({ title: "Photos", photos: stripPhotos, index })}
                  className="h-full w-[88%] shrink-0 snap-center overflow-hidden"
                >
                  <img src={photo.src} alt={photo.alt} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>

            <div className="absolute left-4 top-4 z-10 sm:hidden">
              <Link to="/search" aria-label="Back to search" className={`flex size-10 items-center justify-center rounded-full bg-background shadow-md ${press}`}>
                <ArrowLeft className="size-5" />
              </Link>
            </div>
            <div className="absolute right-4 top-4 z-10 flex gap-2 sm:hidden">
              <button type="button" aria-label={shared ? "Link copied" : "Share this home"} onClick={shareListing} className={`flex size-10 items-center justify-center rounded-full bg-background shadow-md ${press}`}>
                {shared ? <Check className="size-4 text-emerald-600" /> : <Share2 className="size-4" />}
              </button>
              <button type="button" aria-label={saved ? "Remove this home from saved homes" : "Save this home"} aria-pressed={saved} onClick={toggleSave} className={`flex size-10 items-center justify-center rounded-full bg-background shadow-md ${press}`}>
                <Heart className={`size-4 ${saved ? "fill-primary text-primary" : ""}`} />
              </button>
            </div>

            <div
              className={`hidden h-[340px] grid-rows-2 gap-2 overflow-hidden rounded-xl sm:grid ${
                stripPhotos.length >= 5 ? "grid-cols-4" : stripPhotos.length >= 3 ? "grid-cols-3" : stripPhotos.length === 2 ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              <button type="button" onClick={() => setGalleryOpen(true)} className={`row-span-2 h-full w-full overflow-hidden ${stripPhotos.length >= 3 ? "col-span-2" : ""}`}>
                {stripPhotos[0] && <img src={stripPhotos[0].src} alt={stripPhotos[0].alt} className="h-full w-full object-cover transition-transform duration-300 ease-out hover:scale-[1.02]" />}
              </button>
              {stripPhotos.slice(1, stripPhotos.length >= 5 ? 5 : stripPhotos.length === 2 ? 2 : 3).map((photo, i, list) => (
                <button key={photo.src} type="button" onClick={() => setGalleryOpen(true)} className={`h-full w-full overflow-hidden ${list.length === 1 ? "row-span-2" : ""}`}>
                  <img src={photo.src} alt={photo.alt} className="h-full w-full object-cover transition-transform duration-300 ease-out hover:scale-[1.02]" />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className={`absolute bottom-4 right-4 flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-xs font-semibold shadow-sm hover:bg-muted ${press}`}
            >
              <Expand className="size-4" /> All {gallerySections.reduce((total, section) => total + section.photos.length, 0)} photos
            </button>
          </section>
        </div>

        <div className="mt-5 grid gap-10 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
          <div className="min-w-0 pb-8">
            {/* Clean stack: what it is, where, when you can move in, what it's like, why trust it. */}
            <h1 className="max-w-3xl text-balance text-center text-[26px] font-extrabold leading-[1.05] tracking-[-0.045em] sm:text-4xl lg:text-left">{listing.title}</h1>
            {/* Phones and tablets: centred, location and gender side by side, availability below.
                Desktop: location, availability and gender on one left-aligned line. */}
            <div className="mt-2 flex flex-col items-center gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5 lg:gap-y-2">
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 lg:contents">
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground lg:order-1">
                  <MapPin className="size-4 shrink-0" /> {placeName(home)}
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm lg:order-3">
                  <Users className="size-3.5 text-muted-foreground" /> {genderLabel[home.gender]}
                </span>
              </div>
              <div className="lg:order-2">
                {soonest ? (
                  <Availability
                    available={soonest.available}
                    left={roomsLeft}
                    leftLabel={(count) => `${count} rooms left`}
                    className="text-base lg:text-sm"
                  />
                ) : (
                  <p className="text-base font-medium text-muted-foreground lg:text-sm">Fully booked right now</p>
                )}
              </div>
            </div>
            <TenantProtectionLink className={`mx-auto mt-5 flex max-w-sm items-center gap-3 rounded-xl border p-3 hover:border-foreground/30 lg:hidden ${press} w-full text-left`}>
              <VerifiedIcon className="size-7 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">Verified landlord</span>
                <span className="block text-xs text-muted-foreground">Covered by our Money-back Promise</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </TenantProtectionLink>
          </div>

            <LandlordRow home={home} hasPlus={Boolean(plan)} onMessage={() => contactAbout(null)} />

            <section aria-labelledby="room-heading" className="pb-8">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="room-heading" className="text-xl font-extrabold tracking-[-0.035em]">Rooms</h2>
                <p className="shrink-0 text-sm text-muted-foreground">
                  {listingRooms.length} {listingRooms.length === 1 ? "room type" : "room types"}
                </p>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:gap-3 xl:grid-cols-3">
                {listingRooms.map((room) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    onAsk={() => contactAbout(room)}
                    onOpenPhotos={() => setRoomGalleryId(room.id)}
                  />
                ))}
              </div>
            </section>

            <section className="border-b py-8">
              <h2 className="text-xl font-extrabold tracking-[-0.035em]">About this home</h2>
              <p className="mt-3 max-w-prose text-sm leading-7 text-muted-foreground">
                {home.about}
              </p>
            </section>

            <section className="border-b py-8">
              <h2 className="text-xl font-extrabold tracking-[-0.035em]">What this place offers</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {amenities.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-3 text-sm"><Icon className="size-5 shrink-0 text-muted-foreground" /> {label}</li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="universities-heading" className="border-b py-8">
              <h2 id="universities-heading" className="text-xl font-extrabold tracking-[-0.035em]">Nearby universities</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {home.universities.map(({ id, distance }) => (
                  <li key={id}>
                    <Link to="/search" search={{ university: id }} className="flex items-center justify-between gap-4 text-sm hover:underline">
                      <span className="min-w-0">{universityById(id)?.name ?? id}</span>
                      <span className="shrink-0 font-medium tabular-nums">{distance}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="py-8">
              <h2 className="text-xl font-extrabold tracking-[-0.035em]">House rules</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {houseRules.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-3 text-sm"><Icon className="size-5 shrink-0 text-muted-foreground" /> {label}</li>
                ))}
              </ul>
            </section>

            <section className="flex flex-col gap-3 rounded-xl bg-muted p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-bold">Something not right?</p>
                <p className="text-sm text-muted-foreground">Fake, already taken or not as shown. Our team checks every report.</p>
              </div>
              <ReportHomeButton home={home} className="shrink-0" />
            </section>
          </div>

          <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
            <div className="rounded-xl border bg-card p-6 shadow-soft">
              <p className="text-2xl font-bold tabular-nums">
                <span className="text-sm font-normal text-muted-foreground">From </span>K{fromPrice.toLocaleString("en")}
                <span className="text-sm font-normal text-muted-foreground"> / month</span>
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">{home.bills}</p>
              {soonest ? (
                <Availability available={soonest.available} left={roomsLeft} leftLabel={(count) => `${count} rooms left`} className="mt-3" />
              ) : (
                <p className="mt-3 text-sm font-medium text-muted-foreground">Fully booked right now</p>
              )}
              <dl className="mt-5 space-y-2.5 border-y py-4 text-sm">
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Deposit</dt><dd className="font-medium">{home.deposit}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Minimum stay</dt><dd className="font-medium">{home.minStay}</dd></div>
              </dl>
              <button type="button" onClick={() => contactAbout(null)} className={`mt-5 w-full ${whatsappButton}`}>
                {home.landlord.whatsapp ? <><WhatsAppIcon /> Chat with landlord</> : <><Phone className="size-4" /> Contact landlord</>}
              </button>
              <PlusHint home={home} className="mt-2 justify-center text-center" />
              <p className="mt-4 text-xs leading-5 text-muted-foreground">
                Move-in date, length of stay and viewing are agreed with the landlord in the chat.
              </p>
              <TenantProtectionLink className={`group mt-5 flex w-full items-center gap-3 border-t pt-4 text-left ${press}`}>
                <VerifiedIcon className="size-6 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">Verified landlord</span>
                  <span className="block text-xs text-muted-foreground">Covered by our Money-back Promise</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
              </TenantProtectionLink>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />

      {/* Phone bar: starting price and the one action. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="whitespace-nowrap text-lg font-bold tabular-nums">
              <span className="text-xs font-normal text-muted-foreground">From </span>K{fromPrice.toLocaleString("en")}
              <span className="text-xs font-normal text-muted-foreground"> / month</span>
            </p>
            <PlusHint home={home} short />
          </div>
          <button type="button" onClick={() => contactAbout(null)} className={cn("shrink-0", whatsappButton, "rounded-lg py-4")}>
            {home.landlord.whatsapp ? <><WhatsAppIcon /> Chat with landlord</> : <><Phone className="size-4" /> Contact landlord</>}
          </button>
        </div>
      </div>

      {galleryOpen && (
        <PhotoGalleryDialog
          title={home.shortTitle}
          sections={gallerySections}
          onClose={() => setGalleryOpen(false)}
          onOpenPhoto={(section, index) => setLightbox({ title: section.title, photos: section.photos, index })}
        />
      )}

      {roomGallery && (
        <PhotoGalleryDialog
          title={roomGallery.name}
          sections={[{ id: roomGallery.id, title: `${roomGallery.shortName} photos`, photos: roomGallery.images }]}
          onClose={() => setRoomGalleryId(null)}
          onOpenPhoto={(section, index) => setLightbox({ title: section.title, photos: section.photos, index })}
          footer={
            roomGallery.availableRooms > 0 ? (
              <button type="button" onClick={() => contactAbout(roomGallery)} className={`w-full ${whatsappButton}`}>
                <WhatsAppIcon /> Ask about {roomGallery.shortName} · K{roomGallery.price.toLocaleString("en")} / month
              </button>
            ) : null
          }
        />
      )}

      {lightbox && <Lightbox state={lightbox} onClose={() => setLightbox(null)} />}
      {sheet}

      <DataToggle mode={dataMode} />
    </div>
  );
}

function RoomPhoto({ room, className = "" }: { room: Room; className?: string }) {
  const [failed, setFailed] = useState(false);
  const first = room.images[0];
  if (!first || failed) {
    return (
      <span className={`flex items-center justify-center bg-muted text-muted-foreground ${className}`}>
        <HomeIcon className="size-6 opacity-60" />
      </span>
    );
  }
  return <img src={first.src} alt={first.alt} onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}

function RoomCard({ room, onAsk, onOpenPhotos }: { room: Room; onAsk: () => void; onOpenPhotos: () => void }) {
  const bookedOut = room.availableRooms === 0;
  const photoCount = room.images.length;
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-xl border ${bookedOut ? "opacity-60" : ""}`}>
      <button
        type="button"
        disabled={photoCount === 0}
        aria-label={photoCount ? `View ${photoCount} photos of ${room.shortName}` : `${room.shortName} has no photos yet`}
        onClick={onOpenPhotos}
        className="group relative block w-full overflow-hidden text-left"
      >
        <RoomPhoto room={room} className="aspect-[16/10] w-full transition-transform duration-300 ease-out group-hover:scale-[1.02] sm:aspect-[4/3] lg:aspect-[16/10]" />
        <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-md bg-background/95 px-2.5 py-1.5 text-xs font-semibold shadow-sm">
          <Expand className="size-3.5" /> {photoCount === 0 ? "Photos soon" : photoCount === 1 ? "1 photo" : `${photoCount} photos`}
        </span>
      </button>
      <div className="flex flex-1 flex-col p-4 lg:p-3">
        <h3 className="line-clamp-2 font-bold" title={room.name}>{room.shortName}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{room.bed} · {room.size} · {room.floor}</p>
        <p className="mt-3 text-xl font-bold tabular-nums lg:mt-2 lg:text-lg">
          K{room.price.toLocaleString("en")}
          <span className="text-xs font-normal text-muted-foreground"> / month</span>
        </p>
        <Availability available={room.available} left={room.availableRooms} leftLabel={(count) => `${count} left`} className="mb-4 mt-1 lg:mb-3" />
        <button
          type="button"
          disabled={bookedOut}
          onClick={onAsk}
          className={`mt-auto flex w-full items-center justify-center gap-2 rounded-md border px-4 py-2.5 lg:py-2 text-sm font-semibold text-[#128C4A] hover:bg-[#128C4A]/5 disabled:cursor-not-allowed disabled:text-muted-foreground ${press}`}
        >
          {bookedOut ? "Fully booked" : <><WhatsAppIcon /> Ask about this room</>}
        </button>
      </div>
    </article>
  );
}

// Full-screen viewer built on native scroll-snap: swipe on touch, arrows and keys on desktop.
// The browser's own scroll physics beat a hand-rolled gesture (mobile-native §9).
function Lightbox({ state, onClose }: { state: LightboxState; onClose: () => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(state.index);
  const count = state.photos.length;

  useEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: state.index * track.clientWidth, behavior: "instant" });
  }, [state.index]);

  const go = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    const next = (index + direction + count) % count;
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  return (
    <div role="dialog" aria-modal="true" aria-label={`${state.title} image viewer`} className="fixed inset-0 z-[70] flex flex-col bg-neutral-950 text-white animate-in fade-in duration-200 ease-out">
      <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{state.title}</p>
          <p className="mt-0.5 text-xs tabular-nums text-white/70">{index + 1} / {count}</p>
        </div>
        <button autoFocus type="button" aria-label="Close image viewer" onClick={onClose} className={`shrink-0 rounded-full border border-white/30 p-2 hover:bg-white/10 ${press}`}>
          <X className="size-5" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        <div
          ref={trackRef}
          onScroll={(event) => {
            const track = event.currentTarget;
            setIndex(Math.round(track.scrollLeft / track.clientWidth));
          }}
          className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        >
          {state.photos.map((photo) => (
            <div key={photo.src} className="flex h-full w-full shrink-0 snap-center items-center justify-center px-2 pb-6 sm:px-20">
              <img src={photo.src} alt={photo.alt} draggable={false} className="max-h-full max-w-full select-none object-contain" />
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={`absolute left-6 top-1/2 hidden -translate-y-1/2 rounded-full border border-white/30 bg-black/30 p-2.5 hover:bg-white/10 sm:block ${press}`}>
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => go(1)} className={`absolute right-6 top-1/2 hidden -translate-y-1/2 rounded-full border border-white/30 bg-black/30 p-2.5 hover:bg-white/10 sm:block ${press}`}>
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>
      <p className="px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-white/70">{state.photos[index]?.alt}</p>
    </div>
  );
}

function PhotoGalleryDialog({
  title,
  sections,
  onClose,
  onOpenPhoto,
  footer,
}: {
  title: string;
  sections: PhotoSection[];
  onClose: () => void;
  onOpenPhoto: (section: PhotoSection, index: number) => void;
  footer?: ReactNode;
}) {
  const photoCount = sections.reduce((total, section) => total + section.photos.length, 0);

  return (
    <div role="dialog" aria-modal="true" aria-label={`${title} photo gallery`} className="fixed inset-0 z-50 flex flex-col bg-background animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out">
      <div className="flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-8">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{photoCount} photos</p>
        </div>
        <button autoFocus type="button" aria-label="Close photo gallery" onClick={onClose} className={`shrink-0 rounded-full border p-2 hover:bg-muted ${press}`}><X className="size-5" /></button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-4xl px-5 py-7 sm:px-8 sm:py-10">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={`gallery-${section.id}`} className="mb-10 last:mb-0">
              <div className="mb-4 flex items-end justify-between gap-4">
                <h2 id={`gallery-${section.id}`} className="text-lg font-extrabold tracking-[-0.03em]">{section.title}</h2>
                <p className="shrink-0 text-xs text-muted-foreground">{section.photos.length} photos</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {section.photos.map((photo, index) => (
                  <button
                    key={photo.src}
                    type="button"
                    aria-label={`Enlarge ${photo.alt}`}
                    onClick={() => onOpenPhoto(section, index)}
                    className={`overflow-hidden bg-muted ${index === 0 ? "col-span-2" : "col-span-1"}`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      className={`w-full object-cover transition-transform duration-300 ease-out hover:scale-[1.02] ${index === 0 ? "aspect-[16/8]" : "aspect-[4/3]"}`}
                    />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      {footer && (
        <div className="border-t bg-background px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-8">
          <div className="mx-auto max-w-4xl">{footer}</div>
        </div>
      )}
    </div>
  );
}

/** Who you'd be talking to, above the rooms. The number stays partly hidden until you have Plus. */
function LandlordRow({ home, hasPlus, onMessage }: { home: Home; hasPlus: boolean; onMessage: () => void }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const { landlord } = home;
  const years = landlord.years;
  const number = landlord.whatsapp || landlord.phone;
  return (
    <section aria-labelledby="landlord-heading" className="pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span className="relative size-14 shrink-0">
            {photoFailed ? (
              <span className="flex size-14 items-center justify-center rounded-full bg-muted text-lg font-semibold">
                {landlord.firstName.charAt(0)}
              </span>
            ) : (
              <img
                src={landlord.photo}
                alt={`${landlord.firstName}, the landlord`}
                onError={() => setPhotoFailed(true)}
                className="size-14 rounded-full object-cover"
              />
            )}
            <span className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full bg-background">
              <VerifiedIcon className="size-5" />
            </span>
          </span>
          <div className="min-w-0">
            <h2 id="landlord-heading" className="text-lg font-extrabold tracking-[-0.03em]">Listed by {landlord.firstName}</h2>
            <p className="text-sm text-muted-foreground">
              {/* Tap the badge to see what "verified" means for this landlord. */}
              <Popover>
                <PopoverTrigger className="inline-flex items-center gap-1 font-medium text-foreground underline decoration-dotted underline-offset-4">
                  <VerifiedIcon className="size-4 shrink-0" /> Verified landlord
                </PopoverTrigger>
                <PopoverContent align="start" className="w-72 text-sm">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <VerifiedIcon className="size-4 shrink-0" /> What we checked
                  </p>
                  <p className="mt-1.5 text-muted-foreground">
                    Before this home went live, we checked {landlord.firstName}'s NRC and proof they own or manage it, and reviewed the photos.
                  </p>
                  <p className="mt-2 text-muted-foreground">Still, see the room before you pay any rent or deposit.</p>
                </PopoverContent>
              </Popover>{" "}
              · {years} {years === 1 ? "year" : "years"} on Instayhomes
            </p>
            {/* One number for WhatsApp and calls. With Plus it's tappable to call. */}
            <p className="mt-1 flex items-center gap-1.5 text-sm">
              {landlord.whatsapp && <WhatsAppIcon className="size-3.5 text-[#128C4A]" />}
              <Phone className="size-3.5 text-muted-foreground" aria-hidden />
              <span className="sr-only">{landlord.whatsapp ? "WhatsApp or call:" : "Calls only:"}</span>
              {hasPlus ? (
                <a href={`tel:${number.replace(/\s/g, "")}`} className="font-medium tabular-nums underline-offset-4 hover:underline">
                  {number}
                </a>
              ) : (
                <>
                  <span className="font-medium tabular-nums">{maskNumber(number)}</span>
                  <MessageCircle className="size-3.5 text-muted-foreground" aria-label="Shown when you have Plus" />
                </>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onMessage}
          className={
            hasPlus
              ? `shrink-0 sm:w-auto lg:hidden ${whatsappButton}`
              : `inline-flex shrink-0 items-center lg:hidden justify-center gap-2 rounded-md border-2 px-5 py-3 text-sm font-semibold text-[#128C4A] hover:bg-[#128C4A]/5 ${press}`
          }
        >
          {home.landlord.whatsapp ? <WhatsAppIcon /> : <Phone className="size-4" />} {home.landlord.whatsapp ? "Message landlord" : "Contact landlord"}
        </button>
      </div>
    </section>
  );
}
