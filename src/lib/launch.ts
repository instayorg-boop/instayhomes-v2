// Opening day, 11 December 2026 (Lusaka time, UTC+2).
// Browsing opened early that morning. Paying for access was planned for 17:00 but opened early,
// at 11:45, at the owner's request; the database lock that held payments back until then was
// removed (supabase/migrations/20261211114500_unlock_payments_now.sql).

/** When students can browse listings, search and university pages. */
export const BROWSING_OPEN_AT = Date.parse("2026-12-11T00:00:00+02:00");

/** When students can pay for access. */
export const PAYMENTS_OPEN_AT = Date.parse("2026-12-11T11:45:00+02:00");

/** The opening time the countdown counts down to: paying for access. */
export const LAUNCH_AT = PAYMENTS_OPEN_AT;

export const isBrowsingOpen = (now = Date.now()) => now >= BROWSING_OPEN_AT;

export const isPaymentsOpen = (now = Date.now()) => now >= PAYMENTS_OPEN_AT;

/** Kept for older callers: true once payments are open. */
export const isLaunchOpen = isPaymentsOpen;

/** True while every student page should send people to the opening-soon page. */
export const isLaunchGateActive = (
  isDevelopment: boolean,
  hostname: string | null,
  now = Date.now(),
) => {
  const isLocalHost = hostname
    ? ["localhost", "127.0.0.1", "::1"].includes(hostname.toLowerCase())
    : false;
  return !isDevelopment && !isLocalHost && !isBrowsingOpen(now);
};

export function countdownToLaunch(now = Date.now()) {
  const totalSeconds = Math.max(0, Math.floor((LAUNCH_AT - now) / 1000));
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}

/** "06:12:45" until payments open (hours run past 24 if it's more than a day away). */
export function paymentsCountdownLabel(now = Date.now()) {
  const { days, hours, minutes, seconds } = countdownToLaunch(now);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(days * 24 + hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function normalizeLaunchPhone(raw: string): string | null {
  const phone = raw.trim().replace(/[\s\-().]/g, "");
  return /^\+[1-9]\d{6,14}$/.test(phone) ? phone : null;
}
