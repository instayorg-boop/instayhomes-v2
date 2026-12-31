// "How it works" on the home page: three steps, each with a small picture of that moment in the
// product. On phones and tablets the steps sit in a swipeable row where the next card peeks in;
// a timer bar under the row moves to the next step on its own, so nobody has to swipe to see
// them all. On desktop all three fit side by side, so the timer is not needed.
import { Pause, Play } from "@/components/icons";
import { animate, type AnimationPlaybackControls } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { HOW_IT_WORKS_ID } from "@/lib/how-it-works";
import howSearchPhoto from "@/assets/how-search.jpg";
import howPlusPhoto from "@/assets/how-plus.jpg";
import howChatPhoto from "@/assets/how-chat.jpg";
import { planPrice } from "@/lib/plus";

const STEP_MS = 6000;
// The project's strong ease-out (--ease-out), for the bars settling into place.
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const steps: { title: string; text: string; picture: ReactNode; tint: string }[] = [
  {
    title: "Find a room near campus",
    text: "Search by university, browse available accommodation and compare prices and photos. Searching is completely free.",
    picture: <SearchPicture />,
    tint: "bg-muted",
  },
  {
    title: "Unlock verified landlord contacts",
    get text() {
      return `Pay ${planPrice("self-service")} once using MTN MoMo or Airtel Money to access available verified landlord details and locations for 30 days.`;
    },
    picture: <PlusPicture />,
    tint: "bg-muted",
  },
  {
    title: "Chat, view and decide",
    text: "Contact landlords directly on WhatsApp, ask questions and arrange a viewing. Only pay rent or a deposit after you're satisfied with the property.",
    picture: <ChatPicture />,
    tint: "bg-muted",
  },
];

