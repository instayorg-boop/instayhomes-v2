// The one sign-in and sign-up form, with email-code verification for new accounts. Used by the
// login page and the payment screen.
import { Link } from "@tanstack/react-router";
import { AlertCircle, Clock, Eye, EyeOff, Loader2 } from "@/components/icons";
import { useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { usePostHog } from "@posthog/react";
import { button, input, link } from "@/components/calm-ui";
import { teamChatLink } from "@/components/contact-landlord";
import { logIn, resendSignupCode, signUp, verifySignupCode } from "@/lib/auth";
import { textableNumber } from "@/lib/launch-sms";
import { tiktokTrack } from "@/lib/tiktok-pixel";
import { describeSignInError, type SignInError } from "@/lib/signin";
import { cn } from "@/lib/utils";

type Heading = (title: string, description: ReactNode) => ReactNode;

const textLink = `rounded-md ${link}`;
const field = cn(input, "mt-1.5 block font-normal user-invalid:border-destructive");
const errorTitle = {
  rate: "Slow down a little",
  password: "Check your password",
  network: "You seem to be offline",
  account: "Email already in use",
  other: "Something went wrong",
} as const;

export function EmailSignIn({
  heading,
  intro,
  onSignedIn,
  initialMode = "signup",
}: {
  heading: Heading;
  /** Shown above the name and email fields only. */
  intro?: ReactNode;
  onSignedIn?: () => void;
  initialMode?: "signup" | "login";
}) {
  const [mode, setMode] = useState<"signup" | "login">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const phoneRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [signupEmail, setSignupEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<SignInError | null>(null);
  const posthog = usePostHog();

  const change = (next: typeof mode) => {
    setMode(next);
    setVerificationPending(false);
    setVerificationCode("");
    setNotice("");
    setError(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // The payment screen is itself a form; keep this submit from reaching it.
    event.stopPropagation();
    const submittedMode = mode;
    // The WhatsApp number lets the team help if payment gets stuck; check it before anything else.
    const whatsapp = textableNumber(phone);
    if (submittedMode === "signup" && !whatsapp) {
      setPhoneTouched(true);
      phoneRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    setNotice("");
    const result =
      submittedMode === "signup"
        ? await signUp(name, email, password, whatsapp ?? undefined)
        : await logIn(email, password);
    setBusy(false);
    if (result.error) {
      setError(describeSignInError(result.error));
      return;
    }
    if ("needsEmailVerification" in result && result.needsEmailVerification) {
      setSignupEmail(email.trim());
      setVerificationPending(true);
      setVerificationCode("");
      setPassword("");
      return;
    }
    posthog?.capture(submittedMode === "signup" ? "user_signed_up" : "user_logged_in", {
      method: "email_password",
    });
    if (submittedMode === "signup") tiktokTrack("CompleteRegistration");
    onSignedIn?.();
  };

  const verifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setBusy(true);
    setError(null);
    setNotice("");
    const result = await verifySignupCode(signupEmail, verificationCode);
    setBusy(false);
    if (result.error) {
      setError(describeSignInError(result.error));
      return;
    }
    posthog?.capture("user_signed_up", { method: "email_password" });
    tiktokTrack("CompleteRegistration");
    onSignedIn?.();
  };

  const resendCode = async () => {
    setBusy(true);
    setError(null);
    setNotice("");
    const result = await resendSignupCode(signupEmail);
    setBusy(false);
    if (result.error) {
      setError(describeSignInError(result.error));
      return;
    }
    setVerificationCode("");
    setNotice("A new verification code has been sent.");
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
  const helpLink = teamChatLink("Hi Instay Homes, I forgot my password.");

  return (
    <>
      {verificationPending ? (
        <>
          {heading(
            "Check your email",
            <>
              Enter the 6-digit code we sent to <strong>{signupEmail}</strong>.
            </>,
          )}
          {notice && (
            <p role="status" className="mt-3 text-sm text-success">
              {notice}
            </p>
          )}
          {error && <ErrorNote error={error} />}
          <form onSubmit={(event) => void verifyCode(event)} className="mt-4 space-y-3">
            <Field label="6-digit verification code">
              <input
                required
                autoFocus
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={verificationCode}
                onChange={(event) =>
                  setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className={cn(field, "text-center text-xl font-semibold tracking-[0.35em]")}
              />
            </Field>
            <button
              type="submit"
              disabled={busy || !/^\d{6}$/.test(verificationCode)}
              className={cn(button.primary, "h-11 w-full text-[15px]")}
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              Verify email
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px]">
            <button
              type="button"
              onClick={() => void resendCode()}
              disabled={busy}
              className={`min-h-8 ${textLink}`}
            >
              Resend code
            </button>
            <button
              type="button"
              onClick={() => change("signup")}
              disabled={busy}
              className={`min-h-8 ${textLink}`}
            >
              Use a different email
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            If it isn&apos;t in your inbox, check your spam folder.
          </p>
        </>
      ) : (
        <>
          {heading(copy.title, copy.description)}
          <div
            role="note"
            className="mt-4 rounded-lg border bg-tint px-3 py-2.5 text-[13px] leading-5"
          >
            <p className="font-medium">Used Instay Homes before?</p>
            <p className="mt-0.5 text-muted-foreground">
              {mode === "signup"
                ? "We’ve moved to a new system, so old accounts weren’t carried over. Please create a new account, even if you signed up before."
                : "We’ve moved to a new system, so old accounts weren’t carried over. Choose Sign up below to create a new account."}
            </p>
          </div>
          {intro}
          {error && <ErrorNote error={error} />}

          <form onSubmit={(event) => void submit(event)} className="mt-4 space-y-3">
            {mode === "signup" && (
              <Field label="Your name">
                <input
                  required
                  autoComplete="name"
                  // Blank spaces are not a name.
                  pattern=".*\S.*"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={field}
                />
              </Field>
            )}
            {mode === "signup" && (
              <WhatsAppField
                inputRef={phoneRef}
                value={phone}
                onChange={setPhone}
                onBlur={() => setPhoneTouched(true)}
                invalid={phoneTouched && !textableNumber(phone)}
              />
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
                className={field}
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
                  className={cn(field, "pr-10")}
                />
              </Field>
              <button
                type="button"
                onClick={() => setShow((value) => !value)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute bottom-0 right-0 flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:text-foreground"
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {mode === "login" && helpLink && (
              <a
                href={helpLink}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex min-h-8 items-center text-[13px] ${textLink}`}
              >
                Forgot password?
              </a>
            )}
            <button
              type="submit"
              disabled={busy}
              className={cn(button.primary, "h-11 w-full text-[15px]")}
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              {copy.action}
            </button>
          </form>

          <p className="mt-3 text-center text-[13px] text-muted-foreground">
            {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
            <button
              type="button"
              onClick={() => change(mode === "login" ? "signup" : "login")}
              className={`min-h-8 ${textLink}`}
            >
              {mode === "signup" ? "Log in" : "Sign up"}
            </button>
          </p>
          {mode === "signup" && (
            <p className="mt-2 text-xs text-muted-foreground">
              Your name is shared with landlords you message. By signing up you agree to our{" "}
              <Link to="/terms" className={textLink}>
                Terms
              </Link>{" "}
              and{" "}
              <Link to="/privacy" className={textLink}>
                Privacy Policy
              </Link>
              .
            </p>
          )}
        </>
      )}
    </>
  );
}

function ErrorNote({ error }: { error: SignInError }) {
  const Icon = error.kind === "rate" ? Clock : AlertCircle;
  return (
    <div
      role="alert"
      className="mt-4 flex gap-2.5 rounded-lg bg-destructive/10 px-3 py-2 text-[13px] animate-in fade-in slide-in-from-top-1 duration-200 ease-out"
    >
      <Icon className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="min-w-0 text-pretty">
        <p className="font-medium">{errorTitle[error.kind]}</p>
        <p className="text-muted-foreground">{error.text}</p>
      </div>
    </div>
  );
}

/** One field, Zambia's +260 shown in front. Typing "+" switches to another country's number. */
function WhatsAppField({
  inputRef,
  value,
  onChange,
  onBlur,
  invalid,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  invalid: boolean;
}) {
  const international = value.trim().startsWith("+");
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        WhatsApp number
      </label>
      <span className="relative mt-1.5 block">
        {!international && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground"
          >
            +260
          </span>
        )}
        <input
          id={id}
          ref={inputRef}
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="97 123 4567"
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-hint`}
          value={value}
          // Digits, spaces and a leading "+" only; at most a full international number.
          onChange={(event) =>
            onChange(
              event.target.value
                .replace(/[^\d+ ]/g, "")
                .replace(/(?!^)\+/g, "")
                .slice(0, 18),
            )
          }
          onBlur={onBlur}
          className={cn(
            input,
            "block font-normal",
            !international && "pl-14",
            invalid && "border-destructive",
          )}
        />
      </span>
      <span
        id={`${id}-hint`}
        className={cn(
          "mt-1 block text-xs font-normal",
          invalid ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {invalid
          ? "Enter a WhatsApp number like 97 123 4567, or start with + for another country."
          : "We only use it to help you on WhatsApp if you get stuck."}
      </span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block font-medium">{label}</span>
      {children}
    </label>
  );
}
