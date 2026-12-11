import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { countdownToLaunch, isPaymentsOpen, paymentsCountdownLabel } from "@/lib/launch";

const units = [
  ["days", "Days"],
  ["hours", "Hours"],
  ["minutes", "Minutes"],
  ["seconds", "Seconds"],
] as const;

/**
 * The time now, ticking every second, or null until the page has hydrated. The server and the
 * browser read the clock at different moments, so a time read during the first render would
 * give the browser different digits from the server's HTML (React error 418).
 */
export function useLaunchClock() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return now;
}

/**
 * Whether paying for access is still paused, with the time left as "06:12:45". Before the page
 * has hydrated the clock is unknown, so this reports payments as open (the server refuses an
 * early payment anyway) and the countdown appears a moment later.
 */
export function usePaymentsCountdown() {
  const now = useLaunchClock();
  const paused = now !== null && !isPaymentsOpen(now);
  return { paused, label: paused ? paymentsCountdownLabel(now) : "" };
}

function NumberTile({ value, label }: { value: number | null; label: string }) {
  const reduceMotion = useReducedMotion();
  const display = value === null ? "--" : String(value).padStart(2, "0");

  return (
    <div className="min-w-0 flex-1 text-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={display}
          initial={reduceMotion || value === null ? false : { y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          {...(!reduceMotion && { exit: { y: -16, opacity: 0 } })}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="type-stat block text-3xl leading-10 sm:text-4xl"
        >
          {display}
        </motion.span>
      </AnimatePresence>
      <span className="block text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

/** Days, hours, minutes and seconds until launch; dashes until the clock has started. */
export function LaunchCountdown({ now }: { now: number | null }) {
  const remaining = now === null ? null : countdownToLaunch(now);

  return (
    <div className="mx-auto flex max-w-[360px] justify-center gap-2 sm:gap-3">
      {units.map(([key, label]) => (
        <NumberTile key={key} value={remaining ? remaining[key] : null} label={label} />
      ))}
    </div>
  );
}
