// Client auth state: one module-level store fed by Supabase onAuthStateChange. No provider needed.
// SSR-safe: on the server the status is always "loading".
import { readArrival } from "@/lib/arrival";
import { useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, dbConfigured } from "@/lib/db/client";
import { mapRoles, type AppRole } from "@/lib/auth-core";

export type { AppRole };
export type AuthStatus = "loading" | "signedOut" | "signedIn";
export type AuthUser = { id: string; email: string | null };
export type AuthProfile = { name: string; phone: string; universityId: string | null };
export type AuthState = {
  status: AuthStatus;
  user: AuthUser | null;
  profile: AuthProfile | null;
  roles: AppRole[];
  isAdmin: boolean;
};
export type AuthApi = AuthState & { refreshProfile(): Promise<void> };

const LOADING: AuthState = {
  status: "loading",
  user: null,
  profile: null,
  roles: [],
  isAdmin: false,
};
const SIGNED_OUT: AuthState = { ...LOADING, status: "signedOut" };

let state: AuthState = LOADING;
let started = false;
let api: AuthApi = { ...state, refreshProfile };
const listeners = new Set<() => void>();

function set(next: AuthState) {
  state = next;
  api = { ...state, refreshProfile };
  listeners.forEach((l) => l());
}

async function loadDetails(userId: string) {
  const [p, r] = await Promise.all([
    supabase.from("profiles").select("name, phone, university_id").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ]);
  const roles = mapRoles(r.data);
  const profile: AuthProfile | null = p.data
    ? { name: p.data.name, phone: p.data.phone, universityId: p.data.university_id }
    : null;
  return { profile, roles };
}

let seq = 0;
async function applySession(session: Session | null) {
  const mine = ++seq;
  if (!session) {
    set(SIGNED_OUT);
    return;
  }
  const user: AuthUser = { id: session.user.id, email: session.user.email ?? null };
  // Stay "loading" until profile and roles are loaded under RLS, so guards never see a
  // signed-in user with empty roles. (A later refresh for the same user keeps the old state.)
  const details = await loadDetails(user.id);
  if (mine !== seq) return;
  set({
    status: "signedIn",
    user,
    profile: details.profile,
    roles: details.roles,
    isAdmin: details.roles.includes("admin"),
  });
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  if (!dbConfigured) {
    set(SIGNED_OUT);
    return;
  }
  // Never await Supabase calls inside this callback (deadlock risk): defer them.
  supabase.auth.onAuthStateChange((_event, session) => {
    setTimeout(() => void applySession(session), 0);
  });
  void supabase.auth.getSession().then(({ data }) => applySession(data.session));
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAuth(): AuthApi {
  return useSyncExternalStore(
    subscribe,
    () => api,
    () => serverApi,
  );
}
const serverApi: AuthApi = { ...LOADING, refreshProfile };

/** Current snapshot, for route guards. Starts the store in the browser. */
export function getAuthState(): AuthState {
  start();
  return state;
}

/** Resolves once the initial session check is done (immediately on the server: stays loading). */
export function whenAuthReady(): Promise<AuthState> {
  start();
  if (state.status !== "loading" || typeof window === "undefined") return Promise.resolve(state);
  return new Promise((resolve) => {
    const off = subscribe(() => {
      if (state.status !== "loading") {
        off();
        resolve(state);
      }
    });
  });
}

export async function refreshProfile(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  await applySession(data.session);
}

const fail = (e: unknown) => ({ error: e instanceof Error ? e.message : "Something went wrong." });

// Accounts use email + password. Supabase sends the confirmation OTP when a new account is created.
export async function signUp(
  name: string,
  email: string,
  password: string,
  /** WhatsApp number in E.164 ("+260971234567"); the profile trigger saves it to profiles.phone. */
  phone?: string,
): Promise<{ error: string | null; needsEmailVerification: boolean }> {
  try {
    // src: the tracking link this browser came through, if any; the profile trigger records it.
    const src = readArrival();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim(), ...(phone ? { phone } : {}), ...(src ? { src } : {}) },
      },
    });
    if (error) return { error: error.message, needsEmailVerification: false };
    if (!data.user) {
      return {
        error: "Could not create your account. Please try again.",
        needsEmailVerification: false,
      };
    }
    if (data.user.identities?.length === 0) {
      return { error: "Email already registered.", needsEmailVerification: false };
    }
    if (!data.session) return { error: null, needsEmailVerification: true };
    await refreshProfile();
    return { error: null, needsEmailVerification: false };
  } catch (e) {
    return { ...fail(e), needsEmailVerification: false };
  }
}

export async function verifySignupCode(
  email: string,
  token: string,
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: "signup",
    });
    if (error) return { error: error.message };
    await refreshProfile();
    return { error: null };
  } catch (e) {
    return fail(e);
  }
}

export async function resendSignupCode(email: string): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.resend({ type: "signup", email: email.trim() });
    return { error: error?.message ?? null };
  } catch (e) {
    return fail(e);
  }
}

export async function logIn(email: string, password: string): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { error: error.message };
    await refreshProfile();
    return { error: null };
  } catch (e) {
    return fail(e);
  }
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  set(SIGNED_OUT);
}

export async function updateProfile(input: {
  name?: string;
  phone?: string;
  universityId?: string | null;
}): Promise<{ error: string | null }> {
  const userId = state.user?.id;
  if (!userId) return { error: "You need to sign in first." };
  const patch: { name?: string; phone?: string; university_id?: string | null } = {};
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.phone !== undefined) patch.phone = input.phone.trim();
  if (input.universityId !== undefined) patch.university_id = input.universityId;
  try {
    const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
    if (error) return { error: error.message };
    await refreshProfile();
    return { error: null };
  } catch (e) {
    return fail(e);
  }
}

export async function getAccessToken(): Promise<string | null> {
  if (typeof window === "undefined" || !dbConfigured) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