export function HowItWorks({ titleClassName }: { titleClassName: string }) {
  const row = useRef<HTMLOListElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const timer = useRef<AnimationPlaybackControls | null>(null);
  const slide = useRef<AnimationPlaybackControls | null>(null);
  const [active, setActive] = useState(0);
  // Auto-advance only where the steps are a swipeable row and motion is welcome.
  const [carousel, setCarousel] = useState(false);
  const [playing, setPlaying] = useState(true);
  const holding = useRef(false); // a finger or pointer is on the row
  const onScreen = useRef(false);
  const sliding = useRef(false); // we are moving the row ourselves

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 1023px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setCarousel(narrow.matches && !calm.matches);
    update();
    narrow.addEventListener("change", update);
    calm.addEventListener("change", update);
    return () => {
      narrow.removeEventListener("change", update);
      calm.removeEventListener("change", update);
    };
  }, []);

  const syncTimer = useCallback(() => {
    const t = timer.current;
    if (!t) return;
    if (playing && !holding.current && onScreen.current) t.play();
    else t.pause();
  }, [playing]);

  /** Glide the row to a step. Snapping is switched off while we move it, so the browser
   *  doesn't fight the animation frame by frame. */
  const scrollToStep = useCallback((index: number) => {
    const el = row.current;
    const card = el?.children[index] as HTMLElement | undefined;
    if (!el || !card) return;
    const padding = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const target = Math.min(card.offsetLeft - padding, el.scrollWidth - el.clientWidth);
    slide.current?.stop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.scrollLeft = target;
      return;
    }
    sliding.current = true;
    el.style.scrollSnapType = "none";
    slide.current = animate(el.scrollLeft, target, {
      type: "spring",
      stiffness: 260,
      damping: 34,
      onUpdate: (x) => {
        el.scrollLeft = x;
      },
      onComplete: () => {
        el.style.scrollSnapType = "";
        sliding.current = false;
      },
      onStop: () => {
        el.style.scrollSnapType = "";
        sliding.current = false;
      },
    });
  }, []);

  // Only run the timer while the section is on screen.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen.current = entry?.isIntersecting ?? false;
        syncTimer();
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [syncTimer]);

  useEffect(() => syncTimer(), [syncTimer]);

  // The bars: earlier steps fill, later steps empty, and the active one fills over STEP_MS,
  // then the row moves on. Motion drives every bar, so they never get out of step.
  useEffect(() => {
    const settle: AnimationPlaybackControls[] = [];
    fills.current.forEach((fill, i) => {
      if (fill && i !== active) {
        settle.push(
          animate(fill, { scaleX: i < active ? 1 : 0 }, { duration: 0.22, ease: EASE_OUT }),
        );
      }
    });
    const fill = fills.current[active];
    if (!fill) return;
    if (!carousel) {
      settle.push(animate(fill, { scaleX: 1 }, { duration: 0.22, ease: EASE_OUT }));
      return () => settle.forEach((a) => a.stop());
    }
    const t = animate(
      fill,
      { scaleX: [0, 1] },
      {
        duration: STEP_MS / 1000,
        ease: "linear",
        onComplete: () => {
          const next = (active + 1) % steps.length;
          setActive(next);
          scrollToStep(next);
        },
      },
    );
    timer.current = t;
    syncTimer();
    return () => {
      t.stop();
      settle.forEach((a) => a.stop());
      timer.current = null;
    };
  }, [active, carousel, scrollToStep, syncTimer]);

  // When someone swipes, follow them: the card they stop on becomes the active step.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      if (sliding.current) return;
      clearTimeout(settle);
      settle = setTimeout(() => {
        const padding = parseFloat(getComputedStyle(el).paddingLeft) || 0;
        let nearest = 0;
        let best = Infinity;
        Array.from(el.children).forEach((child, i) => {
          const distance = Math.abs((child as HTMLElement).offsetLeft - padding - el.scrollLeft);
          if (distance < best) {
            best = distance;
            nearest = i;
          }
        });
        setActive(nearest);
      }, 120);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(settle);
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  const hold = (on: boolean) => {
    holding.current = on;
    // A finger on the row takes over from any glide in progress.
    if (on) slide.current?.stop();
    syncTimer();
  };

  return (
    <section id={HOW_IT_WORKS_ID} aria-labelledby="how-h" className="scroll-mt-24">
      <h2 id="how-h" className={titleClassName}>
        How it works
      </h2>
      <p className="mt-1 text-pretty text-muted-foreground">From search to keys in three steps.</p>

      <ol
        ref={row}
        onPointerDown={() => hold(true)}
        onPointerUp={() => hold(false)}
        onPointerCancel={() => hold(false)}
        onFocus={() => hold(true)}
        onBlur={() => hold(false)}
        className="relative -mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {steps.map((step, i) => (
          <li key={step.title} className="w-[88%] shrink-0 snap-start sm:w-[58%] lg:w-auto">
            <div
              aria-hidden
              className={`flex h-[340px] items-center justify-center overflow-hidden rounded-2xl border sm:h-[360px] ${step.tint}`}
            >
              {step.picture}
            </div>
            <div className="px-1 pt-3">
              <p className="text-xs font-medium tabular-nums text-primary">Step {i + 1}</p>
              <h3 className="type-title mt-1">{step.title}</h3>
              <p className="mt-1 text-pretty text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* The timer bars double as step buttons. Hidden on desktop, where all steps are visible. */}
      <div className="mt-3 flex items-center gap-2 lg:hidden">
        {steps.map((step, i) => (
          <button
            key={step.title}
            type="button"
            aria-label={`Show step ${i + 1}: ${step.title}`}
            aria-current={i === active ? "step" : undefined}
            onClick={() => {
              setActive(i);
              scrollToStep(i);
            }}
            className="group/bar flex h-11 flex-1 items-center rounded-full outline-none"
          >
            <span className="h-1 w-full overflow-hidden rounded-full bg-foreground/15 group-focus-visible/bar:ring-2 group-focus-visible/bar:ring-ring group-focus-visible/bar:ring-offset-2 group-focus-visible/bar:ring-offset-background">
              <span
                ref={(el) => {
                  fills.current[i] = el;
                }}
                className="block h-full origin-left rounded-full bg-primary will-change-transform"
                style={{ transform: `scaleX(${i === 0 ? 1 : 0})` }}
              />
            </span>
          </button>
        ))}
        {carousel && (
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause the steps" : "Play the steps"}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[scale,color,background-color] duration-150 ease-out hover:bg-muted hover:text-foreground active:scale-[0.97]"
          >
            {playing ? (
              <Pause aria-hidden className="size-4" />
            ) : (
              <Play aria-hidden className="size-4" />
            )}
          </button>
        )}
      </div>
    </section>
  );
}

function SearchPicture() {
  return (
    <img
      src={howSearchPhoto}
      alt="A student using a phone at university"
      className="size-full object-cover"
    />
  );
}

function PlusPicture() {
  return (
    <img
      src={howPlusPhoto}
      alt="A student making a phone call from home"
      className="size-full object-cover"
    />
  );
}

function ChatPicture() {
  return (
    <img
      src={howChatPhoto}
      alt="A student chatting on a phone"
      className="size-full object-cover"
    />
  );
}
