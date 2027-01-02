// Real money-in for the admin Finance and Users pages: payments and subscriptions written by the
// payments edge function (after Lenco confirms), read here with the admin's finance permission.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type {
  AdminUser,
  Payment,
  PaymentMethod,
  Source,
  Subscription,
  UserActivity,
} from "@/lib/admin-users";
import { planById, type PlanId } from "@/lib/plus";

export type RealPayments = {
  users: AdminUser[];
  payments: Payment[];
  subscriptions: Subscription[];
  /** Landlord chats students opened from the site, newest first. */
  activity: UserActivity[];
};

export type ContactRow = { user_id: string; listing_id: string; created_at: string };
/** contact_events rows -> what the admin shows. Team members' own test chats are left out. */
export function contactsToActivity(
  rows: readonly ContactRow[],
  titles: ReadonlyMap<string, string>,
  isStaff: (userId: string) => boolean,
): UserActivity[] {
  return rows
    .filter((c) => !isStaff(c.user_id))
    .map((c) => ({
      // One row per student and home in the database, so this pair is the id.
      id: `contact-${c.user_id}-${c.listing_id}`,
      userId: c.user_id,
      kind: "contact" as const,
      homeId: c.listing_id,
      homeName: titles.get(c.listing_id) ?? "a home that was removed",
      detail: null,
      at: c.created_at,
    }));
}

const METHOD: Record<string, PaymentMethod> = {
  mtn: "mtn-momo",
  airtel: "airtel-money",
  zamtel: "zamtel-kwacha",
};
const FIFTEEN_MIN = 15 * 60_000;
const SOURCES: readonly Source[] = [
  "instagram",
  "tiktok",
  "facebook",
  "whatsapp",
  "sms",
  "google",
  "friend",
  "promo",
  "other",
];
const isSource = (s: string): s is Source => (SOURCES as readonly string[]).includes(s);

/** Payments the team records by hand are saved with method "manual-<how they paid>". */
const MANUAL = "manual";
const PAID_BY: readonly PaymentMethod[] = [
  "mtn-momo",
  "airtel-money",
  "zamtel-kwacha",
  "card",
  "cash",
  "bank-transfer",
];
const isPaidBy = (s: string): s is PaymentMethod => (PAID_BY as readonly string[]).includes(s);
const OPERATOR: Partial<Record<PaymentMethod, "mtn" | "airtel" | "zamtel">> = {
  "mtn-momo": "mtn",
  "airtel-money": "airtel",
  "zamtel-kwacha": "zamtel",
};
const DAY = 24 * 60 * 60_000;

/** Guesses the wallet from a typed number, with the same rules as the payment function. */
function walletOf(typed: string | null): PaymentMethod | null {
  const d = (typed ?? "").replace(/\D/g, "").replace(/^260/, "").replace(/^0/, "");
  if (!/^[579]\d{8}$/.test(d)) return null;
  // 09x and 07x are the older ranges, 05x the newer ones: the second digit names the network.
  const wallet: Record<string, PaymentMethod> = {
    "5": "zamtel-kwacha",
    "6": "mtn-momo",
    "7": "airtel-money",
  };
  return wallet[d[1] ?? ""] ?? null;
}

type FailureRow = {
  id: string;
  created_at: string;
  user_id: string | null;
  claimed_user_id: string | null;
  plan: string | null;
  method: string | null;
  phone_entered: string | null;
  amount: number | null;
  promo_code: string | null;
  reference: string | null;
  reason: string;
};

/** The reason the team reads, with the number the student typed when it matters. */
const failureText = (f: FailureRow) =>
  f.phone_entered && f.method !== "card" && !walletOf(f.phone_entered)
    ? `${f.reason} Number entered: ${f.phone_entered}.`
    : f.reason;

/**
 * Attempts saved in payment_failures, as the admin sees them. An attempt that already has a
 * payments row only fills in that payment's missing reason. The rest show as failed online
 * payments, so a student whose try never reached the provider still shows up.
 */
