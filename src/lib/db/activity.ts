// Per-user activity writes: home reports, money-back claims, "notify me" requests.
// These tables have no client write policy, so each write is a createServerFn handler that
// validates the input and inserts with the service-role client (service client is imported lazily
// so it never reaches the browser bundle). Expected failures come back as `{ ok: false, error }`
// (the error middleware in src/start.ts turns thrown non-HTTP errors into an HTML 500 page).
// Pure helpers are unit tested in src/test/db-activity.test.ts.
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Claim, ClaimStatus } from "@/lib/activity";
import type { Tables } from "@/lib/db/types";

export type ActionResult = { ok: true } | { ok: false; error: string };

/* ── Limits (match the table check constraints) ── */
export const REASON_MAX = 200;
export const REPORT_DETAILS_MAX = 2000;
export const CLAIM_DETAILS_MAX = 4000;
export const CLAIM_HOME_NAME_MAX = 200;
export const CLAIM_PHONE_MAX = 40;
export const CONTACT_MIN = 3;
export const CONTACT_MAX = 200;
/**
 * Basic abuse guards, not real rate limiting (that needs IP/edge support and comes later):
 * one open report per (user, listing); guests are capped per listing per hour because we
 * cannot tell guests apart; signed-in users are capped per day; open claims are capped per user.
 */
export const GUEST_REPORTS_PER_LISTING_PER_HOUR = 5;
/**
 * Global caps per rolling hour (all callers together) so one script cannot flood the tables from
 * many listings or universities. Still not real rate limiting: that needs IP/CAPTCHA at the edge.
 */
export const REPORTS_PER_HOUR_GLOBAL = 300;
export const NOTIFY_PER_HOUR_GLOBAL = 200;
export const NOTIFY_PER_UNIVERSITY_PER_HOUR = 50;
const hourAgo = () => new Date(Date.now() - 3_600_000).toISOString();
export const USER_REPORTS_PER_DAY = 20;
export const OPEN_CLAIMS_PER_USER = 5;

export const CLAIM_PROBLEMS = ["fake", "taken", "not-as-advertised"] as const;
export const CLAIM_OUTCOMES = ["refund", "credit"] as const;
export const CLAIM_STATUSES = [
  "received",
  "reviewing",
  "refunded",
  "credited",
  "declined",
] as const;

/* ── Reports ── */
export const reportSchema = z.object({
  listingId: z.string().trim().min(1).max(100),
  reason: z.string().trim().min(1).max(REASON_MAX),
  details: z.string().trim().max(REPORT_DETAILS_MAX).default(""),
});

/* ── Claims ── */
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 chars: no I, O, 0, 1
export const CLAIM_REF_RE = /^TP-[A-Z0-9]{5}$/;

/** "TP-XXXXX" from 5 random bytes (32 symbols, so no modulo bias). */
export function makeClaimReference(bytes: ArrayLike<number>): string {
  let out = "TP-";
  for (let i = 0; i < 5; i++) out += REF_ALPHABET[(bytes[i] ?? 0) % REF_ALPHABET.length];
  return out;
}
const randomClaimReference = () => makeClaimReference(crypto.getRandomValues(new Uint8Array(5)));

export const claimSchema = z
  .object({
    listingId: z.string().trim().max(100).nullish(),
    homeName: z.string().trim().max(CLAIM_HOME_NAME_MAX).default(""),
    problem: z.enum(CLAIM_PROBLEMS),
    outcome: z.enum(CLAIM_OUTCOMES),
    details: z.string().trim().min(1).max(CLAIM_DETAILS_MAX),
    phone: z.string().trim().max(CLAIM_PHONE_MAX).default(""),
  })
  .superRefine((v, ctx) => {
    if (!v.listingId && !v.homeName)
      ctx.addIssue({ code: "custom", path: ["homeName"], message: "Name the home." });
    if (v.outcome === "refund" && !v.phone)
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Add the number for the refund." });
  });

