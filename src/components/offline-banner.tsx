// A slim bar at the top when the phone loses its connection, and a short "Back online" after.
import { AnimatePresence, motion } from "motion/react";
import { Wifi, WifiOff } from "lucide-react";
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
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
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
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ y: "-100%" }}
          animate={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ type: "spring", stiffness: 420, damping: 40 }}
          className={`fixed inset-x-0 top-0 z-[80] flex items-center justify-center gap-2 px-4 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] text-sm font-semibold text-white ${
            online ? "bg-emerald-600" : "bg-neutral-900"
          }`}
        >
          {online ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}
          {online ? "Back online" : "You're offline. We'll pick up where you left off when you reconnect."}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
