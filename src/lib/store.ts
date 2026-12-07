// A tiny JSON value kept in this browser's localStorage, shared by every component that reads it.
// DEMO storage for saved homes, contacts, claims and the like: swap for the database later.
import { useMemo, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeRaw(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode): the change lasts for this page view only.
  }
  listeners.forEach((listener) => listener());
}

export function readJson<T>(key: string, fallback: T): T {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const writeJson = (key: string, value: unknown) =>
  writeRaw(key, value === null ? null : JSON.stringify(value));

/** Re-renders when the stored value changes, in this tab or another. Null on the server. */
export function useRaw(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  );
}

export function useJson<T>(key: string, fallback: T): T {
  const raw = useRaw(key);
  return useMemo(() => {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
    // The fallback is a constant at every call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);
}

/** Lets other stores (e.g. plus.ts) notify the same listeners. */
export const notifyStores = () => listeners.forEach((listener) => listener());
export const subscribeStores = subscribe;