export function mergeFailures(
  payments: Payment[],
  failures: FailureRow[],
  knownUser: (id: string) => boolean,
  /** Our own reference (LP-...) of every payments row -> that row's id. */
  paymentIdOf: Map<string, string>,
): Payment[] {
  const byId = new Map(payments.map((p) => [p.id, p]));
  const extra: Payment[] = [];
  for (const f of failures) {
    const paymentId = f.reference ? paymentIdOf.get(f.reference) : undefined;
    if (paymentId) {
      // The attempt has its own payments row (shown, or still waiting): add the reason there.
      const existing = byId.get(paymentId);
      if (existing) existing.failureReason ??= failureText(f);
      continue;
    }
    const userId =
      f.user_id ?? (f.claimed_user_id && knownUser(f.claimed_user_id) ? f.claimed_user_id : null);
    if (!userId) continue;
    const plan = planById(f.plan)?.id ?? "self-service";
    extra.push({
      id: `failure-${f.id}`,
      userId,
      plan,
      amount: Number(f.amount ?? planById(plan)?.amount ?? 0),
      currency: "ZMW",
      method: f.method === "card" ? "card" : (walletOf(f.phone_entered) ?? "mtn-momo"),
      channel: "online",
      status: "failed",
      failureReason: failureText(f),
      reference: null,
      promoCode: f.promo_code,
      createdAt: f.created_at,
      recordedBy: null,
      refundedAt: null,
      refundReason: null,
      refundedBy: null,
    });
  }
  return [...payments, ...extra].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export const fetchRealPaymentsFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<RealPayments> => {
    const { adminClient } = await import("@/lib/db/service.server");
    const sb = await adminClient(["finance.revenue", "users.view"]);
    const [pays, subs, contacts, homes, fails] = await Promise.all([
      sb.from("payments").select("*").order("created_at", { ascending: false }).limit(2000),
      sb.from("subscriptions").select("*").order("starts_at", { ascending: false }).limit(2000),
      sb
        .from("contact_events")
        .select("user_id, listing_id, created_at")
        .order("created_at", { ascending: false })
        .limit(5000),
      sb.from("listings").select("id, title"),
      sb
        .from("payment_failures")
        .select(
          "id, created_at, user_id, claimed_user_id, plan, method, phone_entered, amount, promo_code, reference, reason",
        )
        .order("created_at", { ascending: false })
        .limit(2000),
    ]);
    if (pays.error) throw pays.error;
    if (subs.error) throw subs.error;
    if (contacts.error) throw contacts.error;
    if (homes.error) throw homes.error;
    // Saved failure reasons are extra detail: the page still loads if they can't be read.
    if (fails.error) console.error("payment_failures could not be read", fails.error.message);
    // Everyone who has an account: their profile, plus the email from the sign-in record.
    const profiles = await sb
      .from("profiles")
      .select("id, name, phone, university_id, created_at, source, source_detail")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (profiles.error) throw profiles.error;
    // Team members are staff, not customers: keep them off the list. Every new account gets the
    // 'student' role at sign-up (handle_new_user), so only the other roles mark someone as staff.
    const roles = await sb.from("user_roles").select("user_id").neq("role", "student");
    if (roles.error) throw roles.error;
    const staff = new Set(roles.data.map((r) => r.user_id));
    const team = await sb.from("team_members").select("user_id, email");
    if (team.error) throw team.error;
    const staffEmail = new Set(team.data.map((t) => t.email.toLowerCase()));
    for (const t of team.data) if (t.user_id) staff.add(t.user_id);
    const emailOf = new Map<string, string>();
    for (let page = 1; page <= 20; page++) {
      const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      for (const u of data.users) if (u.email) emailOf.set(u.id, u.email);
      if (data.users.length < 1000) break;
    }
    for (const p of pays.data) if (!emailOf.has(p.user_id)) emailOf.set(p.user_id, p.email);

    const payments: Payment[] = [];
    for (const p of pays.data) {
      const stale = Date.now() - Date.parse(p.created_at) > FIFTEEN_MIN;
      if (p.status === "pending" && !stale) continue; // still waiting on the phone
      const manual = p.method.startsWith(MANUAL);
      const paidBy = p.method.slice(MANUAL.length + 1);
      payments.push({
        id: p.id,
        userId: p.user_id,
        plan: p.plan as PlanId,
        amount: Number(p.amount),
        currency: p.currency === "USD" ? "USD" : "ZMW",
        method: manual
          ? isPaidBy(paidBy)
            ? paidBy
            : (METHOD[p.operator ?? ""] ?? "cash")
          : (METHOD[p.operator ?? ""] ?? "mtn-momo"),
        channel: manual ? "manual" : "online",
        status:
          p.status === "succeeded" ? "succeeded" : p.status === "failed" ? "failed" : "abandoned",
        failureReason: p.failure_reason,
        // A manual payment's own reference is internal; show the one the team typed in, if any.
        reference: manual ? p.provider_reference : (p.provider_reference ?? p.reference),
        promoCode: p.promo_code,
        createdAt: p.created_at,
        recordedBy: null,
        refundedAt: null,
        refundReason: null,
        refundedBy: null,
      });
    }
    const subscriptions: Subscription[] = subs.data.map((s) => ({
      id: s.id,
      userId: s.user_id,
      paymentId: s.payment_id,
      plan: s.plan as PlanId,
      startsAt: s.starts_at.slice(0, 10),
      endsAt: s.ends_at.slice(0, 10),
      endedAt: s.ended_at,
    }));
    const users: AdminUser[] = profiles.data
      .filter((u) => !staff.has(u.id) && !staffEmail.has((emailOf.get(u.id) ?? "").toLowerCase()))
      .map((u) => ({
        id: u.id,
        name: u.name || "Student",
        email: emailOf.get(u.id) ?? "",
        phone: u.phone,
        universityId: u.university_id,
        signedUpAt: u.created_at,
        // Set at sign-up when the person came through a tracking link from the Traffic page.
        source: isSource(u.source ?? "") ? (u.source as Source) : "other",
        sourceDetail: u.source_detail ?? null,
        promoCode: null,
      }));
    const activity = contactsToActivity(
      contacts.data,
      new Map(homes.data.map((h) => [h.id, h.title])),
      (id) => staff.has(id) || staffEmail.has((emailOf.get(id) ?? "").toLowerCase()),
    );
    const paymentIdOf = new Map(pays.data.map((p) => [p.reference, p.id]));
    const known = new Set(profiles.data.map((u) => u.id));
    const withFailures = mergeFailures(
      payments,
      fails.data ?? [],
      (id) => known.has(id),
      paymentIdOf,
    );
    return { users, payments: withFailures, subscriptions, activity };
  },
);

