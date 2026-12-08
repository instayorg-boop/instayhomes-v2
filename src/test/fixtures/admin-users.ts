// Test-only fixture: a small made-up Users database (people, payments, subscriptions, notes).
// The app ships with none of this; tests load it with setAdminDbForTests or pass it to the helpers.
import { plans, PLUS_DAYS, type PlanId } from "@/lib/plus";
import {
  addDays,
  type AdminDb,
  type AdminUser,
  type Payment,
  type UserActivity,
} from "@/lib/admin-users";

const planOf = (id: PlanId) => plans.find((p) => p.id === id)!;
const counters: Record<string, number> = {};
let n = 0; // also makes sample references unique
const nextId = (prefix: string) => {
  n++;
  return `${prefix}-${(counters[prefix] = (counters[prefix] ?? 0) + 1)}`;
};

export function sampleAdminDb(): AdminDb {
  for (const k of Object.keys(counters)) delete counters[k];
  n = 0;
  const db: AdminDb = { users: [], payments: [], subscriptions: [], notes: [], activity: [] };
  const user = (u: Omit<AdminUser, "id" | "email"> & { email?: string }) => {
    const id = nextId("u");
    db.users.push({
      ...u,
      id,
      email: u.email ?? `${u.name.split(" ")[0]!.toLowerCase()}@mail.com`,
    });
    return id;
  };
  const pay = (
    userId: string,
    plan: PlanId,
    at: string,
    p: Partial<Payment> & { discount?: number } = {},
  ) => {
    const { discount = 0, ...rest } = p;
    const pl = planOf(plan);
    const payment: Payment = {
      id: nextId("pay"),
      userId,
      plan,
      amount: Math.round(pl.amount * (1 - discount)),
      currency: pl.currency,
      method: "mtn-momo",
      channel: "online",
      status: "succeeded",
      failureReason: null,
      reference: `MP${at.replace(/\D/g, "").slice(2, 10)}${n}`,
      promoCode: null,
      createdAt: at,
      recordedBy: null,
      refundedAt: null,
      refundReason: null,
      refundedBy: null,
      ...rest,
    };
    db.payments.push(payment);
    if (payment.status === "succeeded") {
      const start = at.slice(0, 10);
      db.subscriptions.push({
        id: nextId("sub"),
        userId,
        paymentId: payment.id,
        plan,
        startsAt: start,
        endsAt: addDays(start, PLUS_DAYS),
        endedAt: null,
      });
    }
    return payment;
  };
  const did = (
    userId: string,
    kind: UserActivity["kind"],
    homeName: string,
    at: string,
    detail: string | null = null,
  ) => db.activity.push({ id: nextId("act"), userId, kind, homeName, detail, at });

  const chipo = user({
    name: "Chipo Mulenga",
    phone: "+260 971 234 501",
    universityId: "unza",
    signedUpAt: "2026-11-01T18:20:00Z",
    source: "promo",
    sourceDetail: "UNZA Students' Union poster",
    promoCode: "UNZA25",
  });
  pay(chipo, "self-service", "2026-11-02T09:14:00Z", { discount: 0.25, promoCode: "UNZA25" });
  did(chipo, "contact", "Kabulonga shared house", "2026-11-02T09:30:00Z");
  did(chipo, "contact", "Rhodes Park ladies' flat", "2026-11-03T14:05:00Z");
  did(chipo, "save", "Rhodes Park ladies' flat", "2026-11-03T14:01:00Z");

  const bwalya = user({
    name: "Bwalya Tembo",
    phone: "+260 966 410 222",
    universityId: "unza",
    signedUpAt: "2026-11-05T07:50:00Z",
    source: "promo",
    sourceDetail: null,
    promoCode: "UNZA25",
  });
  pay(bwalya, "assisted", "2026-11-05T08:02:00Z", {
    discount: 0.25,
    promoCode: "UNZA25",
    method: "airtel-money",
  });

  const mutale = user({
    name: "Mutale Zulu",
    phone: "+260 977 880 113",
    universityId: "unza",
    signedUpAt: "2026-11-08T20:11:00Z",
    source: "instagram",
    sourceDetail: "Story ad, November",
    promoCode: "UNZA25",
  });
  pay(mutale, "self-service", "2026-11-09T10:40:00Z", {
    discount: 0.25,
    promoCode: "UNZA25",
    status: "failed",
    failureReason: "Insufficient funds",
    reference: null,
  });
  pay(mutale, "self-service", "2026-11-09T16:02:00Z", { discount: 0.25, promoCode: "UNZA25" });
  did(mutale, "contact", "Kabulonga shared house", "2026-11-10T11:00:00Z");
  did(
    mutale,
    "report",
    "Kabulonga shared house",
    "2026-11-12T08:45:00Z",
    "Room in the photos was already taken",
  );

  const natasha = user({
    name: "Natasha Lungu",
    phone: "+260 955 102 774",
    universityId: "unilus",
    signedUpAt: "2026-11-16T12:00:00Z",
    source: "promo",
    sourceDetail: null,
    promoCode: "UNZA25",
  });
  pay(natasha, "self-service", "2026-11-16T12:09:00Z", { discount: 0.25, promoCode: "UNZA25" });
  did(natasha, "save", "Rhodes Park ladies' flat", "2026-11-17T19:20:00Z");

  const kondwani = user({
    name: "Kondwani Sakala",
    phone: "+260 978 551 900",
    universityId: "unza",
    signedUpAt: "2026-11-20T22:15:00Z",
    source: "promo",
    sourceDetail: null,
    promoCode: "UNZA25",
  });
  pay(kondwani, "assisted", "2026-11-21T08:30:00Z", { discount: 0.25, promoCode: "UNZA25" });

  const thandiwe = user({
    name: "Thandiwe Daka",
    phone: "+260 963 778 410",
    universityId: "cbu",
    signedUpAt: "2026-11-12T17:45:00Z",
    source: "tiktok",
    sourceDetail: "Mwila's video",
    promoCode: "MWILA10",
  });
  pay(thandiwe, "self-service", "2026-11-12T17:52:00Z", {
    discount: 0.1,
    promoCode: "MWILA10",
    method: "airtel-money",
  });
  did(thandiwe, "contact", "Riverside student rooms", "2026-11-13T10:10:00Z");

  const joseph = user({
    name: "Joseph Kapata",
    phone: "+260 974 330 128",
    universityId: "cbu",
    signedUpAt: "2026-11-18T13:00:00Z",
    source: "tiktok",
    sourceDetail: "Mwila's video",
    promoCode: "MWILA10",
  });
  pay(joseph, "self-service", "2026-11-18T13:04:00Z", { discount: 0.1, promoCode: "MWILA10" });

  const esther = user({
    name: "Esther Moyo",
    phone: "+260 969 115 662",
    universityId: "unza",
    signedUpAt: "2026-11-24T09:30:00Z",
    source: "tiktok",
    sourceDetail: "Mwila's video",
    promoCode: "MWILA10",
  });
  pay(esther, "self-service", "2026-11-24T09:41:00Z", { discount: 0.1, promoCode: "MWILA10" });

  const amara = user({
    name: "Amara Okafor",
    email: "amara.okafor@mail.com",
    phone: "+234 803 555 0192",
    universityId: "unza",
    signedUpAt: "2026-10-13T15:00:00Z",
    source: "google",
    sourceDetail: null,
    promoCode: "ABROAD15",
  });
  pay(amara, "international", "2026-10-14T11:20:00Z", {
    discount: 0.15,
    promoCode: "ABROAD15",
    method: "card",
    reference: "ch_3Pq81Kd2",
  });

  const lisa = user({
    name: "Lisa Mumba",
    phone: "+260 957 220 381",
    universityId: "cavendish",
    signedUpAt: "2026-08-02T10:00:00Z",
    source: "facebook",
    sourceDetail: null,
    promoCode: "WELCOME",
  });
  pay(lisa, "assisted", "2026-08-03T10:12:00Z", { discount: 50 / 399, promoCode: "WELCOME" });

  const mercy = user({
    name: "Mercy Njobvu",
    phone: "+260 976 004 551",
    universityId: "unza",
    signedUpAt: "2026-11-19T08:00:00Z",
    source: "instagram",
    sourceDetail: "Saw a post",
    promoCode: null,
  });
  pay(mercy, "self-service", "2026-11-19T08:10:00Z", {
    status: "failed",
    failureReason: "Mobile money timed out: no PIN entered",
    reference: null,
  });
  const mercyPay = pay(mercy, "self-service", "2026-11-20T09:00:00Z", {
    channel: "manual",
    reference: "MP241120.1543.C88213",
    recordedBy: "Bupe S.",
  });
  did(mercy, "contact", "Kabulonga shared house", "2026-11-20T12:30:00Z");

  const david = user({
    name: "David Simukonda",
    phone: "+260 968 909 230",
    universityId: "zcas",
    signedUpAt: "2026-11-11T19:00:00Z",
    source: "google",
    sourceDetail: null,
    promoCode: null,
  });
  pay(david, "assisted", "2026-11-11T19:06:00Z", { method: "airtel-money" });

  const priya = user({
    name: "Priya Shah",
    email: "priya.shah@mail.com",
    phone: "+91 98200 41177",
    universityId: "unilus",
    signedUpAt: "2026-11-02T06:40:00Z",
    source: "google",
    sourceDetail: null,
    promoCode: null,
  });
  pay(priya, "international", "2026-11-03T06:55:00Z", { method: "card", reference: "ch_3Qa02Lm9" });

  const peter = user({
    name: "Peter Kunda",
    phone: "+260 979 663 017",
    universityId: "unza",
    signedUpAt: "2026-11-06T13:00:00Z",
    source: "friend",
    sourceDetail: null,
    promoCode: null,
  });
  pay(peter, "self-service", "2026-11-06T13:05:00Z");
  const dup = pay(peter, "self-service", "2026-11-06T13:07:00Z");
  dup.refundedAt = "2026-11-07T08:20:00Z";
  dup.refundReason = "Paid twice by mistake";
  dup.refundedBy = "Mwansa K.";
  db.subscriptions.find((s) => s.paymentId === dup.id)!.endedAt = dup.refundedAt;

  const kelvin = user({
    name: "Kelvin Mwape",
    phone: "+260 977 450 819",
    universityId: "unza",
    signedUpAt: "2026-11-27T16:30:00Z",
    source: "instagram",
    sourceDetail: "Story ad, November",
    promoCode: null,
  });
  pay(kelvin, "self-service", "2026-11-27T16:34:00Z", {
    status: "failed",
    failureReason: "Insufficient funds",
    reference: null,
  });
  pay(kelvin, "self-service", "2026-11-27T16:41:00Z", {
    status: "abandoned",
    failureReason: "Closed the payment page before confirming",
    reference: null,
  });
  db.notes.push({
    id: nextId("note"),
    userId: kelvin,
    body: "Called him on 28 Nov. He'll top up on Friday and try again.",
    by: "Bupe S.",
    at: "2026-11-28T10:15:00Z",
  });

  const ruth = user({
    name: "Ruth Chileshe",
    phone: "+260 965 318 044",
    universityId: "cbu",
    signedUpAt: "2026-11-25T11:00:00Z",
    source: "tiktok",
    sourceDetail: null,
    promoCode: null,
  });
  pay(ruth, "assisted", "2026-11-25T11:06:00Z", {
    method: "airtel-money",
    status: "failed",
    failureReason: "Request timed out: no PIN entered",
    reference: null,
  });

  const brian = user({
    name: "Brian Musonda",
    email: "brian.musonda@mail.com",
    phone: "+44 7700 900412",
    universityId: "unilus",
    signedUpAt: "2026-11-22T21:00:00Z",
    source: "facebook",
    sourceDetail: null,
    promoCode: null,
  });
  pay(brian, "international", "2026-11-22T21:10:00Z", {
    method: "card",
    status: "failed",
    failureReason: "Card declined by the bank",
    reference: null,
  });

  user({
    name: "Faith Nkandu",
    phone: "+260 961 207 733",
    universityId: "unza",
    signedUpAt: "2026-11-26T14:00:00Z",
    source: "instagram",
    sourceDetail: null,
    promoCode: null,
  });
  const emmanuel = user({
    name: "Emmanuel Phiri",
    phone: "+260 972 640 115",
    universityId: "cavendish",
    signedUpAt: "2026-11-28T09:20:00Z",
    source: "friend",
    sourceDetail: null,
    promoCode: null,
  });
  did(emmanuel, "save", "Chalala garden annex", "2026-11-28T09:40:00Z");
  user({
    name: "Grace Mutinta",
    phone: "+260 950 311 920",
    universityId: null,
    signedUpAt: "2026-11-19T18:00:00Z",
    source: "whatsapp",
    sourceDetail: "Shared in a class group",
    promoCode: null,
  });

  return db;
}
