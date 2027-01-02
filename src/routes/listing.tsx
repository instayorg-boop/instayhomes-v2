import { abs, breadcrumbLd, canonical, homeLd, shareImage } from "@/lib/seo";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CaretRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  Home as HomeIcon,
  Phone,
  Lock,
  MapPin,
  Share2,
  UserRound,
  Users,
  SearchX,
  X,
} from "@/components/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePostHog } from "@posthog/react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { VerifiedIcon } from "@/components/verified-badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { TenantProtectionLink } from "@/components/tenant-protection";
import { tiktokTrack } from "@/lib/tiktok-pixel";
import { SiteHeader } from "@/components/site-header";
import { Availability } from "@/components/availability";
import {
  fullButton,
  PlusHint,
  useContactLandlord,
  whatsappButton,
} from "@/components/contact-landlord";
import { WhyPayLink } from "@/components/why-pay-link";
import { AccessReassurance, ViewingSteps } from "@/components/access-explainer";
import { VideoPlayer, VideoTile, VideoTourButton } from "@/components/video-tour";
import { HomeCard } from "@/components/home-card";
import { WatermarkedPhoto } from "@/components/watermarked-photo";
import { RentCurrencyControl, RentPrice } from "@/components/rent-currency";
import { LoadError } from "@/components/load-error";
import { button, link as inlineLink } from "@/components/calm-ui";
import { PagePanel } from "@/components/page-bits";
import { ReportHomeButton } from "@/components/report-home";
import { toggleSaved, useSavedIds } from "@/lib/activity";
import {
  formatKwacha,
  fromPrice as homeFromPrice,
  homeById,
  homeCard,
  isCatalogReady,
  isFullyBooked,
  openRooms as homeOpenRooms,
  placeName,
  searchHomes,
  seedHome,
  similarHomes,
  useCatalog,
  type Gender,
  type Home,
  type Photo,
  type Room,
} from "@/lib/homes";
import { universityById, useUniversities } from "@/lib/universities";
import { dbConfigured, supabase } from "@/lib/db/client";
import { fetchLiveHome, getApproxGeo } from "@/lib/db/homes";
import { UniversityMark } from "@/components/university-mark";
import { cn } from "@/lib/utils";
import { listingFeatureIcon } from "@/lib/listing-feature-icons";
import { useIsMobile } from "@/hooks/use-mobile";
import { markNotFound } from "@/lib/not-found-status";
import { rememberListing } from "@/lib/recent";
import {
  homeDepositSummary,
  roomDeposit,
  roomDepositAmount,
  parseKwachaAmount,
  roomPriceBasis,
  travelTimeLabel,
} from "@/lib/rental-clarity";

const DEFAULT_OFFERS = [
  "Wi-Fi",
  "Shared kitchen",
  "Laundry area",
  "Furnished rooms",
  "Common room",
  "Secure gate and guard",
  "Weekly cleaning of shared areas",
  "Borehole water",
];
const DEFAULT_RULES = [
  "Move in from 08:00",
  "Gate closes at 22:00",
  "No smoking inside",
  "Quiet hours: 22:00–06:00",
  "No pets",
  "Visitors until 20:00",
];

type ListingSearch = { home?: string | undefined };