export const revokePaidAccessFn = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      userId: z.string().uuid(),
      reason: z.string().trim().min(1).max(1000),
    }),
  )
  .handler(async ({ data }) => {
    const { adminClient } = await import("@/lib/db/service.server");
    const { insertAudit } = await import("@/lib/db/audit");
    const sb = await adminClient("users.manage");
    const now = new Date().toISOString();
    const { data: profile, error: profileError } = await sb
      .from("profiles")
      .select("name")
      .eq("id", data.userId)
      .maybeSingle();
    if (profileError) throw new Error(profileError.message);
    if (!profile) return { ok: false as const, error: "We couldn't find this person." };

    const { data: ended, error } = await sb
      .from("subscriptions")
      .update({ ended_at: now })
      .eq("user_id", data.userId)
      .is("ended_at", null)
      .gt("ends_at", now)
      .select("id");
    if (error) throw new Error(error.message);
    if (!ended?.length)
      return { ok: false as const, error: "This person has no active access to revoke." };

    try {
      await insertAudit(sb, {
        area: "users",
        entityId: data.userId,
        entityLabel: profile.name.trim() || data.userId,
        action: "end-access",
        summary: "Revoked access",
        reason: data.reason,
      });
    } catch (e) {
      console.error("audit_log insert failed", e instanceof Error ? e.message : e);
    }

    return {
      ok: true as const,
      endedAt: now,
      subscriptionIds: ended.map((subscription) => subscription.id),
    };
  });

/* ── Give access manually (someone who paid outside the site) ── */

export const grantManualAccessSchema = z.object({
  userId: z.string().uuid(),
  plan: z.enum(["self-service", "assisted"]),
  amount: z.number().positive().max(1_000_000),
  currency: z.enum(["ZMW", "USD"]),
  method: z.enum(PAID_BY as [PaymentMethod, ...PaymentMethod[]]),
  reference: z.string().trim().max(200),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().trim().max(1000),
  summary: z.string().trim().min(1).max(500),
});
export type GrantManualAccessInput = z.infer<typeof grantManualAccessSchema>;
export type GrantManualAccessResult =
  | { ok: true; paymentId: string; startsAt: string; endsAt: string; warning: string | null }
  | { ok: false; error: string };

/** Lusaka (UTC+2, no daylight saving) midnight of a YYYY-MM-DD day, as a timestamp. */
const lusakaMidnight = (day: string) => Date.parse(`${day}T00:00:00+02:00`);