export const claimStatusSchema = z.object({
  reference: z.string().regex(CLAIM_REF_RE),
  status: z.enum(CLAIM_STATUSES),
});

export const toClaim = (r: Tables<"claims">): Claim => ({
  reference: r.reference,
  homeId: r.listing_id,
  homeName: r.home_name,
  problem: r.problem as Claim["problem"],
  outcome: r.outcome as Claim["outcome"],
  details: r.details,
  phone: r.phone,
  createdAt: Date.parse(r.created_at) || 0,
  status: r.status as ClaimStatus,
});

/* ── Notify requests ── */
/** Lower-cases emails and strips spaces/dashes/brackets from phone numbers; null if neither. */
export function normalizeContact(raw: string): string | null {
  const v = raw.trim();
  if (v.length < CONTACT_MIN || v.length > CONTACT_MAX) return null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return v.toLowerCase();
  const phone = v.replace(/[\s\-().]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? phone : null;
}

export const notifySchema = z.object({
  universityId: z.string().trim().min(1).max(100),
  contact: z.string().max(CONTACT_MAX),
});

const fail = (error: string): ActionResult => ({ ok: false, error });

const context = createServerOnlyFn(async () => {
  const { getRequest } = await import("@tanstack/react-start/server");
  const { getOptionalUser, requireUser } = await import("@/lib/db/auth.server");
  const { serviceClient } = await import("@/lib/db/service.server");
  return { request: getRequest(), getOptionalUser, requireUser, sb: serviceClient() };
});

/* ── Server: create a home report (guests allowed) ── */
export const createReportFn = createServerFn({ method: "POST" })
  .inputValidator(reportSchema)
  .handler(async ({ data }): Promise<ActionResult> => {
    const { request, getOptionalUser, sb } = await context();
    const user = await getOptionalUser(request);

    const listing = await sb.from("listings").select("id").eq("id", data.listingId).maybeSingle();
    if (listing.error) throw new Error(listing.error.message);
    if (!listing.data) return fail("We couldn't find that home.");

    const recent = await sb
      .from("home_reports")
      .select("id", { count: "exact", head: true })
      .gte("created_at", hourAgo());
    if (recent.error) throw new Error(recent.error.message);
    if ((recent.count ?? 0) >= REPORTS_PER_HOUR_GLOBAL)
      return fail("We're getting a lot of reports right now. Please try again in a little while.");

    if (user) {
      const open = await sb
        .from("home_reports")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("listing_id", data.listingId)
        .in("status", ["open", "reviewing"]);
      if (open.error) throw new Error(open.error.message);
      if ((open.count ?? 0) > 0) return { ok: true }; // already reported and being looked at
      const day = await sb
        .from("home_reports")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
      if (day.error) throw new Error(day.error.message);
      if ((day.count ?? 0) >= USER_REPORTS_PER_DAY)
        return fail("You've sent a lot of reports today. Please try again tomorrow.");
    } else {
      const hour = await sb
        .from("home_reports")
        .select("id", { count: "exact", head: true })
        .eq("listing_id", data.listingId)
        .is("user_id", null)
        .gte("created_at", new Date(Date.now() - 3_600_000).toISOString());
      if (hour.error) throw new Error(hour.error.message);
      if ((hour.count ?? 0) >= GUEST_REPORTS_PER_LISTING_PER_HOUR)
        return fail("We've had several reports for this home already. Please try again later.");
    }

    const { error } = await sb.from("home_reports").insert({
      listing_id: data.listingId,
      user_id: user?.id ?? null,
      reason: data.reason,
      details: data.details,
    });
    if (error) throw new Error(error.message);
    const { serverLog } = await import("@/lib/posthog-logs.server");
    await serverLog("info", "home report created", {
      reason: data.reason,
      signed_in: Boolean(user),
    });
    return { ok: true };
  });

/* ── Server: create a money-back claim (signed in) ── */
export type CreateClaimResult = { ok: true; claim: Claim } | { ok: false; error: string };

export const createClaimFn = createServerFn({ method: "POST" })
  .inputValidator(claimSchema)
  .handler(async ({ data }): Promise<CreateClaimResult> => {
    const { request, requireUser, sb } = await context();
    const user = await requireUser(request);

    const open = await sb
      .from("claims")
      .select("reference", { count: "exact", head: true })
      .eq("user_id", user.id)
      .in("status", ["received", "reviewing"]);
    if (open.error) throw new Error(open.error.message);
    if ((open.count ?? 0) >= OPEN_CLAIMS_PER_USER)
      return { ok: false, error: "You already have several open requests. We'll be in touch." };

    let listingId: string | null = null;
    if (data.listingId) {
      const l = await sb.from("listings").select("id").eq("id", data.listingId).maybeSingle();
      if (l.error) throw new Error(l.error.message);
      listingId = l.data?.id ?? null;
    }
    const homeName = data.homeName || (listingId ?? "");

    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: row, error } = await sb
        .from("claims")
        .insert({
          reference: randomClaimReference(),
          user_id: user.id,
          listing_id: listingId,
          home_name: homeName,
          problem: data.problem,
          outcome: data.outcome,
          details: data.details,
          phone: data.phone,
        })
        .select("*")
        .single();
      if (!error && row) {
        const { serverLog } = await import("@/lib/posthog-logs.server");
        await serverLog("info", "money-back claim created", {
          problem: data.problem,
          outcome: data.outcome,
        });
        return { ok: true, claim: toClaim(row) };
      }
      if (error?.code !== "23505") throw new Error(error?.message ?? "Could not save the request.");
      // 23505: that reference is taken; try another.
    }
    throw new Error("Could not create a unique reference.");
  });

