// A small chip, bottom centre, when the phone loses its connection, and a short "Back online" after.
import { AnimatePresence, motion } from "motion/react";
import { Loader2, Wifi } from "@/components/icons";
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** True while the browser reports a connection (always true on the server). */
export function useOnline() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

export function OfflineBanner() {
  const online = useOnline();
  const [wasOffline, setWasOffline] = useState(false);
  const [showBack, setShowBack] = useState(false);

  useEffect(() => {
    if (!online) {
      setWasOffline(true);
      setShowBack(false);
      return;
    }
    if (!wasOffline) return;
    setShowBack(true);
    const timer = window.setTimeout(() => {
      setShowBack(false);
      setWasOffline(false);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [online, wasOffline]);

  const visible = !online || showBack;
  // On phones the listing page has a fixed price bar at the bottom, so sit above it there.
  const path = useRouterState({ select: (state) => state.location.pathname });
  const lift =
    path === "/listing"
      ? "bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+5.5rem)] lg:bottom-6"
      : "bottom-[max(1.5rem,env(safe-area-inset-bottom))]";
  return (
    <div className={`pointer-events-none fixed inset-x-0 z-[80] flex justify-center px-4 ${lift}`}>
      <AnimatePresence>
        {visible && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ y: 16, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-medium text-white shadow-sm ${
              online ? "bg-emerald-600" : "bg-neutral-900"
            }`}
          >
            {online ? <Wifi className="size-4" /> : <Loader2 className="size-4 animate-spin" />}
            {online ? "Back online" : "Reconnecting…"}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
