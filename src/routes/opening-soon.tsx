import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check } from "@/components/icons";
import { Brand } from "@/components/brand";
import { button, input } from "@/components/calm-ui";
import { createLaunchSignupFn } from "@/lib/db/launch-signups";
import { countdownToLaunch, isLaunchOpen } from "@/lib/launch";

export const Route = createFileRoute("/opening-soon")({
  head: () => ({
    meta: [
      { title: "We're opening soon | Instay Homes" },
      {
        name: "description",
        content:
          "Instay Homes opens for browsing tomorrow. Leave your phone number for a launch notification.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: OpeningSoon,
});

const units = [
  ["days", "Days"],
  ["hours", "Hours"],
  ["minutes", "Minutes"],
  ["seconds", "Seconds"],
] as const;

function NumberTile({ value, label }: { value: number; label: string }) {
  const reduceMotion = useReducedMotion();
  const display = String(value).padStart(2, "0");

  return (
    <div className="min-w-0 flex-1 text-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={display}
          initial={reduceMotion ? false : { y: 18, opacity: 0 }}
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

function OpeningSoon() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [now, setNow] = useState(() => Date.now());
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const remaining = countdownToLaunch(now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isLaunchOpen(now)) void navigate({ to: "/", replace: true });
  }, [navigate, now]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const result = await createLaunchSignupFn({ data: { phone, consent } });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSubmitted(true);
      setMessage("You're on the list. We'll message you when browsing opens.");
    } catch (cause) {
      console.error("Could not save launch signup", cause);
      setError("We couldn't save your number. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-xl text-center">
        <div className="flex justify-center">
          <Brand size="large" wordmarkClassName="text-primary" pulseMark />
        </div>
        <h1 className="mt-6 font-display text-[clamp(20px,6.4vw,32px)] font-medium leading-tight tracking-tight sm:leading-10">
          <span className="block whitespace-nowrap">We’re opening for browsing</span>
          <span className="block">tomorrow</span>
        </h1>
        <p className="mx-auto mt-2 max-w-[520px] text-sm text-muted-foreground">
          Instay Homes helps students in Zambia find a place to stay near campus and connect with
          landlords. We’re getting everything ready for you.
        </p>

        <section aria-label="Time until opening" className="mt-7">
          <div className="mx-auto flex max-w-[360px] justify-center gap-2 sm:gap-3">
            {units.map(([key, label]) => (
              <NumberTile key={key} value={remaining[key]} label={label} />
            ))}
          </div>
        </section>

        <section className="mx-auto mt-8 max-w-sm">
          {submitted ? (
            <div
              className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-left"
              role="status"
            >
              <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              <span>{message}</span>
            </div>
          ) : (
            <>
              {!formOpen && (
                <button
                  type="button"
                  aria-expanded={formOpen}
                  aria-controls="launch-signup-form"
                  onClick={() => setFormOpen(true)}
                  className={button.primary}
                >
                  Get notified
                </button>
              )}
              <AnimatePresence initial={false}>
                {formOpen && (
                  <motion.div
                    id="launch-signup-form"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                    className="text-left"
                  >
                    <h2 className="type-title text-center">Get a launch notification</h2>
                    <p className="mt-1 text-center text-sm text-muted-foreground">
                      Enter your number with its country code.
                    </p>
                    <form onSubmit={submit} className="mt-4 space-y-3">
                      <label className="sr-only" htmlFor="launch-phone">
                        Phone number including country code
                      </label>
                      <input
                        id="launch-phone"
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        required
                        maxLength={32}
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="+260 97 000 0000"
                        className={input}
                      />
                      <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={consent}
                          onChange={(event) => setConsent(event.target.checked)}
                          className="mt-1 size-4 shrink-0 accent-primary"
                        />
                        <span>
                          It’s okay to send me one message when Instay Homes opens for browsing.
                        </span>
                      </label>
                      {error && (
                        <p className="text-[13px] text-destructive" role="alert">
                          {error}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={submitting || !consent}
                        className={`${button.primary} w-full justify-center gap-2`}
                      >
                        {submitting ? "Adding you…" : "Let me know when it’s live"}
                        {!submitting && <ArrowRight className="size-4" aria-hidden />}
                      </button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
