export const LAUNCH_AT = Date.parse("2026-12-11T17:00:00+02:00");

export const isLaunchOpen = (now = Date.now()) => now >= LAUNCH_AT;

export const isLaunchGateActive = (
  isDevelopment: boolean,
  hostname: string | null,
  now = Date.now(),
) => {
  const isLocalHost = hostname
    ? ["localhost", "127.0.0.1", "::1"].includes(hostname.toLowerCase())
    : false;
  return !isDevelopment && !isLocalHost && !isLaunchOpen(now);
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

export function normalizeLaunchPhone(raw: string): string | null {
  const phone = raw.trim().replace(/[\s\-().]/g, "");
  return /^\+[1-9]\d{6,14}$/.test(phone) ? phone : null;
}
