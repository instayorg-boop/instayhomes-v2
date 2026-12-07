// Pure helpers for the sign-in screens (no I/O), unit tested in src/test/signin.test.ts.

export type SignInErrorKind = "rate" | "code" | "network" | "other";
export type SignInError = { kind: SignInErrorKind; text: string; waitSeconds?: number };

export const RESEND_SECONDS = 30;

/** Seconds named in a rate-limit message ("...only request this after 46 seconds"), or null. */
export function secondsFromMessage(message: string): number | null {
  const m = /(\d+)\s*(?:second|sec)/i.exec(message);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Turns an auth error message into friendly copy and what kind of problem it was. */
export function describeSignInError(
  message: string | null | undefined,
  step: "send" | "verify",
): SignInError | null {
  if (!message) return null;
  const m = message.toLowerCase();
  if (/rate limit|too many|only request this after|over_.*_rate_limit/.test(m)) {
    const waitSeconds = secondsFromMessage(message) ?? 60;
    return {
      kind: "rate",
      waitSeconds,
      text: `Too many tries. Please wait ${waitSeconds} seconds and try again.`,
    };
  }
  if (/failed to fetch|network|offline|timeout|load failed/.test(m)) {
    return {
      kind: "network",
      text: "We couldn't reach Instayhomes. Check your connection and try again.",
    };
  }
  if (step === "verify" && /expired|invalid|incorrect|otp|token/.test(m)) {
    return {
      kind: "code",
      text: "That code is wrong or has expired. Check the latest email from us, or send a new code.",
    };
  }
  if (step === "send" && /invalid.*email|valid email|email address/.test(m)) {
    return {
      kind: "other",
      text: "That email address doesn't look right. Check it and try again.",
    };
  }
  return { kind: "other", text: "Something went wrong. Please try again." };
}

/** Splits "Mwila Chanda Banda" into first and last name (last may be empty). */
export function splitName(full: string): { first: string; last: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

export const joinName = (first: string, last: string) => `${first.trim()} ${last.trim()}`.trim();

/** A signed-in user still has to say what to call them. */
export function needsName(profile: { name: string } | null | undefined): boolean {
  return !profile || !profile.name.trim();
}

/** "mwila.banda@x.com" -> "Mwila Banda": only a display fallback, never saved. */
export function nameFromEmail(email: string | null | undefined): string {
  const local = (email ?? "").split("@")[0] ?? "";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export type SignedInUser = {
  name: string;
  email: string;
  phone: string;
  universityId: string | null;
  university?: string | undefined;
};

/** Shapes the auth session + profile into what the UI shows. */
export function toSignedInUser(
  user: { email: string | null },
  profile: { name: string; phone: string; universityId: string | null } | null,
  universityList: readonly { id: string; name: string }[],
): SignedInUser {
  const universityId = profile?.universityId ?? null;
  const university = universityId
    ? universityList.find((u) => u.id === universityId)?.name
    : undefined;
  return {
    name: profile?.name.trim() || nameFromEmail(user.email),
    email: user.email ?? "",
    phone: profile?.phone ?? "",
    universityId,
    university,
  };
}
