// Real money-in for the admin Finance and Users pages: payments and subscriptions written by the
// payments edge function (after Lenco confirms), read here with the admin's finance permission.
import { createServerFn } from "@tanstack/react-start";
import type { AdminUser, Payment, PaymentMethod, Subscription } from "@/lib/admin-users";
import type { PlanId } from "@/lib/plus";

export type RealPayments = {
  users: AdminUser[];
  payments: Payment[];
  subscriptions: Subscription[];
};

const METHOD: Record<string, PaymentMethod> = {
  mtn: "mtn-momo",
  airtel: "airtel-money",
  zamtel: "zamtel-kwacha",
};
const FIFTEEN_MIN = 15 * 60_000;

export const fetchRealPaymentsFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<RealPayments> => {
    const { adminClient } = await import("@/lib/db/service.server");
    const sb = await adminClient(["finance.revenue", "users.view"]);
    const [pays, subs] = await Promise.all([
      sb.from("payments").select("*").order("created_at", { ascending: false }).limit(2000),
      sb.from("subscriptions").select("*").order("starts_at", { ascending: false }).limit(2000),
    ]);
    if (pays.error) throw pays.error;
    if (subs.error) throw subs.error;
    // Everyone who has an account: their profile, plus the email from the sign-in record.
    const profiles = await sb
      .from("profiles")
      .select("id, name, phone, university_id, created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (profiles.error) throw profiles.error;
    // Team members (anyone holding a role) are staff, not customers: keep them off the list.
    const roles = await sb.from("user_roles").select("user_id");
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
      payments.push({
        id: p.id,
        userId: p.user_id,
        plan: p.plan as PlanId,
        amount: Number(p.amount),
        currency: p.currency === "USD" ? "USD" : "ZMW",
        method: METHOD[p.operator ?? ""] ?? "mtn-momo",
        channel: "online",
        status:
          p.status === "succeeded" ? "succeeded" : p.status === "failed" ? "failed" : "abandoned",
        failureReason: p.failure_reason,
        reference: p.provider_reference ?? p.reference,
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
      endedAt: null,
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
        source: "other",
        sourceDetail: null,
        promoCode: null,
      }));
    return { users, payments, subscriptions };
  },
);
