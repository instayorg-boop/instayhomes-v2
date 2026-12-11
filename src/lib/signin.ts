// Pure helpers for the sign-in screens (no I/O), unit tested in src/test/signin.test.ts.

export type SignInErrorKind = "rate" | "password" | "network" | "account" | "other";
export type SignInError = { kind: SignInErrorKind; text: string };

/** Turns an auth error message into friendly copy and what kind of problem it was. */
export function describeSignInError(message: string | null | undefined): SignInError | null {
  if (!message) return null;
  const m = message.toLowerCase();
  if (/rate limit|too many|only request this after|over_.*_rate_limit/.test(m)) {
    return { kind: "rate", text: "Too many tries. Please wait a minute and try again." };
  }
  if (/failed to fetch|network|offline|timeout|load failed/.test(m)) {
    return {
      kind: "network",
      text: "We couldn't reach Instay Homes. Check your connection and try again.",
    };
  }
  if (/invalid login credentials/.test(m)) {
    return {
      kind: "password",
      text: "Wrong email or password. Check both and try again.",
    };
  }
  if (/email not confirmed/.test(m)) {
    return {
      kind: "other",
      text: "Verify your email with the code we sent before logging in.",
    };
  }
  if (/token.*(expired|invalid)|(expired|invalid).*token/.test(m)) {
    return {
      kind: "other",
      text: "That code is incorrect or expired. Request a new one and try again.",
    };
  }
  if (/password should|weak/.test(m)) {
    return {
      kind: "password",
      text: "Choose a stronger password: at least 8 characters that are hard to guess.",
    };
  }
  if (/already registered/.test(m)) {
    return {
      kind: "account",
      text: "An account with that email already exists. Log in instead, or use a different email.",
    };
  }
  if (/invalid.*email|valid email|email address/.test(m)) {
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
