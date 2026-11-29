import { Link, useNavigate } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccountMenu } from "@/components/account-menu";
import { MobileMenu } from "@/components/mobile-menu";
import { goToHowItWorks } from "@/lib/how-it-works";

const navItems = ["How it works", "Pricing", "Blog", "Help"];

/**
 * The site header, the same on every page. It is fixed to the top, slides away when you scroll
 * down and comes back as soon as you scroll up.
 *
 * `overlay` is for pages that open on a photo (the home page): at the very top the header is
 * see-through with white text, and turns solid once you scroll. Other pages get a spacer so the
 * content starts below the header.
 */
export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);
  // The registration strip is pinned above the header on every page (none on admin pages), so
  // the header always sits just below it and slides up behind it when it hides.
  const [stripOffset, setStripOffset] = useState(0);
  const lastY = useRef(0);
  const headerRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      setStripOffset(document.getElementById("registered-strip")?.offsetHeight ?? 0);
      setAtTop(y < 10);
      // Only react to real movement, so a small jitter doesn't flicker the header.
      if (y > lastY.current + 6 && y > 80) setHidden(true);
      else if (y < lastY.current - 6 || y <= 80) setHidden(false);
      if (Math.abs(y - lastY.current) > 6) lastY.current = y;
    };
    lastY.current = window.scrollY;
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Sticky parts of a page (like a sidebar) sit below the header while it shows, and move up
  // into its place when it slides away: they use top: var(--site-header-h).
  const showing = !hidden || menuOpen;
  useEffect(() => {
    const root = document.documentElement;
    const update = () =>
      root.style.setProperty(
        "--site-header-h",
        // The strip never hides, so sticky parts always stay below it.
        `${(showing ? (headerRef.current?.offsetHeight ?? 0) : 0) + stripOffset}px`,
      );
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [showing, stripOffset]);
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("--site-header-h");
    },
    [],
  );

  const clear = overlay && atTop;
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const navClick = (event: React.MouseEvent, item: string) => {
    event.preventDefault();
    setMenuOpen(false);
    if (item === "How it works") goToHowItWorks(navigate);
    else if (item === "Help") void navigate({ to: "/help" });
    else if (item === "Blog") void navigate({ to: "/blog" });
    else if (item === "Pricing") void navigate({ to: "/pricing" });
    else if (item === "I'm a landlord") void navigate({ to: "/landlords" });
  };

  return (
    <>
      <header
        ref={headerRef}
        style={{ top: stripOffset }}
        className={`fixed inset-x-0 top-0 z-40 transition-[translate,background-color,color,border-color] duration-300 ease-out motion-reduce:transition-none ${
          !showing ? "-translate-y-full" : "translate-y-0"
        } ${clear ? "bg-transparent text-white" : "bg-background/95 text-foreground backdrop-blur-md"}`}
      >
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 sm:px-12 md:h-20">
          <Link
            to="/"
            aria-label="Instayhomes home"
            className={`font-display text-[22px] tracking-wide md:text-[26px] ${clear ? "" : "text-primary"}`}
          >
            INSTAYHOMES
          </Link>
          <nav
            aria-label="Main navigation"
            className="flex items-center gap-1 text-[15px] font-medium"
          >
            {navItems.map((item) => (
              <a
                key={item}
                href="#"
                onClick={(event) => navClick(event, item)}
                className={`hidden rounded-full px-3 py-2 md:block ${clear ? "hover:bg-white/15" : "hover:bg-muted"}`}
              >
                {item}
              </a>
            ))}
            <AccountMenu tone={clear ? "light" : "default"} />
            <Link
              to="/landlords"
              className={`ml-1.5 hidden rounded-full px-4 py-2.5 font-semibold transition-[scale] duration-150 ease-out active:scale-[0.97] sm:block ${
                clear ? "bg-white text-foreground" : "bg-foreground text-background"
              }`}
            >
              I&apos;m a landlord
            </Link>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
              className={`ml-1.5 flex size-10 items-center justify-center rounded-full transition-[scale] duration-150 ease-out active:scale-95 md:hidden ${
                clear ? "bg-black/45 backdrop-blur-sm" : "bg-muted"
              }`}
            >
              <Menu className="size-5" />
            </button>
          </nav>
        </div>
      </header>
      {/* Keeps page content clear of the fixed header (the home page's photo sits under it instead). */}
      {!overlay && <div aria-hidden className="h-16 md:h-20" />}

      <MobileMenu open={menuOpen} items={navItems} onClose={closeMenu} onNavigate={navClick} />
    </>
  );
}