/**
 * Saves a manual payment and its 30 days of access in the database, the same way a confirmed
 * online payment does: the payment row goes in as pending, then public.confirm_payment marks it
 * succeeded and creates the subscription (stacked after any access they still have). If the
 * team picked a later start day, the new access is moved to start then. The activity log entry is
 * written only after the payment and access are saved. Exported for tests; the app calls
 * grantManualAccessFn.
 */
export async function grantManualAccess(
  // Loosely typed so tests can pass a small fake; at runtime this is a verified admin client.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sb: any,
  data: GrantManualAccessInput,
  audit: (entry: {
    area: "users";
    entityId: string;
    entityLabel: string;
    action: string;
    summary: string;
    reason: string | null;
  }) => Promise<void>,
): Promise<GrantManualAccessResult> {
  const { data: profile, error: profileError } = await sb
    .from("profiles")
    .select("name")
    .eq("id", data.userId)
    .maybeSingle();
  if (profileError) return { ok: false, error: profileError.message };
  if (!profile) return { ok: false, error: "We couldn't find this person." };

  const { data: account, error: accountError } = await sb.auth.admin.getUserById(data.userId);
  const email: string | undefined = account?.user?.email ?? undefined;
  if (accountError || !email)
    return { ok: false, error: "We couldn't find this person's email, so no access was given." };

  const typedRef = data.reference.trim() || null;
  const reference = `MANUAL-${crypto.randomUUID()}`;
  const { data: payment, error: insertError } = await sb
    .from("payments")
    .insert({
      user_id: data.userId,
      plan: data.plan,
      amount: data.amount,
      currency: data.currency,
      method: `${MANUAL}-${data.method}`,
      operator: OPERATOR[data.method] ?? null,
      email,
      reference,
      provider_reference: typedRef,
      status: "pending",
    })
    .select("id")
    .single();
  if (insertError || !payment)
    return {
      ok: false,
      error:
        `The payment couldn't be saved, so no access was given. ${insertError?.message ?? ""}`.trim(),
    };

  const { data: granted, error: confirmError } = await sb.rpc("confirm_payment", {
    p_reference: reference,
    p_provider_reference: typedRef,
  });
  if (confirmError || granted !== true) {
    // Don't leave a half-made payment behind as pending.
    await sb.rpc("fail_payment", {
      p_reference: reference,
      p_reason: "Manual access could not be saved",
    });
    return {
      ok: false,
      error:
        `The access couldn't be saved, so no access was given. ${confirmError?.message ?? ""}`.trim(),
    };
  }

  const { data: sub, error: subError } = await sb
    .from("subscriptions")
    .select("id, starts_at, ends_at")
    .eq("payment_id", payment.id)
    .single();
  if (subError || !sub)
    return {
      ok: false,
      error: "The payment was saved, but its access couldn't be found. Check this person's access.",
    };

  let startsAt: string = sub.starts_at;
  let endsAt: string = sub.ends_at;
  let warning: string | null = null;
  const picked = lusakaMidnight(data.startsAt);
  if (picked > Date.parse(sub.starts_at)) {
    const later = {
      starts_at: new Date(picked).toISOString(),
      ends_at: new Date(picked + 30 * DAY).toISOString(),
    };
    const { error: moveError } = await sb.from("subscriptions").update(later).eq("id", sub.id);
    if (moveError) warning = "Access was given, but from today rather than the day you picked.";
    else ({ starts_at: startsAt, ends_at: endsAt } = later);
  }

  try {
    await audit({
      area: "users",
      entityId: data.userId,
      entityLabel: String(profile.name ?? "").trim() || data.userId,
      action: "give-access",
      summary: data.summary,
      reason: data.note.trim() || null,
    });
  } catch (e) {
    console.error("audit_log insert failed", e instanceof Error ? e.message : e);
  }

  return { ok: true, paymentId: payment.id, startsAt, endsAt, warning };
}

export const grantManualAccessFn = createServerFn({ method: "POST" })
  .inputValidator(grantManualAccessSchema)
  .handler(async ({ data }): Promise<GrantManualAccessResult> => {
    const { adminClient } = await import("@/lib/db/service.server");
    const { insertAudit } = await import("@/lib/db/audit");
    const sb = await adminClient(["users.grant", "users.manage"]);
    return grantManualAccess(sb, data, (entry) => insertAudit(sb, entry));
  });