/* ── Server: move a claim along (admin only; stands in for the admin screen) ── */
export const setClaimStatusFn = createServerFn({ method: "POST" })
  .inputValidator(claimStatusSchema)
  .handler(async ({ data }): Promise<ActionResult> => {
    const { adminClient } = await import("@/lib/db/service.server");
    const sb = await adminClient("reports");
    const { data: row, error } = await sb
      .from("claims")
      .update({ status: data.status })
      .eq("reference", data.reference)
      .select("reference")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return row ? { ok: true } : fail("Request not found.");
  });

/* ── Server: "tell me when there are homes near…" (guests allowed) ── */
export const createNotifyRequestFn = createServerFn({ method: "POST" })
  .inputValidator(notifySchema)
  .handler(async ({ data }): Promise<ActionResult> => {
    const contact = normalizeContact(data.contact);
    if (!contact) return fail("Enter a WhatsApp number or an email address.");
    const { request, getOptionalUser, sb } = await context();
    const user = await getOptionalUser(request);

    const uni = await sb
      .from("universities")
      .select("id")
      .eq("id", data.universityId)
      .maybeSingle();
    if (uni.error) throw new Error(uni.error.message);
    if (!uni.data) return fail("We couldn't find that university.");

    const since = hourAgo();
    const all = await sb
      .from("notify_requests")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since);
    if (all.error) throw new Error(all.error.message);
    if ((all.count ?? 0) >= NOTIFY_PER_HOUR_GLOBAL)
      return fail("We're getting a lot of requests right now. Please try again in a little while.");
    const perUni = await sb
      .from("notify_requests")
      .select("id", { count: "exact", head: true })
      .eq("university_id", data.universityId)
      .gte("created_at", since);
    if (perUni.error) throw new Error(perUni.error.message);
    if ((perUni.count ?? 0) >= NOTIFY_PER_UNIVERSITY_PER_HOUR)
      return fail("We've had a lot of requests for this university. Please try again later.");

    const { error } = await sb
      .from("notify_requests")
      .insert({ university_id: data.universityId, contact, user_id: user?.id ?? null });
    if (error && error.code !== "23505") throw new Error(error.message); // 23505: already asked
    return { ok: true };
  });
