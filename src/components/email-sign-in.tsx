// The one sign-in and sign-up form, with no redirects or emails: email and password, plus a name
// when the account is new. Used by the login page and the payment screen.
import { Link } from "@tanstack/react-router";
import { AlertCircle, Clock, Eye, EyeOff, Loader2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { teamChatLink } from "@/components/contact-landlord";
import { logIn, signUp } from "@/lib/auth";
import { describeSignInError, type SignInError } from "@/lib/signin";

type Heading = (title: string, description: ReactNode) => ReactNode;

const press =
  "outline-none transition-[scale,background-color,border-color,color,opacity] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 motion-reduce:active:scale-100";
const textLink =
  "rounded-sm underline underline-offset-4 outline-none decoration-foreground/40 transition-[text-decoration-color] duration-150 hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const errorTitle = {
  rate: "Slow down a little",
  password: "Check your password",
  network: "You seem to be offline",
  other: "Something went wrong",
} as const;

export function EmailSignIn({
  heading,
  intro,
  onSignedIn,
}: {
  heading: Heading;
  /** Shown above the name and email fields only. */
  intro?: ReactNode;
  onSignedIn?: () => void;
}) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SignInError | null>(null);

  const change = (next: typeof mode) => {
    setMode(next);
    setError(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // The payment screen is itself a form; keep this submit from reaching it.
    event.stopPropagation();
    setBusy(true);
    setError(null);
    const { error: failure } =
      mode === "signup" ? await signUp(name, email, password) : await logIn(email, password);
    setBusy(false);
    if (failure) setError(describeSignInError(failure));
    else onSignedIn?.();
  };

  const copy = {
    signup: {
      title: "Create your account",
      description: "It takes a few seconds.",
      action: "Sign up",
    },
    login: { title: "Welcome back", description: "Log in to carry on.", action: "Log in" },
  }[mode];
  // Passwords can't be reset by email yet, so the team helps on WhatsApp.
  const helpLink = teamChatLink("Hi Instayhomes, I forgot my password.");

  return (
    <>
      {heading(copy.title, copy.description)}
      {intro}
      {error && <ErrorNote error={error} />}

      <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-3">
        {mode === "signup" && (
          <Field label="Your name">
            <input
              required
              autoComplete="name"
              // Blank spaces are not a name.
              pattern=".*\S.*"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full bg-transparent text-base outline-none"
            />
          </Field>
        )}
        <Field label="Email">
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
        </Field>
        <div className="relative">
          <Field label="Password">
            <input
              // A new key per mode lets the browser offer the right autofill.
              key={mode}
              required
              type={show ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              minLength={mode === "login" ? undefined : 8}
              placeholder={mode === "login" ? undefined : "At least 8 characters"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full bg-transparent pr-10 text-base outline-none placeholder:text-muted-foreground/70"
            />
          </Field>
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            aria-label={show ? "Hide password" : "Show password"}
            className={`absolute right-2 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted ${press}`}
          >
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
        {mode === "login" && helpLink && (
          <a
            href={helpLink}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex min-h-10 items-center text-sm font-medium ${textLink}`}
          >
            Forgot password?
          </a>
        )}
        <button
          type="submit"
          disabled={busy}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3.5 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 ${press}`}
        >
          {busy && <Loader2 className="size-5 animate-spin" />}
          {copy.action}
        </button>
      </form>

      <p className="mt-3 text-center text-sm text-muted-foreground">
        {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
        <button
          type="button"
          onClick={() => change(mode === "login" ? "signup" : "login")}
          className={`min-h-10 font-semibold text-foreground ${textLink}`}
        >
          {mode === "signup" ? "Log in" : "Sign up"}
        </button>
      </p>
      {mode === "signup" && (
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Your name is shared with landlords you message. By signing up you agree to our{" "}
          <Link to="/terms" className={`font-medium text-foreground ${textLink}`}>
            Terms
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className={`font-medium text-foreground ${textLink}`}>
            Privacy Policy
          </Link>
          .
        </p>
      )}
    </>
  );
}

function ErrorNote({ error }: { error: SignInError }) {
  const Icon = error.kind === "rate" ? Clock : AlertCircle;
  return (
    <div
      role="alert"
      className="mt-5 flex gap-3 rounded-xl bg-destructive/10 p-3.5 text-sm animate-in fade-in slide-in-from-top-1 duration-200 ease-out"
    >
      <Icon className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="min-w-0 text-pretty">
        <p className="font-semibold">{errorTitle[error.kind]}</p>
        <p className="text-muted-foreground">{error.text}</p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block rounded-lg border-2 px-4 pb-2.5 pt-2 transition-[border-color] duration-150 ease-out focus-within:border-foreground focus-within:shadow-[0_0_0_4px_var(--color-muted)] has-[input:user-invalid]:border-destructive">
      <span className="block text-xs font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
