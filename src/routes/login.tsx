import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft, Check, Clock, Loader2, X } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { GoogleIcon } from "@/components/google-icon";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import {
  refreshProfile,
  signInWithEmail,
  signInWithGoogle,
  updateProfile,
  useAuth,
  verifyEmailCode,
} from "@/lib/auth";
import { safeReturnPath, usePlusUser, type PlusUser } from "@/lib/plus";
import {
  RESEND_SECONDS,
  describeSignInError,
  joinName,
  needsName,
  type SignInError,
} from "@/lib/signin";
import { useUniversities } from "@/lib/universities";
import { homeById, useCatalog, type Room } from "@/lib/homes";

// One page for logging in and signing up, with no passwords: Google, or email + 6-digit code
// (Supabase email OTP). New students give their name (phone and university optional); returning
// students go straight back to the page they came from. Google returns to this page with
// ?from=<where they were>, so a first-time Google user is asked their name here too.
type LoginSearch = {
  from?: string | undefined;
  home?: string | undefined;
  room?: string | undefined;
  error?: string | undefined;
  error_code?: string | undefined;
};
const str = (value: unknown) => (typeof value === "string" ? value : undefined);

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    from: str(search["from"]),
    home: str(search["home"]),
    room: str(search["room"]),
    error: str(search["error"]),
    error_code: str(search["error_code"]),
  }),
  head: () => ({
    meta: [
      { title: "Log in or sign up | Instayhomes" },
      { property: "og:title", content: "Log in or sign up | Instayhomes" },
      {
        property: "og:description",
        content: "Log in or sign up to Instayhomes with Google or your email. No password needed.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "Log in or sign up to Instayhomes with Google or your email. No password needed.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

type Step = "start" | "code" | "name" | "welcome";
const press =
  "outline-none transition-[scale,background-color,border-color,color,opacity] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 motion-reduce:active:scale-100";

function LoginPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const returnTo = safeReturnPath(search.from);
  useCatalog();
  const room = homeById(search.home)?.rooms.find((r) => r.id === search.room) ?? null;

  const auth = useAuth();
  const user = usePlusUser();
  const [step, setStep] = useState<Step>("start");
  const [email, setEmail] = useState("");
  const askName = auth.status === "signedIn" && needsName(auth.profile);

  // Once the real session exists (code verified, or back from Google): new people give their
  // name first, everyone else sees the welcome and goes back to where they were.
  useEffect(() => {
    if (auth.status !== "signedIn") return;
    setStep((current) => (askName ? "name" : current === "welcome" ? current : "welcome"));
  }, [auth.status, askName]);

  // After the welcome, go back to where they were.
  useEffect(() => {
    if (step !== "welcome") return;
    const timer = window.setTimeout(() => void navigate({ to: returnTo, replace: true }), 1400);
    return () => window.clearTimeout(timer);
  }, [step, navigate, returnTo]);

  const backTo: Record<Step, Step | null> = {
    start: null,
    code: "start",
    name: null,
    welcome: null,
  };
  const titles: Record<Step, string> = {
    start: "Log in or sign up",
    code: "Confirm your email",
    name: "Finish signing up",
    welcome: "Instayhomes",
  };

  return (
    <div className="grid min-h-svh bg-background text-foreground lg:grid-cols-2">
      {/* Desktop: room photo with the promise; phones go straight to the form. */}
      <aside className="relative hidden overflow-hidden lg:block">
        <img
          src="https://images.unsplash.com/photo-1761370981349-f66946720dd1?q=80&w=1974&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/5 to-black/75"
          aria-hidden
        />
        <Link
          to="/"
          className="absolute left-8 top-7 rounded-sm font-display text-2xl tracking-wide text-white outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
        >
          INSTAYHOMES
        </Link>
        <div className="absolute inset-x-8 bottom-8 text-white">
          <p className="text-[36px] font-medium  leading-[0.92] tracking-[-0.06em]">
            YOUR NEXT HOME
            <br />
            IS ONE CHAT AWAY
          </p>
          <p className="mt-3 max-w-md text-base text-pretty opacity-90">
            Landlords we've checked, and your money back if a home you contacted is fake, taken or
            not as shown.
          </p>
        </div>
      </aside>

      <main className="flex flex-col">
        <header className="relative flex h-14 items-center justify-center border-b px-4 text-sm font-semibold lg:border-0">
          {backTo[step] ? (
            <button
              type="button"
              onClick={() => setStep(backTo[step]!)}
              aria-label="Back"
              className={`absolute left-2 flex size-10 items-center justify-center rounded-full hover:bg-muted ${press}`}
            >
              <ArrowLeft className="size-5" />
            </button>
          ) : (
            <Link
              to={returnTo}
              aria-label="Close"
              className={`absolute left-2 flex size-10 items-center justify-center rounded-full hover:bg-muted ${press}`}
            >
              <X className="size-5" />
            </Link>
          )}
          <span className="lg:hidden">{titles[step]}</span>
        </header>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 lg:justify-center lg:pt-0">
          <div
            key={step}
            className="flex flex-1 flex-col animate-in fade-in slide-in-from-right-2 duration-200 ease-out lg:flex-none"
          >
            {step === "start" && (
              <StartStep
                room={room}
                returnTo={returnTo}
                googleError={search.error}
                onEmail={(value) => {
                  setEmail(value);
                  setStep("code");
                }}
              />
            )}
            {step === "code" && <CodeStep email={email} onChangeEmail={() => setStep("start")} />}
            {step === "name" && <NameStep />}
            {step === "welcome" && user && (
              <WelcomeStep user={user} room={room} returnTo={returnTo} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function StartStep({
  room,
  returnTo,
  googleError,
  onEmail,
}: {
  room: Room | null;
  returnTo: string;
  googleError: string | undefined;
  onEmail: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [error, setError] = useState<"google-cancelled" | "google-failed" | "send-failed" | null>(
    googleError ? (googleError === "access_denied" ? "google-cancelled" : "google-failed") : null,
  );
  const [message, setMessage] = useState<string | null>(null);

  // Google sends them back here (with ?from=where they were) once signed in; if the sign-in
  // didn't finish it adds ?error=... instead.
  const google = async () => {
    setBusy("google");
    setError(null);
    const back = `/login?from=${encodeURIComponent(returnTo)}`;
    const { error: failure } = await signInWithGoogle(back);
    // On success the browser is already leaving for Google.
    if (failure) {
      setBusy(null);
      setError("google-failed");
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setBusy("email");
    const { error: failure } = await signInWithEmail(email);
    if (failure) {
      setBusy(null);
      setError("send-failed");
      setMessage(describeSignInError(failure, "send")?.text ?? null);
      return;
    }
    onEmail(email.trim());
  };

  const errorCopy = {
    "google-cancelled": {
      title: "Google sign-in was cancelled",
      text: "Nothing changed. Try again, or use your email instead.",
    },
    "google-failed": {
      title: "Google didn't respond",
      text: "Check your connection and try again, or use your email instead.",
    },
    "send-failed": {
      title: "We couldn't send your code",
      text: message ?? "Please try again.",
    },
  } as const;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-balance lg:text-3xl">
        <span className="lg:hidden">Welcome to Instayhomes</span>
        <span className="hidden lg:inline">Log in or sign up</span>
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">No password needed.</p>

      {room && (
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-muted p-3">
          {room.images[0] && (
            <img
              src={room.images[0].src}
              alt=""
              className="size-11 shrink-0 rounded-lg object-cover"
            />
          )}
          <div className="min-w-0 text-sm">
            <p className="text-xs text-muted-foreground">Log in to message the landlord of</p>
            <p className="truncate font-semibold">
              {room.shortName} · K{room.price.toLocaleString("en")}/month
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 flex gap-3 rounded-xl bg-destructive/10 p-3.5 text-sm animate-in fade-in slide-in-from-top-1 duration-200 ease-out"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="min-w-0 text-pretty">
            <p className="font-semibold">{errorCopy[error].title}</p>
            <p className="text-muted-foreground">{errorCopy[error].text}</p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => void google()}
        disabled={busy !== null}
        className={`mt-6 inline-flex w-full items-center justify-center gap-3 rounded-lg border-2 border-foreground px-5 py-3.5 text-base font-semibold hover:bg-muted disabled:opacity-60 ${press}`}
      >
        {busy === "google" ? <Loader2 className="size-5 animate-spin" /> : <GoogleIcon />}
        {busy === "google"
          ? "Signing in…"
          : error?.startsWith("google")
            ? "Try Google again"
            : "Continue with Google"}
      </button>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
        or
      </div>

      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <label
          className={`block rounded-lg border-2 px-4 pb-2.5 pt-2 transition-[border-color] duration-150 ease-out focus-within:border-foreground focus-within:shadow-[0_0_0_4px_var(--color-muted)] has-[input:user-invalid]:border-destructive`}
        >
          <span className="block text-xs font-semibold text-muted-foreground">Email</span>
          <input
            required
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground/70"
          />
        </label>
        <button
          type="submit"
          disabled={busy !== null}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3.5 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 ${press}`}
        >
          {busy === "email" && <Loader2 className="size-5 animate-spin" />}{" "}
          {busy === "email" ? "Sending code…" : "Continue"}
        </button>
      </form>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        We'll email you a 6-digit code to log in. By continuing you agree to our{" "}
        <Link
          to="/terms"
          className={`font-medium text-foreground underline underline-offset-2 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 decoration-foreground/40 transition-[text-decoration-color] duration-150 hover:decoration-foreground`}
        >
          Terms
        </Link>{" "}
        and{" "}
        <Link
          to="/privacy"
          className={`font-medium text-foreground underline underline-offset-2 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 decoration-foreground/40 transition-[text-decoration-color] duration-150 hover:decoration-foreground`}
        >
          Privacy Policy
        </Link>
        .
      </p>

      <div className="mt-auto pt-10 lg:mt-10 lg:pt-0">
        <div className="mb-3 flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
          Are you a landlord?
        </div>
        <Link
          to="/landlords"
          className={`flex w-full justify-center rounded-lg border-2 px-5 py-3 text-sm font-semibold hover:bg-muted ${press}`}
        >
          List your property
        </Link>
      </div>
    </>
  );
}

function CodeStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<SignInError | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  // Logs in by itself once the 6th digit is in. The page moves on when the session appears.
  const verify = async (value: string) => {
    if (value.length !== 6 || busy) return;
    setBusy(true);
    setError(null);
    const { error: failure } = await verifyEmailCode(email, value);
    if (failure) {
      const described = describeSignInError(failure, "verify");
      setBusy(false);
      setTries((n) => n + 1);
      setCode("");
      setError(described);
      if (described?.waitSeconds) setWait(described.waitSeconds);
      return;
    }
    // Make sure the new session and profile are loaded before the page decides what comes next.
    await refreshProfile();
  };

  const sendNew = async () => {
    if (sending) return;
    setSending(true);
    setError(null);
    const { error: failure } = await signInWithEmail(email);
    setSending(false);
    if (failure) {
      const described = describeSignInError(failure, "send");
      setError(described);
      setWait(described?.waitSeconds ?? RESEND_SECONDS);
      return;
    }
    setWait(RESEND_SECONDS);
    setResent(true);
    setTries(0);
    setCode("");
  };

  const wrong = error?.kind === "code";
  const errorTitle = {
    rate: "Slow down a little",
    code: "That code didn't work",
    network: "You seem to be offline",
    other: "Something went wrong",
  } as const;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-balance lg:text-3xl">
        Enter your code
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        We sent a 6-digit code to <span className="font-semibold text-foreground">{email}</span>.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 flex gap-3 rounded-xl bg-destructive/10 p-3.5 text-sm animate-in fade-in slide-in-from-top-1 duration-200 ease-out"
        >
          {error.kind === "rate" ? (
            <Clock className="mt-0.5 size-4 shrink-0 text-destructive" />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          )}
          <div className="min-w-0 text-pretty">
            <p className="font-semibold">{errorTitle[error.kind]}</p>
            <p className="text-muted-foreground">{error.text}</p>
          </div>
        </div>
      )}

      <div
        key={tries}
        className={`mt-6 ${wrong ? "animate-[shake_0.35s_ease-in-out] motion-reduce:animate-none" : ""} ${busy ? "pointer-events-none opacity-60" : ""} transition-opacity duration-200`}
      >
        <InputOTP
          maxLength={6}
          value={code}
          disabled={busy}
          onChange={(value) => {
            const digits = value.replace(/\D/g, "");
            setCode(digits);
            if (wrong && digits.length > 0) setError(null);
            void verify(digits);
          }}
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          containerClassName="w-full"
          aria-label="6-digit code"
          aria-invalid={wrong}
        >
          <InputOTPGroup className="grid w-full grid-cols-6 gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <InputOTPSlot
                key={i}
                index={i}
                className={`aspect-[4/5] h-auto w-full rounded-lg border-2 text-xl font-semibold tabular-nums transition-[border-color] duration-150 ease-out first:rounded-lg last:rounded-lg ${wrong ? "border-destructive" : ""}`}
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>

      <div className="mt-3 flex min-h-10 items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground" aria-live="polite">
          {busy
            ? "Signing you in…"
            : sending
              ? "Sending a new code…"
              : resent && !error
                ? "New code sent."
                : "Didn't get it? Check spam."}
        </span>
        {wait > 0 ? (
          <span className="text-muted-foreground tabular-nums">
            Resend in {Math.floor(wait / 60)}:{String(wait % 60).padStart(2, "0")}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void sendNew()}
            disabled={sending}
            className={`-mr-2 min-h-10 px-2 font-semibold underline underline-offset-4 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 decoration-foreground/40 transition-[text-decoration-color] duration-150 hover:decoration-foreground disabled:opacity-60`}
          >
            {resent ? "Send again" : "Resend code"}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => void verify(code)}
        disabled={code.length !== 6 || busy}
        className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-5 py-3.5 text-base font-semibold text-background disabled:opacity-30 ${press}`}
      >
        {busy && <Loader2 className="size-5 animate-spin" />} Continue
      </button>
      <button
        type="button"
        onClick={onChangeEmail}
        className={`mx-auto mt-3 min-h-10 px-2 text-center text-sm font-medium underline underline-offset-4 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 decoration-foreground/40 transition-[text-decoration-color] duration-150 hover:decoration-foreground`}
      >
        Use a different email
      </button>
    </>
  );
}

function NameStep() {
  const universities = useUniversities();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [phone, setPhone] = useState("");
  const [uni, setUni] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const universityId = universities.find((u) => u.short === uni)?.id ?? null;
    const { error: failure } = await updateProfile({
      name: joinName(first, last),
      phone,
      universityId,
    });
    if (failure) {
      setBusy(false);
      setError("We couldn't save your details. Check your connection and try again.");
    }
    // On success the profile reloads and the page moves on to the welcome.
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-1 flex-col lg:flex-none">
      <p className="flex w-fit items-center gap-2 rounded-lg bg-emerald-600/10 px-3 py-2 text-sm font-medium text-emerald-700">
        <Check className="size-4" /> Email confirmed
      </p>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight text-balance lg:text-3xl">
        What should we call you?
      </h1>

      <div className="mt-5 space-y-3">
        <Field label="First name">
          <input
            required
            autoFocus
            autoComplete="given-name"
            value={first}
            onChange={(e) => setFirst(e.target.value)}
            className="w-full bg-transparent text-base outline-none"
          />
        </Field>
        <Field label="Last name">
          <input
            required
            autoComplete="family-name"
            value={last}
            onChange={(e) => setLast(e.target.value)}
            className="w-full bg-transparent text-base outline-none"
          />
        </Field>
      </div>

      <div className="mt-3">
        <Field label="Phone (optional)">
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full bg-transparent text-base outline-none"
          />
        </Field>
      </div>

      {universities.length > 0 && (
        <fieldset className="mt-6">
          <legend className="text-sm font-semibold">
            Where do you study?{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {[...universities.slice(0, 6).map((u) => u.short), "Other"].map((short) => {
              const on = uni === short;
              return (
                <button
                  key={short}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setUni(on ? undefined : short)}
                  className={`min-h-10 rounded-full border-2 px-3.5 py-1.5 text-sm font-medium ${press} ${on ? "border-foreground bg-foreground text-background" : "hover:border-foreground/40"}`}
                >
                  {short}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="mt-auto pt-8 lg:mt-8 lg:pt-0">
        {error && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3.5 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 ${press}`}
        >
          {busy && <Loader2 className="size-5 animate-spin" />} Create my account
        </button>
        <p className="mt-2.5 text-center text-xs text-pretty text-muted-foreground">
          Your name is shared with landlords you message.
        </p>
      </div>
    </form>
  );
}

function WelcomeStep({
  user,
  room,
  returnTo,
}: {
  user: PlusUser;
  room: Room | null;
  returnTo: string;
}) {
  const firstName = user.name.trim().split(/\s+/)[0] || "there";
  const destination = room ? room.shortName : returnTo === "/" ? "the home page" : "where you were";
  return (
    <div
      className="flex flex-col items-center pt-10 text-center animate-in fade-in zoom-in-95 duration-300 ease-out lg:pt-0"
      aria-live="polite"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-foreground text-2xl font-semibold text-background">
        {firstName.charAt(0).toUpperCase()}
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight text-balance lg:text-3xl">
        Welcome, {firstName}
      </h1>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Taking you back to {destination}…
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block rounded-lg border-2 px-4 pb-2.5 pt-2 transition-[border-color] duration-150 ease-out focus-within:border-foreground focus-within:shadow-[0_0_0_4px_var(--color-muted)]">
      <span className="block text-xs font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