export const Route = createFileRoute("/listing")({
  validateSearch: (search: Record<string, unknown>): ListingSearch => ({
    home: typeof search["home"] === "string" ? search["home"] : undefined,
  }),
  // The home is read on the server (anon read of a live listing) so the first HTML has its meta
  // and content. The landlord's contact is never part of this: it loads in the browser.
  loaderDeps: ({ search }) => ({ home: search.home }),
  // The nearest university's names are read too, so the title's "near UNZA" and the structured
  // data's nearest university are in the first HTML (the browser's university list is empty on
  // the server).
  loader: async ({
    deps,
  }): Promise<{
    home: Home | null;
    nearShort: string | null;
    nearName: string | null;
    /** The database answered and has no such live home (not set when the read failed). */
    missing?: boolean;
  }> => {
    if (!deps.home || !dbConfigured) {
      if (!deps.home) markNotFound();
      return { home: null, nearShort: null, nearName: null, missing: !deps.home };
    }
    try {
      const found = await fetchLiveHome(deps.home);
      if (!found) {
        markNotFound();
        return { home: null, nearShort: null, nearName: null, missing: true };
      }
      // The rounded position only (the exact one stays on the server). A failure costs only the
      // structured data's geo, so it doesn't hide the home.
      const approxGeo = await getApproxGeo({ data: { listingId: found.id } }).catch(() => null);
      const home = approxGeo ? { ...found, approxGeo } : found;
      const nearId = home.universities[0]?.id;
      if (!nearId) return { home, nearShort: null, nearName: null };
      const uni = await supabase
        .from("universities")
        .select("short, name")
        .eq("id", nearId)
        .maybeSingle();
      if (uni.error) console.warn("Could not load this home's university.", uni.error);
      return { home, nearShort: uni.data?.short ?? null, nearName: uni.data?.name ?? null };
    } catch (error) {
      console.warn("Could not load this home on the server.", error);
      return { home: null, nearShort: null, nearName: null };
    }
  },
  head: ({ match, loaderData }) => {
    const home = loaderData?.home ?? (match.search.home ? homeById(match.search.home) : null);
    // Not in the database and not in the catalog yet: nothing to describe.
    if (!home && match.search.home && !loaderData?.missing && !isCatalogReady()) {
      return { meta: [{ title: "Student home | Instay Homes" }] };
    }
    if (!home || home.status === "removed") {
      return {
        meta: [
          { title: "Home not available | Instay Homes" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const fromLoader = loaderData?.home?.id === home.id ? loaderData : null;
    const nearUni = universityById(home.universities[0]?.id);
    const short = fromLoader?.nearShort ?? nearUni?.short;
    const near = short ? ` near ${short}` : "";
    const nearName = fromLoader?.nearName ?? nearUni?.name;
    const nearestUniversity =
      nearName && home.universities[0]
        ? { name: nearName, distance: home.universities[0].distance }
        : null;
    const path = `/listing?home=${encodeURIComponent(home.id)}`;
    const fromPrice = formatKwacha(homeFromPrice(home));
    // What a shared link shows (WhatsApp, Facebook, X): the cover photo, the name and the facts a
    // student decides on. Only the area, never the exact position or the landlord's contact.
    const shareTitle = `${home.title}${near} | Instay Homes`;
    const distance = home.universities[0]?.distance;
    const shareDescription = [
      `${home.type} in ${placeName(home)}${short && distance ? `, ${distance} from ${short}` : ""}.`,
      `Rooms from ${fromPrice} a month.`,
      home.landlordVerified ? "Verified landlord." : "",
      "Browse free on Instay Homes.",
    ]
      .filter(Boolean)
      .join(" ");
    const cover = home.photos[0];
    const image = cover ? shareImage(cover.src) : "";
    const imageAlt = cover?.alt || home.title;
    return {
      links: [canonical(path)],
      scripts: [
        homeLd({ ...home, fromPrice: homeFromPrice(home), nearestUniversity }),
        breadcrumbLd([
          ["Home", "/"],
          ["Search", "/search"],
          [home.title, path],
        ]),
      ],
      meta: [
        { title: shareTitle },
        {
          name: "description",
          content: `${home.type} in ${placeName(home)}${near}, from ${fromPrice} a month. ${home.landlordVerified ? "Verified landlord, c" : "C"}overed by our Money-back Promise.`,
        },
        { property: "og:title", content: shareTitle },
        { property: "og:description", content: shareDescription },
        { property: "og:type", content: "website" },
        { property: "og:url", content: abs(path) },
        { property: "og:site_name", content: "Instay Homes" },
        ...(image
          ? [
              { property: "og:image", content: image },
              { property: "og:image:alt", content: imageAlt },
              { name: "twitter:image", content: image },
              { name: "twitter:image:alt", content: imageAlt },
            ]
          : []),
        { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
        { name: "twitter:title", content: shareTitle },
        { name: "twitter:description", content: shareDescription },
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

/** Lists that can grow past a screenful show this many, then "Show all". */
const LIST_LIMIT = { offers: 8, rules: 6, universities: 4, rooms: 6 } as const;
/** About text longer than this is cut to a few lines with "Read more". */
const ABOUT_LIMIT = 360;

type LightboxState = {
  title: string;
  photos: Photo[];
  index: number;
};

/** "+260 97 123 4545" → "+260 97 ••• ••45": enough to look real, not enough to use.
 *  Works on any spacing ("0971234545", "+260-97-...") and never shows more than 5 digits. */
const maskNumber = (number: string) => {
  const plus = number.trim().startsWith("+") ? "+" : "";
  const digits = number.replace(/\D/g, "");
  if (digits.length < 7) return "••• •••";
  const country = plus && digits.startsWith("260") ? "+260 " : plus;
  const local = country === "+260 " ? digits.slice(3) : digits;
  return `${country}${local.slice(0, 2)} ••• ••${local.slice(-2)}`;
};

// Press feedback shared by every button on the page (emil-design-eng: buttons must feel heard).
// Keyboard users get a visible ring; mouse and touch presses don't.
const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const press = `transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97] ${focusRing}`;
// Photo tiles sit inside overflow-hidden frames, so their ring is drawn inside the edge.
const photoFocus =
  "outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white";
// Decorative zoom on photos: short, strong ease-out, and only where a mouse can hover.
const photoZoom = "transition-transform duration-250 ease-out hover:scale-[1.02]";

/** Picks the home from ?home=, then shows it, or the state for a missing or removed home. */
function ListingPage() {
  const { home: homeId } = Route.useSearch();
  const loaderData = Route.useLoaderData();
  const loaded = loaderData?.home ?? null;
  const missing = loaderData?.missing === true;
  // Declared before useCatalog so its effect finds the loaded home when it asks for the landlord.
  useEffect(() => {
    if (loaded) seedHome(loaded);
  }, [loaded]);
  const catalog = useCatalog(homeId ? [homeId] : []);
  // With a loaded home there is nothing to wait for: the landlord's details fill in afterwards.
  const inCatalog = homeId ? homeById(homeId) : null;
  const home = loaded ? (inCatalog?.fromDb ? inCatalog : loaded) : inCatalog;

  if (catalog.loading && !loaded && !missing)
    return (
      <ListingShell>
        <ListingSkeleton />
      </ListingShell>
    );
  if (catalog.failed && !home && !missing)
    return (
      <ListingShell>
        <LoadError what="this home" />
      </ListingShell>
    );
  if (!home)
    return (
      <ListingShell>
        <HomeUnavailable home={null} />
      </ListingShell>
    );
  if (home.status === "removed")
    return (
      <ListingShell>
        <HomeUnavailable home={home} />
      </ListingShell>
    );
  return <HomeDetails key={home.id} home={home} />;
}

function ListingShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh bg-page pb-2 text-foreground">
      <SiteHeader />
      <PagePanel>
        <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">{children}</main>
      </PagePanel>
    </div>
  );
}

function ListingSkeleton() {
  return (
    // Waits 120ms so a fast load doesn't flash it.
    <div
      aria-busy="true"
      aria-label="Loading this home"
      className="animate-in fade-in-0 fill-mode-backwards delay-[120ms]"
    >
      <div className="animate-pulse">
        <div className="h-72 rounded-2xl bg-muted sm:h-80" />
        <div className="mt-5 h-7 w-3/4 rounded-md bg-muted lg:w-1/2" />
        <div className="mt-2 h-4 w-1/2 rounded-md bg-muted lg:w-1/4" />
        <div className="mt-6 flex items-center gap-3">
          <div className="size-14 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-40 rounded-md bg-muted" />
            <div className="h-3.5 w-56 rounded-md bg-muted" />
          </div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-muted" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** The home was taken down, or the link is wrong: say so plainly and offer similar homes. */
function HomeUnavailable({ home }: { home: Home | null }) {
  const similar = home ? similarHomes(home) : searchHomes("").slice(0, 3);
  const allUniversities = useUniversities();
  const uni = home ? universityById(home.universities[0]?.id, allUniversities) : null;
  return (
    <div>
      <div className="flex flex-col items-center px-6 py-10 text-center">
        {home?.photos[0] ? (
          <WatermarkedPhoto
            src={home.photos[0].src}
            alt=""
            frameClassName="relative size-24 overflow-hidden rounded-2xl"
            className="size-full object-cover grayscale"
            watermarkClassName="size-7"
          />
        ) : (
          <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
            <SearchX className="size-6" />
          </span>
        )}
        <h1 className="type-title mt-3">
          {home ? "This home is no longer listed" : "We couldn't find this home"}
        </h1>
        <p className="mt-1 max-w-sm text-pretty text-muted-foreground">
          {home
            ? `The landlord has taken ${home.title} down, so it can't be booked.`
            : "The link may be wrong or out of date."}
          {similar.length > 0 &&
            (home
              ? " Here are similar homes nearby."
              : " Here are some homes you can look at instead.")}
        </p>
        <Link
          to="/search"
          search={uni ? { university: uni.id } : {}}
          className={`${button.primary} mt-4`}
        >
          {uni ? `More homes near ${uni.short}` : "Search homes"}
        </Link>
      </div>
      {similar.length > 0 && (
        <>
          <h2 className="type-heading border-t pt-5">{home ? "Similar homes" : "Other homes"}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((h) => (
              <HomeCard key={h.id} card={homeCard(h)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function HomeDetails({ home: baseHome }: { home: Home }) {
  const home = baseHome;
  const allUniversities = useUniversities();
  // Only universities that exist in the database are named (never a bare id).
  const nearbyUniversities = home.universities.filter((u) => universityById(u.id, allUniversities));
  const listingRooms = home.rooms;
  const depositSummary = homeDepositSummary(listingRooms, home.deposit);
  const depositSummaryAmount = parseKwachaAmount(depositSummary);
  const openRooms = listingRooms.filter((room) => room.availableRooms > 0);
  const roomsLeft = openRooms.reduce((total, room) => total + room.availableRooms, 0);
  const soonest =
    openRooms.find((room) => room.available === "Available now") ?? openRooms[0] ?? null;
  const fromPrice = Math.min(
    ...(openRooms.length ? openRooms : listingRooms).map((room) => room.price),
  );

  const { contact, plan, sheet } = useContactLandlord(baseHome);
  // A full home can't be contacted, so its buttons are greyed and say why when tapped.
  const full = isFullyBooked(baseHome);
  const generalPhotos = home.photos;
  // The mobile swiper combines general and room photos; the desktop collage shows up to five items.
  const allPhotos = [...home.photos, ...home.rooms.flatMap((r) => r.images)].filter(
    (p, i, all) => all.findIndex((q) => q.src === p.src) === i,
  );
  const desktopPhotos = allPhotos.slice(0, home.video ? 4 : 5);
  const desktopMediaCount = desktopPhotos.length + (home.video ? 1 : 0);
  const totalMediaCount = allPhotos.length + (home.video ? 1 : 0);
  const desktopThumbnailCount =
    desktopMediaCount >= 5 ? 4 : desktopMediaCount >= 3 ? 2 : desktopMediaCount === 2 ? 1 : 0;
  const desktopThumbnails = desktopPhotos.slice(
    home.video ? 0 : 1,
    (home.video ? 0 : 1) + desktopThumbnailCount,
  );
  const saved = useSavedIds().includes(home.id);
  const posthog = usePostHog();
  const toggleSave = () => {
    toggleSaved(home.id);
    posthog?.capture(saved ? "home_unsaved" : "home_saved", {
      home_id: home.id,
      source: "listing_page",
    });
  };
  const router = useRouter();

  // TikTok: a listing view, so ads can reach people who looked at homes.
  useEffect(() => {
    tiktokTrack("ViewContent", {
      contents: [
        { content_id: baseHome.id, content_type: "product", content_name: baseHome.title },
      ],
      content_type: "product",
    });
  }, [baseHome.id, baseHome.title]);

  // Remember this home for "Continue where you left off" on the home page.
  useEffect(() => {
    rememberListing({
      homeId: baseHome.id,
      href: `/listing?home=${baseHome.id}`,
      title: baseHome.title,
      area: placeName(baseHome),
      image: baseHome.photos[0]?.src ?? "",
      fromPrice: formatKwacha(homeFromPrice(baseHome)),
      available: homeOpenRooms(baseHome)[0]?.available ?? "Fully booked",
    });
  }, [baseHome]);

  // Load the payment page's code in the background, so "Ask" opens it instantly.
  useEffect(() => {
    void router.preloadRoute({ to: "/plans" }).catch(() => undefined);
  }, [router]);
  const [roomGalleryId, setRoomGalleryId] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const videoPoster = home.photos[0]?.src ?? "";

  const roomGallery = listingRooms.find((room) => room.id === roomGalleryId);
  const fullScreenOpen = galleryOpen || Boolean(roomGallery) || Boolean(lightbox) || videoOpen;

  const gallerySections: PhotoSection[] = [
    { id: "general", title: "General photos", photos: generalPhotos },
    ...listingRooms
      .filter((room) => room.images.length > 0)
      .map((room) => ({ id: room.id, title: room.name, photos: room.images })),
  ];
  const photoTotal = allPhotos.length;
  const tidy = (list: string[]) => [...new Set(list.map((item) => item.trim()).filter(Boolean))];
  // The standard sets never stand in for a real home's list: a real home that lists nothing shows no section.
  const offers = tidy(home.offers ?? (home.fromDb ? [] : DEFAULT_OFFERS));
  const rules = tidy(home.rules ?? (home.fromDb ? [] : DEFAULT_RULES));

  const contactLabel = plan
    ? home.landlord.whatsapp
      ? "Chat with landlord"
      : "Contact landlord"
    : "Choose access to contact";
  const scrollToRooms = () =>
    document.getElementById("room-heading")?.scrollIntoView({ behavior: "smooth", block: "start" });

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
      // The topmost layer closes first: video, then photo viewer, then galleries.
      if (videoOpen) setVideoOpen(false);
      else if (lightbox) setLightbox(null);
      else if (roomGalleryId) setRoomGalleryId(null);
      else setGalleryOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [fullScreenOpen, lightbox, roomGalleryId, videoOpen]);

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
    <div className="min-h-svh bg-page pb-36 text-foreground lg:pb-2">
      <SiteHeader />

      <PagePanel>
        <main className="mx-auto max-w-6xl px-4 pb-8 pt-0 sm:px-6 sm:pt-4">
          {/* Above the photos on desktop: only where you are, and share / save. */}
          <div className="hidden items-center justify-between gap-4 sm:flex">
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground"
            >
              <Link
                to="/search"
                className={`flex items-center gap-1 rounded-sm underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline ${focusRing}`}
              >
                <ArrowLeft className="size-3.5" /> Search
              </Link>
              <ChevronRight className="size-3 shrink-0" aria-hidden />
              <Link
                to="/search"
                search={home.universities[0] ? { university: home.universities[0].id } : {}}
                className={`max-w-40 shrink-0 truncate rounded-sm underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline ${focusRing}`}
              >
                {home.city}
              </Link>
              <ChevronRight className="size-3 shrink-0" aria-hidden />
              <span className="truncate text-foreground">{home.shortTitle}</span>
            </nav>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={shareListing} className={button.ghost}>
                <Share2 className="size-4" /> {shared ? "Link copied" : "Share"}
              </button>
              <button
                type="button"
                aria-pressed={saved}
                onClick={toggleSave}
                className={button.ghost}
              >
                <Heart
                  weight={saved ? "fill" : "duotone"}
                  className={`size-4 transition-colors duration-150 ease-out ${saved ? "text-primary" : ""}`}
                />{" "}
                {saved ? "Saved" : "Save"}
              </button>
            </div>
          </div>

          <div className="flex flex-col">
            <section aria-label="Property photos" className="relative -mx-4 sm:mx-0 sm:mt-3">
              {desktopMediaCount === 0 && (
                // No photos yet: one calm block instead of an empty strip and grid.
                <div className="flex h-56 flex-col items-center justify-center gap-2 bg-muted text-muted-foreground sm:h-[260px] sm:rounded-2xl">
                  <HomeIcon className="size-8 opacity-60" aria-hidden />
                  <p className="font-medium">Photos coming soon</p>
                </div>
              )}
              <div className="flex h-72 snap-x snap-mandatory gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] sm:hidden">
                {home.video && (
                  <VideoTile
                    key="video"
                    video={home.video}
                    poster={videoPoster}
                    onClick={() => setVideoOpen(true)}
                    className="h-full w-[88%] shrink-0 snap-center rounded-none"
                  />
                )}
                {allPhotos.map((photo, index) => (
                  <button
                    key={photo.src}
                    type="button"
                    aria-label={`Open photo ${index + 1} of ${allPhotos.length}`}
                    onClick={() => setLightbox({ title: "Photos", photos: allPhotos, index })}
                    className={`h-full w-[88%] shrink-0 snap-center overflow-hidden ${photoFocus}`}
                  >
                    <WatermarkedPhoto
                      src={photo.src}
                      alt={photo.alt}
                      className="size-full object-cover"
                    />
                  </button>
                ))}
              </div>

              {totalMediaCount > 1 && (
                <div
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium shadow-sm sm:hidden"
                >
                  <ArrowLeft className="size-3" />
                  Swipe for more
                  <ArrowRight className="size-3" />
                </div>
              )}

              <div className="absolute left-4 top-4 z-10 sm:hidden">
                <Link
                  to="/search"
                  aria-label="Back to search"
                  className={`flex size-9 items-center justify-center rounded-full border bg-background shadow-sm ${press}`}
                >
                  <ArrowLeft className="size-4" />
                </Link>
              </div>
              <div className="absolute right-4 top-4 z-10 flex gap-2 sm:hidden">
                <button
                  type="button"
                  aria-label={shared ? "Link copied" : "Share this home"}
                  onClick={shareListing}
                  className={`flex size-9 items-center justify-center rounded-full border bg-background shadow-sm ${press}`}
                >
                  {shared ? (
                    <Check className="size-4 text-success" />
                  ) : (
                    <Share2 className="size-4" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label={saved ? "Remove this home from saved homes" : "Save this home"}
                  aria-pressed={saved}
                  onClick={toggleSave}
                  className={`flex size-9 items-center justify-center rounded-full border bg-background shadow-sm ${press}`}
                >
                  <Heart
                    weight={saved ? "fill" : "duotone"}
                    className={`size-4 transition-colors duration-150 ease-out ${saved ? "text-primary" : ""}`}
                  />
                </button>
              </div>

              <div
                className={`hidden h-[320px] grid-rows-2 gap-2 overflow-hidden rounded-2xl lg:h-[380px] ${desktopMediaCount ? "sm:grid" : ""} ${
                  desktopMediaCount >= 5
                    ? "grid-cols-4"
                    : desktopMediaCount >= 3
                      ? "grid-cols-3"
                      : desktopMediaCount === 2
                        ? "grid-cols-2"
                        : "grid-cols-1"
                }`}
              >
                {home.video ? (
                  <VideoTile
                    video={home.video}
                    poster={videoPoster}
                    onClick={() => setVideoOpen(true)}
                    className={`row-span-2 h-full w-full rounded-none ${desktopMediaCount >= 3 ? "col-span-2" : ""}`}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setGalleryOpen(true)}
                    className={`row-span-2 h-full w-full overflow-hidden bg-muted ${photoFocus} ${desktopMediaCount >= 3 ? "col-span-2" : ""}`}
                  >
                    {desktopPhotos[0] && (
                      <WatermarkedPhoto
                        src={desktopPhotos[0].src}
                        alt={desktopPhotos[0].alt}
                        className={`size-full object-cover ${photoZoom}`}
                      />
                    )}
                  </button>
                )}
                {desktopThumbnails.map((photo) => (
                  <button
                    key={photo.src}
                    type="button"
                    onClick={() => setGalleryOpen(true)}
                    className={`h-full w-full overflow-hidden bg-muted ${photoFocus} ${desktopThumbnails.length === 1 ? "row-span-2" : ""}`}
                  >
                    <WatermarkedPhoto
                      src={photo.src}
                      alt={photo.alt}
                      className={`size-full object-cover ${photoZoom}`}
                    />
                  </button>
                ))}
              </div>

              {/* Bottom corner of the gallery: open all photos. */}
              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                {home.video && (
                  <VideoTourButton video={home.video} onClick={() => setVideoOpen(true)} />
                )}
                {photoTotal > 0 && (
                  <button
                    type="button"
                    onClick={() => setGalleryOpen(true)}
                    className={`flex h-9 items-center gap-2 rounded-full border bg-background px-3.5 text-[13px] font-medium tabular-nums shadow-sm hover:text-primary ${press}`}
                  >
                    <Expand className="size-4" />{" "}
                    {photoTotal === 1 ? "1 photo" : `All ${photoTotal} photos`}
                  </button>
                )}
              </div>
            </section>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
            <div className="min-w-0">
              <div className="min-w-0 border-b pb-5">
                {/* Clean stack: what it is, where, when you can move in, what it's like, why trust it. */}
                <h1 className="type-page max-w-3xl text-balance text-center lg:text-left">
                  {home.title}
                </h1>
                {/* Phones and tablets: centred, location and gender side by side, availability below.
                Desktop: location, availability and gender on one left-aligned line. */}
                <div className="mt-2 flex flex-col items-center gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5 lg:gap-y-2">
                  <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 lg:contents">
                    <p className="flex min-w-0 items-center gap-1.5 text-muted-foreground lg:order-1">
                      <MapPin className="size-4 shrink-0" />{" "}
                      <span className="min-w-0 wrap-anywhere">{placeName(home)}</span>
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted px-1.5 py-0.5 text-xs font-medium lg:order-3">
                      <Users className="size-3 text-muted-foreground" /> {genderLabel[home.gender]}
                    </span>
                  </div>
                  <div className="lg:order-2">
                    {soonest ? (
                      <Availability
                        available={soonest.available}
                        left={roomsLeft}
                        leftLabel={(count) => `${count} ${count === 1 ? "bed" : "beds"} left`}
                        className="justify-center"
                      />
                    ) : (
                      <p className="font-medium text-muted-foreground">Fully booked right now</p>
                    )}
                  </div>
                </div>
                {listingRooms.length > 1 && (
                  <button
                    type="button"
                    onClick={scrollToRooms}
                    className={`group mx-auto mt-4 flex w-full max-w-sm items-center gap-3 rounded-xl border p-3 text-left hover:border-foreground/25 lg:mx-0 ${press}`}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-tint text-primary">
                      <BedDouble className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {listingRooms.length} room options in this home
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        Compare photos, prices and spaces left
                      </span>
                    </span>
                    <ChevronRight
                      className="size-4 shrink-0 text-muted-foreground transition-[translate] duration-150 ease-out group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </button>
                )}
                <TenantProtectionLink
                  className={`mx-auto mt-3 flex max-w-sm items-center gap-3 rounded-xl bg-muted p-3 hover:bg-selected lg:hidden ${press} w-full text-left`}
                >
                  {home.landlordVerified && <VerifiedIcon className="size-7 shrink-0" />}
                  <span className="min-w-0 flex-1">
                    {home.landlordVerified ? (
                      <>
                        <span className="block font-medium">Verified landlord</span>
                        <span className="block text-xs text-muted-foreground">
                          Covered by our Money-back Promise
                        </span>
                      </>
                    ) : (
                      <span className="block font-medium">Covered by our Money-back Promise</span>
                    )}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </TenantProtectionLink>
              </div>

              <LandlordRow
                home={home}
                hasPlus={Boolean(plan)}
                onMessage={() => contactAbout(null)}
              />

              <section aria-labelledby="room-heading" className="scroll-mt-24 border-b py-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-baseline justify-between gap-3 sm:justify-start">
                    <h2 id="room-heading" className="type-heading">
                      Choose your room
                    </h2>
                    <p className="shrink-0 text-[13px] tabular-nums text-muted-foreground">
                      {listingRooms.length} {listingRooms.length === 1 ? "room type" : "room types"}
                    </p>
                  </div>
                  <RentCurrencyControl compact className="items-start sm:items-end" />
                </div>

                {listingRooms.length === 0 ? (
                  <p className="mt-2 text-muted-foreground">
                    The landlord hasn't added rooms yet. Message them to ask what's available.
                  </p>
                ) : (
                  <>
                    <p className="mt-2 text-[13px] text-muted-foreground">
                      Rent and deposits are set by the landlord and can change. Confirm the current
                      amount before paying, and report a listing if its price is wrong.
                    </p>
                    <ShowAll
                      items={listingRooms}
                      limit={LIST_LIMIT.rooms}
                      noun={["room type", "room types"]}
                      className="mt-4 grid gap-3 sm:grid-cols-2"
                      render={(room) => (
                        <RoomCard
                          key={room.id}
                          room={room}
                          deposit={roomDeposit(room, home.deposit)}
                          depositAmount={roomDepositAmount(room, home.deposit)}
                          onAsk={() => contactAbout(room)}
                          hasPlus={Boolean(plan)}
                          onOpenPhotos={() => setRoomGalleryId(room.id)}
                        />
                      )}
                    />
                  </>
                )}
              </section>

              <ViewingSteps />

              {nearbyUniversities.length > 0 && (
                <section aria-labelledby="universities-heading" className="border-b py-5">
                  <h2 id="universities-heading" className="type-heading">
                    Nearby universities
                  </h2>
                  <ShowAll
                    as="ul"
                    items={nearbyUniversities}
                    limit={LIST_LIMIT.universities}
                    noun={["university", "universities"]}
                    className="mt-4 grid gap-2 sm:grid-cols-2"
                    render={({ id, distance, campusName }) => {
                      const uni = universityById(id, allUniversities);
                      const travelTime = travelTimeLabel(distance);
                      const universityLabel = [uni?.name ?? id, campusName]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <li key={id} className="min-w-0">
                          <Link
                            to="/search"
                            search={{ university: id }}
                            className={`group flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2 transition-[border-color,scale] duration-150 ease-out hover:border-foreground/25 active:scale-[0.98] ${focusRing}`}
                          >
                            {uni ? <UniversityMark university={uni} size="chip" /> : null}
                            <span className="min-w-0 flex-1">
                              <span
                                className="line-clamp-2 font-medium leading-5 wrap-anywhere"
                                title={universityLabel}
                              >
                                {universityLabel}
                              </span>
                              {distance && (
                                <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground wrap-anywhere">
                                  {distance}
                                  {travelTime ? ` · ${travelTime}` : ""}
                                </span>
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    }}
                  />
                </section>
              )}

              {home.about.trim() && (
                <section className="border-b py-5">
                  <h2 className="type-heading">About this home</h2>
                  <ReadMore text={home.about.trim()} />
                </section>
              )}

              {offers.length > 0 && (
                <section className="border-b py-5">
                  <h2 className="type-heading">What this place offers</h2>
                  <IconList
                    labels={offers}
                    kind="offer"
                    limit={LIST_LIMIT.offers}
                    noun={["item", "items"]}
                  />
                </section>
              )}

              {rules.length > 0 && (
                <section className="py-5">
                  <h2 className="type-heading">House rules</h2>
                  <IconList
                    labels={rules}
                    kind="rule"
                    limit={LIST_LIMIT.rules}
                    noun={["rule", "rules"]}
                  />
                </section>
              )}

              {/* Phones: the report box sits at the end of the details. Desktop has it under the side card. */}
              <section className="flex flex-col gap-3 rounded-xl bg-muted p-4 sm:flex-row sm:items-center sm:justify-between lg:hidden">
                <div className="min-w-0">
                  <p className="type-subtitle">Something not right?</p>
                  <p className="mt-0.5 text-pretty text-[13px] text-muted-foreground">
                    Fake, already taken, misleading details or a price that looks wrong. Our team
                    reviews every report.
                  </p>
                </div>
                <ReportHomeButton home={home} className="self-start border bg-card sm:self-auto" />
              </section>
            </div>

            <aside className="hidden lg:sticky lg:top-[calc(var(--site-header-h,0px)+0.5rem)] lg:block lg:self-start lg:transition-[top] lg:duration-300 lg:ease-out">
              <div className="rounded-2xl border bg-card p-4">
                <p className="text-[13px] font-medium text-muted-foreground">From</p>
                <p className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
                  <RentPrice amount={fromPrice} className="type-stat" />
                  <span className="text-muted-foreground">/ month</span>
                </p>

                {/* The key facts in one bordered block, read at a glance. */}
                <dl className="mt-3 overflow-hidden rounded-xl border text-[13px]">
                  {(depositSummary || home.minStay.trim()) && (
                    <div
                      className={`grid divide-x border-b ${depositSummary && home.minStay.trim() ? "grid-cols-2" : "grid-cols-1"}`}
                    >
                      {depositSummary && (
                        <div className="min-w-0 px-3 py-2">
                          <dt className="text-xs text-muted-foreground">Security deposit</dt>
                          <dd className="mt-0.5 line-clamp-3 font-medium tabular-nums wrap-anywhere">
                            {depositSummaryAmount !== null ? (
                              <RentPrice amount={depositSummaryAmount} />
                            ) : (
                              depositSummary
                            )}
                          </dd>
                        </div>
                      )}
                      {home.minStay.trim() && (
                        <div className="min-w-0 px-3 py-2">
                          <dt className="text-xs text-muted-foreground">Minimum stay</dt>
                          <dd className="mt-0.5 line-clamp-3 font-medium tabular-nums wrap-anywhere">
                            {home.minStay}
                          </dd>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="px-3 py-2">
                    <dt className="text-xs text-muted-foreground">Availability</dt>
                    <dd className="mt-0.5">
                      {soonest ? (
                        <Availability
                          available={soonest.available}
                          left={roomsLeft}
                          leftLabel={(count) => `${count} ${count === 1 ? "bed" : "beds"} left`}
                        />
                      ) : (
                        <span className="font-medium text-muted-foreground">
                          Fully booked right now
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>

                {home.bills.trim() && (
                  <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-center text-[13px] text-muted-foreground wrap-anywhere">
                    {home.bills}
                  </p>
                )}

                {full ? (
                  <>
                    <button
                      type="button"
                      onClick={() => contactAbout(null)}
                      className={cn(fullButton, "mt-4 h-11 w-full text-[15px]")}
                    >
                      <WhatsAppIcon /> Chat with landlord
                    </button>
                    <p className="mt-2.5 text-pretty text-center text-xs text-muted-foreground">
                      {FULL_NOTE}
                    </p>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => contactAbout(null)}
                      className={cn(whatsappButton, "mt-4 h-11 w-full text-[15px]")}
                    >
                      {home.landlord.whatsapp || !plan ? (
                        <WhatsAppIcon />
                      ) : (
                        <Phone className="size-4" />
                      )}{" "}
                      {contactLabel}
                    </button>
                    <PlusHint home={home} className="mt-2.5 justify-center text-center" />
                    <AccessReassurance className="mt-3 text-center" />
                    {!plan && (
                      <p className="mt-1 text-center text-xs">
                        <WhyPayLink />
                      </p>
                    )}
                  </>
                )}

                <TenantProtectionLink
                  className={`group -mx-2 mt-3 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted ${press}`}
                >
                  {home.landlordVerified && <VerifiedIcon className="size-6 shrink-0" />}
                  <span className="min-w-0 flex-1">
                    {home.landlordVerified ? (
                      <>
                        <span className="block font-medium">Verified landlord</span>
                        <span className="block text-xs text-muted-foreground">
                          Covered by our Money-back Promise
                        </span>
                      </>
                    ) : (
                      <span className="block font-medium">Covered by our Money-back Promise</span>
                    )}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-[translate] duration-200 ease-out group-hover:translate-x-0.5" />
                </TenantProtectionLink>
              </div>

              <div className="mt-2 flex justify-center">
                <ReportHomeButton home={home} />
              </div>
            </aside>
          </div>
        </main>
      </PagePanel>

      {/* Phone bar: starting price and the one action. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <p className="mx-auto mb-2 max-w-lg text-pretty text-center text-xs leading-4 text-muted-foreground">
          {full ? (
            FULL_NOTE
          ) : (
            <>
              Pay once for access. Free viewings and landlord chats for every property. No agent or
              viewing fees.
              {!plan && (
                <>
                  {" "}
                  <WhyPayLink />
                </>
              )}
            </>
          )}
        </p>
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <button
              type="button"
              onClick={scrollToRooms}
              className={`block max-w-full rounded-sm text-left ${focusRing}`}
            >
              <span className="block truncate font-display text-lg font-medium tabular-nums">
                <span className="text-xs font-normal text-muted-foreground">From </span>
                <RentPrice amount={fromPrice} />
                <span className="text-xs font-normal text-muted-foreground"> / month</span>
              </span>
              <span className="block truncate text-xs font-medium text-primary">
                {listingRooms.length > 1 ? `Compare ${listingRooms.length} rooms` : "View room"}
              </span>
            </button>
          </div>
          {full ? (
            <button
              type="button"
              onClick={() => contactAbout(null)}
              className={cn("shrink-0", fullButton, "h-11 px-5")}
            >
              <WhatsAppIcon /> Chat
            </button>
          ) : (
            <button
              type="button"
              onClick={() => contactAbout(null)}
              className={cn("shrink-0", whatsappButton, "h-11 px-5")}
            >
              {plan ? (
                home.landlord.whatsapp ? (
                  <>
                    <WhatsAppIcon /> Chat
                  </>
                ) : (
                  <>
                    <Phone className="size-4" /> Contact
                  </>
                )
              ) : (
                <>
                  <WhatsAppIcon /> Choose access
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {galleryOpen && (
        <PhotoGalleryDialog
          title={home.shortTitle}
          sections={gallerySections}
          video={
            home.video && (
              <VideoTile
                video={home.video}
                poster={videoPoster}
                onClick={() => setVideoOpen(true)}
              />
            )
          }
          onClose={() => setGalleryOpen(false)}
          onOpenPhoto={(section, index) =>
            setLightbox({ title: section.title, photos: section.photos, index })
          }
        />
      )}

      {roomGallery && (
        <PhotoGalleryDialog
          title={roomGallery.name}
          sections={[
            {
              id: roomGallery.id,
              title: `${roomGallery.shortName} photos`,
              photos: roomGallery.images,
            },
          ]}
          description={roomGallery.description}
          onClose={() => setRoomGalleryId(null)}
          onOpenPhoto={(section, index) =>
            setLightbox({ title: section.title, photos: section.photos, index })
          }
          footer={
            roomGallery.availableRooms > 0 ? (
              <button
                type="button"
                onClick={() => contactAbout(roomGallery)}
                className={cn(whatsappButton, "h-11 w-full")}
              >
                <WhatsAppIcon />
                <span className="min-w-0 truncate">
                  {plan ? `Ask about ${roomGallery.shortName}` : "Choose access"}
                </span>
                <span className="shrink-0 tabular-nums">
                  · <RentPrice amount={roomGallery.price} /> / month
                </span>
              </button>
            ) : null
          }
        />
      )}

      {lightbox && <Lightbox state={lightbox} onClose={() => setLightbox(null)} />}

      {videoOpen && home.video && (
        <VideoPlayer
          video={home.video}
          title={home.shortTitle}
          poster={videoPoster}
          onClose={() => setVideoOpen(false)}
        />
      )}
      {sheet}
    </div>
  );
}

function RoomPhoto({ room, className = "" }: { room: Room; className?: string }) {
  const [failed, setFailed] = useState(false);
  const first = room.images[0];
  if (!first || failed) {
    return (
      <span
        className={`flex items-center justify-center bg-muted text-muted-foreground ${className}`}
      >
        <HomeIcon className="size-6 opacity-60" />
      </span>
    );
  }
  return (
    <WatermarkedPhoto
      src={first.src}
      alt={first.alt}
      onError={() => setFailed(true)}
      frameClassName={`relative ${className}`}
      className="size-full object-cover"
      watermarkClassName="size-7"
    />
  );
}

function RoomCard({
  room,
  deposit,
  depositAmount,
  onAsk,
  onOpenPhotos,
  hasPlus,
}: {
  room: Room;
  deposit: string;
  depositAmount: number | null;
  onAsk: () => void;
  onOpenPhotos: () => void;
  hasPlus: boolean;
}) {
  const bookedOut = room.availableRooms === 0;
  const photoCount = room.images.length;
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
      <button
        type="button"
        disabled={photoCount === 0}
        aria-label={
          photoCount
            ? `View ${photoCount} photos of ${room.shortName}`
            : `${room.shortName} has no photos yet`
        }
        onClick={onOpenPhotos}
        className={`group relative block w-full overflow-hidden text-left ${photoFocus}`}
      >
        <RoomPhoto
          room={room}
          className={`aspect-video w-full transition-transform duration-250 ease-out group-hover:scale-[1.02] ${bookedOut ? "opacity-60" : ""}`}
        />
        {room.sharing && room.sharing > 1 && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full border bg-background/95 px-2 py-0.5 text-[11px] font-medium">
            <BedDouble className="size-3.5" aria-hidden />
            {room.sharing} sharing
          </span>
        )}
        <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md border bg-background px-1.5 py-0.5 text-[11px] font-medium tabular-nums">
          {photoCount > 0 && <Expand className="size-3" aria-hidden />}
          {photoCount === 0
            ? "Photos soon"
            : photoCount === 1
              ? "View 1 photo"
              : `View ${photoCount} photos`}
        </span>
      </button>
      <div className="flex flex-1 flex-col px-3 py-3">
        <h3
          className="line-clamp-2 font-sans text-base font-medium tracking-normal wrap-anywhere"
          title={room.name}
        >
          {room.shortName || room.name || "Room"}
        </h3>
        {(room.size || room.bed) && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {room.size && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                {room.size}
              </span>
            )}
            {room.bed && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                {room.bed}
              </span>
            )}
          </div>
        )}
        {room.description.trim() && (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-muted-foreground wrap-anywhere">
            {room.description}
          </p>
        )}
        <button
          type="button"
          onClick={onOpenPhotos}
          className="mt-1 inline-flex w-fit min-h-7 items-center gap-1 rounded-md text-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          Full room details & photos <CaretRight className="size-3.5" aria-hidden />
        </button>
        <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1">
          <RentPrice
            amount={room.price}
            className="font-display text-base font-medium tabular-nums"
          />
          <span className="text-xs text-muted-foreground">{roomPriceBasis(room)}</span>
        </p>
        {deposit && (
          <p className="text-xs text-muted-foreground wrap-anywhere">
            Security deposit:{" "}
            {depositAmount !== null ? (
              <RentPrice amount={depositAmount} className="font-medium text-foreground" />
            ) : (
              <span className="font-medium text-foreground">{deposit}</span>
            )}
          </p>
        )}
        <Availability
          available={room.available}
          left={room.availableRooms}
          leftLabel={(count) => `${count} ${count === 1 ? "bed" : "beds"} left`}
          className="mb-2 mt-1"
        />
        <button
          type="button"
          onClick={onAsk}
          className={cn(
            bookedOut
              ? fullButton
              : cn(button.outline, "text-[#128C4A] hover:border-[#128C4A] hover:text-[#128C4A]"),
            "mt-auto h-8 min-h-8 w-full px-3 text-xs",
          )}
        >
          {bookedOut ? (
            "Fully booked"
          ) : (
            <>
              <WhatsAppIcon /> {hasPlus ? "Ask about this room" : "Choose access"}
            </>
          )}
        </button>
      </div>
    </article>
  );
}

// Full-screen viewer built on native scroll-snap: swipe on touch, arrows on every size, and keys.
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${state.title} image viewer`}
      className="fixed inset-0 z-[70] flex flex-col bg-neutral-950 text-white animate-in fade-in duration-200 ease-out"
    >
      <div className="flex min-h-14 items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <div className="min-w-0">
          <p className="type-subtitle truncate">{state.title}</p>
          <p className="mt-0.5 text-xs tabular-nums text-white/70">
            {index + 1} / {count}
          </p>
        </div>
        <button
          autoFocus
          type="button"
          aria-label="Close image viewer"
          onClick={onClose}
          className={`flex size-9 shrink-0 items-center justify-center rounded-full border border-white/30 hover:bg-white/10 ${press} focus-visible:outline-white`}
        >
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
            <div
              key={photo.src}
              className="flex h-full w-full shrink-0 snap-center items-center justify-center px-2 pb-6 sm:px-20"
            >
              <WatermarkedPhoto
                src={photo.src}
                alt={photo.alt}
                frameClassName="relative max-h-full max-w-full"
                className="max-h-full max-w-full select-none object-contain"
                watermarkClassName="size-12"
              />
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              title="Previous photo"
              onClick={() => go(-1)}
              className={`absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/55 text-white shadow-sm hover:bg-black/75 sm:left-6 ${press} focus-visible:outline-white`}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              title="Next photo"
              onClick={() => go(1)}
              className={`absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/55 text-white shadow-sm hover:bg-black/75 sm:right-6 ${press} focus-visible:outline-white`}
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </>
        )}
      </div>
      <p className="px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-white/70">
        {state.photos[index]?.alt}
      </p>
    </div>
  );
}

function PhotoGalleryDialog({
  title,
  sections,
  description,
  onClose,
  onOpenPhoto,
  footer,
  video,
}: {
  title: string;
  sections: PhotoSection[];
  description?: string;
  onClose: () => void;
  onOpenPhoto: (section: PhotoSection, index: number) => void;
  footer?: ReactNode;
  /** The video tour tile, shown above the photos. */
  video?: ReactNode;
}) {
  const photoCount = sections.reduce((total, section) => total + section.photos.length, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photo gallery`}
      className="fixed inset-0 z-50 flex flex-col bg-background animate-in fade-in slide-in-from-bottom-4 duration-300 ease-out"
    >
      <div className="relative flex min-h-14 flex-col items-center justify-center border-b px-16 py-2">
        <button
          autoFocus
          type="button"
          aria-label="Close photo gallery"
          onClick={onClose}
          className={`absolute left-3 top-1/2 -mt-4 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground ${press}`}
        >
          <X className="size-4" />
        </button>
        <p className="type-subtitle max-w-full truncate">{title}</p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {video ? "Video tour · " : ""}
          {photoCount === 1 ? "1 photo" : `${photoCount} photos`}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
          {description?.trim() && (
            <section className="mb-6 rounded-xl border bg-card p-4">
              <h2 className="text-sm font-semibold">About this room</h2>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {description.trim()}
              </p>
            </section>
          )}
          {video && (
            <section aria-labelledby="gallery-video" className="mb-5">
              <h2 id="gallery-video" className="type-title mb-3">
                Video tour
              </h2>
              {video}
            </section>
          )}
          {sections.map((section) => (
            <section
              key={section.id}
              aria-labelledby={`gallery-${section.id}`}
              className="mb-5 last:mb-0"
            >
              <div className="mb-3 flex items-end justify-between gap-4">
                <h2 id={`gallery-${section.id}`} className="type-title min-w-0 wrap-anywhere">
                  {section.title}
                </h2>
                <p className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {section.photos.length === 1 ? "1 photo" : `${section.photos.length} photos`}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {section.photos.map((photo, index) => (
                  <button
                    key={photo.src}
                    type="button"
                    aria-label={`Enlarge ${photo.alt}`}
                    onClick={() => onOpenPhoto(section, index)}
                    className={`overflow-hidden rounded-lg bg-muted ${photoFocus} ${index === 0 ? "col-span-2" : "col-span-1"}`}
                  >
                    <WatermarkedPhoto
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      frameClassName={`relative w-full ${index === 0 ? "aspect-[16/8]" : "aspect-[4/3]"}`}
                      className={`size-full object-cover ${photoZoom}`}
                      watermarkClassName="size-8"
                    />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      {footer && (
        <div className="border-t bg-background px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <div className="mx-auto max-w-4xl">{footer}</div>
        </div>
      )}
    </div>
  );
}

const FULL_NOTE = "This home is fully booked, so the landlord can't be contacted right now.";

/** Who you'd be talking to, above the rooms. The number stays partly hidden until you have Plus. */
function LandlordRow({
  home,
  hasPlus,
  onMessage,
}: {
  home: Home;
  hasPlus: boolean;
  onMessage: () => void;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const { landlord } = home;
  const name = landlord.firstName.trim() || "the landlord";
  const years = landlord.years;
  const full = isFullyBooked(home);
  const number = full ? "" : (landlord.whatsapp || landlord.phone).trim();
  return (
    <section aria-labelledby="landlord-heading" className="border-b py-5">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span className="size-14 shrink-0">
            {photoFailed || !landlord.photo ? (
              <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <UserRound className="size-7" aria-hidden />
              </span>
            ) : (
              <img
                src={landlord.photo}
                alt={`${name}, the landlord`}
                onError={() => setPhotoFailed(true)}
                className="size-14 rounded-full object-cover"
              />
            )}
          </span>
          <div className="min-w-0">
            <h2
              id="landlord-heading"
              className="type-title line-clamp-2 wrap-anywhere"
              title={landlord.firstName}
            >
              {landlord.firstName.trim()
                ? `Listed by ${landlord.firstName}`
                : home.landlordVerified
                  ? "Verified landlord"
                  : "Landlord"}
            </h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              {home.landlordVerified && (
                <>
                  {/* Tap the badge to see what "verified" means for this landlord. */}
                  <Popover>
                    <PopoverTrigger className="inline-flex items-center gap-1 font-medium text-foreground underline decoration-dotted underline-offset-4">
                      <VerifiedIcon className="size-4 shrink-0" /> Verified landlord
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-72 rounded-xl text-[13px] shadow-lg">
                      <p className="type-subtitle flex items-center gap-1.5">
                        <VerifiedIcon className="size-4 shrink-0" /> What we checked
                      </p>
                      <p className="mt-1.5 text-muted-foreground">
                        Before this home went live, we checked{" "}
                        {landlord.firstName.trim() ? `${landlord.firstName}'s` : "the landlord's"}{" "}
                        NRC and proof they own or manage it, and reviewed the photos.
                      </p>
                      <p className="mt-2 text-muted-foreground">
                        Still, see the room before you pay any rent or security deposit.
                      </p>
                    </PopoverContent>
                  </Popover>{" "}
                  ·{" "}
                </>
              )}
              {years > 0
                ? `${years} ${years === 1 ? "year" : "years"} on Instay Homes`
                : "New on Instay Homes"}
            </p>
            {/* One number for WhatsApp and calls. With Plus it's tappable to call. */}
            {number && (
              <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[13px]">
                {landlord.whatsapp ? (
                  <WhatsAppIcon className="size-4 shrink-0 text-[#128C4A]" />
                ) : (
                  <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span className="sr-only">
                  {landlord.whatsapp ? "WhatsApp or call:" : "Calls only:"}
                </span>
                {hasPlus ? (
                  <a
                    href={`tel:${number.replace(/\s/g, "")}`}
                    className={`-my-2 min-w-0 truncate rounded-sm py-2 font-medium tabular-nums underline-offset-4 hover:underline ${focusRing}`}
                  >
                    {number}
                  </a>
                ) : (
                  <>
                    <span className="font-medium tabular-nums">{maskNumber(number)}</span>
                    <Lock
                      className="size-3.5 shrink-0 text-muted-foreground"
                      aria-label="Full number shown when you have Plus"
                    />
                  </>
                )}
              </p>
            )}
          </div>
        </div>
        {full ? (
          <button
            type="button"
            onClick={onMessage}
            className={cn("shrink-0 lg:hidden", fullButton)}
          >
            <WhatsAppIcon /> Message landlord
          </button>
        ) : (
          <button
            type="button"
            onClick={onMessage}
            className={
              hasPlus
                ? cn("shrink-0 sm:w-auto lg:hidden", whatsappButton)
                : cn(
                    button.outline,
                    "text-[#128C4A] hover:border-[#128C4A] hover:text-[#128C4A] lg:hidden",
                  )
            }
          >
            {home.landlord.whatsapp ? <WhatsAppIcon /> : <Phone className="size-4" />}{" "}
            {home.landlord.whatsapp ? "Message landlord" : "Contact landlord"}
          </button>
        )}
      </div>
    </section>
  );
}

/** The first `limit` items, then a "Show all N" button. Short lists show everything. */
function ShowAll<T>({
  items,
  limit,
  noun,
  render,
  className,
  as: Tag = "div",
}: {
  items: T[];
  limit: number;
  noun: [string, string];
  render: (item: T) => ReactNode;
  className: string;
  as?: "div" | "ul";
}) {
  const [open, setOpen] = useState(false);
  // One extra item isn't worth a button: show it.
  const cut = items.length > limit + 1 && !open;
  const shown = cut ? items.slice(0, limit) : items;
  return (
    <>
      <Tag className={className}>{shown.map(render)}</Tag>
      {items.length > limit + 1 && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className={`${button.outline} mt-4 tabular-nums`}
        >
          {open ? "Show less" : `Show all ${items.length} ${noun[1]}`}
        </button>
      )}
    </>
  );
}

/** Long text gets a short preview; "Show more" opens the complete description in a modal. */
function ReadMore({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const long = text.length > ABOUT_LIMIT || text.split("\n").length > 4;
  return (
    <div className="mt-3 max-w-prose">
      <p className="line-clamp-5 whitespace-pre-line text-pretty text-base leading-7 text-foreground wrap-anywhere">
        {text}
      </p>
      {long && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className={`${button.outline} mt-3`}
        >
          Show more
        </button>
      )}
      {isMobile ? (
        <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
          <DrawerContent className="max-h-[88dvh] overflow-hidden rounded-t-2xl">
            <div className="shrink-0 border-b px-5 py-4">
              <DrawerTitle className="text-left font-sans text-base font-semibold leading-6">
                About this home
              </DrawerTitle>
            </div>
            <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
              <p className="whitespace-pre-line text-pretty text-base leading-7 text-foreground wrap-anywhere">
                {text}
              </p>
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="flex max-h-[min(85dvh,780px)] max-w-[568px] flex-col gap-0 overflow-hidden p-0 shadow-xl sm:rounded-2xl">
            <div className="shrink-0 border-b px-6 py-5">
              <DialogTitle className="font-sans text-base font-semibold leading-6">
                About this home
              </DialogTitle>
            </div>
            <div className="overflow-y-auto px-6 py-5">
              <p className="whitespace-pre-line text-pretty text-base leading-7 text-foreground wrap-anywhere">
                {text}
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

/** "What this place offers" and "House rules": icon + label, capped with "Show all". */
function IconList({
  labels,
  kind,
  limit,
  noun,
}: {
  labels: string[];
  kind: "offer" | "rule";
  limit: number;
  noun: [string, string];
}) {
  return (
    <ShowAll
      as="ul"
      items={labels}
      limit={limit}
      noun={noun}
      className="mt-4 grid gap-x-5 gap-y-3 sm:grid-cols-2"
      render={(label) => {
        const Icon = listingFeatureIcon(label, kind);
        return (
          <li key={label} className="flex min-w-0 items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 wrap-anywhere">{label}</span>
          </li>
        );
      }}
    />
  );
}
