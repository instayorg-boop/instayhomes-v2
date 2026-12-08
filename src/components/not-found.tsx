// The 404 page: a closed room door with "404" as its room number. The number plate swings
// gently on its nail (once you arrive, and again on hover); reduced motion keeps it still.
import { Link } from "@tanstack/react-router";
import { ArrowRight, Search } from "@/components/icons";
import { button, filterChip } from "@/components/calm-ui";
import { PagePanel } from "@/components/page-bits";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useUniversities } from "@/lib/universities";

export function NotFoundPage() {
  const universities = useUniversities();
  return (
    <div className="min-h-svh bg-page text-foreground">
      <SiteHeader />
      <PagePanel>
        <main className="flex flex-col items-center px-4 py-10 text-center sm:px-6">
          <Door />
          <p className="mt-5 text-xs text-muted-foreground">Error 404</p>
          <h1 className="type-page mt-1">This room doesn&apos;t exist</h1>
          <p className="mt-1 max-w-sm text-muted-foreground">
            We knocked, but there&apos;s nobody home. The link may be old, or the listing has been
            taken down. Let&apos;s find you a real one.
          </p>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link to="/search" className={button.primary}>
              <Search className="size-4" /> Find a room
            </Link>
            <Link to="/" className={button.outline}>
              Back to home
            </Link>
          </div>

          {universities.length > 0 && (
            <div className="mt-6 w-full max-w-md border-t pt-5">
              <p className="text-[13px] text-muted-foreground">Or go straight to homes near</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {universities.slice(0, 6).map((uni, i) => (
                  <li key={uni.id} className={i >= 4 ? "hidden sm:block" : undefined}>
                    <Link
                      to="/search"
                      search={{ university: uni.id }}
                      className={`group ${filterChip(false)}`}
                    >
                      {uni.short}
                      <ArrowRight className="size-3 transition-[translate] duration-150 ease-out group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </main>
      </PagePanel>
      <SiteFooter />
    </div>
  );
}

/** A closed door with a swinging "404" number plate and a little welcome mat, straight on the page. */
function Door() {
  return (
    <div className="group w-32 sm:w-40">
      <svg
        viewBox="70 54 260 400"
        role="img"
        aria-label="A closed door with the room number 404"
        className="h-auto w-full"
      >
        {/* Door frame */}
        <rect x="100" y="60" width="200" height="360" rx="14" className="fill-foreground/10" />
        {/* Door */}
        <rect x="114" y="74" width="172" height="346" rx="8" className="fill-primary" />
        {/* Panels */}
        <rect
          x="136"
          y="100"
          width="128"
          height="120"
          rx="6"
          className="fill-none stroke-white/25"
          strokeWidth="3"
        />
        <rect
          x="136"
          y="244"
          width="128"
          height="150"
          rx="6"
          className="fill-none stroke-white/25"
          strokeWidth="3"
        />
        {/* Handle */}
        <circle cx="262" cy="252" r="9" className="fill-white" />
        <rect x="248" y="248" width="22" height="8" rx="4" className="fill-white" />
        {/* Keyhole */}
        <circle cx="262" cy="282" r="3.5" className="fill-foreground/40" />
        {/* Floor and mat */}
        <rect x="76" y="420" width="248" height="4" rx="2" className="fill-foreground/10" />
        <rect x="128" y="428" width="144" height="22" rx="6" className="fill-foreground/80" />
        <text
          x="200"
          y="444"
          textAnchor="middle"
          className="fill-background text-[11px] font-medium"
        >
          Not here
        </text>
        {/* Number plate, hanging from a nail and swinging gently */}
        <circle cx="200" cy="126" r="4" className="fill-white" />
        <g className="origin-[200px_126px] animate-[plate-swing_2.4s_cubic-bezier(0.37,0,0.63,1)_1] group-hover:animate-[plate-swing_1.8s_cubic-bezier(0.37,0,0.63,1)_1] motion-reduce:animate-none">
          <line x1="200" y1="126" x2="174" y2="150" className="stroke-white/80" strokeWidth="2" />
          <line x1="200" y1="126" x2="226" y2="150" className="stroke-white/80" strokeWidth="2" />
          <rect x="160" y="148" width="80" height="44" rx="8" className="fill-white" />
          <text
            x="200"
            y="179"
            textAnchor="middle"
            className="fill-foreground text-[26px] font-medium tracking-[-0.02em]"
          >
            404
          </text>
        </g>
      </svg>
      <style>{`@keyframes plate-swing { 0% { rotate: 0deg } 15% { rotate: 9deg } 35% { rotate: -6deg } 55% { rotate: 3.5deg } 75% { rotate: -1.5deg } 100% { rotate: 0deg } }`}</style>
    </div>
  );
}
