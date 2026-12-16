import { beforeEach, describe, expect, it } from "vitest";
import type { AdminDb, AdminUser, Payment } from "@/lib/admin-users";
import {
  addExpense,
  deleteExpense,
  discountOf,
  expenseTotals,
  filterPayments,
  financeCsv,
  inRange,
  monthly,
  monthRange,
  monthsBetween,
  money,
  moneyIn,
  profit,
  readExpenses,
  resetExpenses,
  toCsv,
  updateExpense,
  usedPayers,
  usedProjects,
  paidByLabel,
  type Expense,
} from "@/lib/admin-finance";
import {
  partnerBalance,
  readPartners,
  recordPayout,
  resetPartners,
  revenueByPartner,
  setPartnersForTests,
  updatePartner,
  type Partner,
} from "@/lib/admin-partners";
import { campaignStats, sourceStats } from "@/lib/admin-traffic";
import { resetAuditLog } from "@/lib/admin-audit";
import { readJson } from "@/lib/store";
import { sampleAdminDb } from "./fixtures/admin-users";
import { sampleExpenses } from "./fixtures/admin-finance";
import { samplePartners } from "./fixtures/admin-partners";
import { samplePromos } from "./fixtures/admin-promos";

const user = (id: string, extra: Partial<AdminUser> = {}): AdminUser => ({
  id,
  name: `Person ${id}`,
  email: `${id}@mail.com`,
  phone: "",
  universityId: null,
  signedUpAt: "2026-11-01T10:00:00Z",
  source: "instagram",
  sourceDetail: null,
  promoCode: null,
  ...extra,
});
let n = 0;
const pay = (userId: string, extra: Partial<Payment> = {}): Payment => ({
  id: `p${++n}`,
  userId,
  plan: "self-service",
  amount: 199,
  currency: "ZMW",
  method: "mtn-momo",
  channel: "online",
  status: "succeeded",
  failureReason: null,
  reference: null,
  promoCode: null,
  createdAt: "2026-11-10T10:00:00Z",
  recordedBy: null,
  refundedAt: null,
  refundReason: null,
  refundedBy: null,
  ...extra,
});
const exp = (extra: Partial<Expense> = {}): Expense => ({
  id: `e${++n}`,
  date: "2026-11-05",
  category: "ads",
  amount: 100,
  currency: "ZMW",
  note: "Ads",
  project: null,
  paidBy: null,
  hasReceipt: false,
  source: null,
  campaign: null,
  partnerId: null,
  createdAt: "2026-11-05T10:00:00Z",
  createdBy: "Test",
  updatedAt: null,
  ...extra,
});

describe("money in", () => {
  const payments = [
    pay("a"),
    pay("b", { plan: "assisted", amount: 299, promoCode: "UNZA25" }), // K100 off
    pay("c", { plan: "international", amount: 42.5, currency: "USD", promoCode: "ABROAD15" }), // $7.50 off
    pay("d", { refundedAt: "2026-11-11T10:00:00Z" }),
    pay("e", { status: "failed" }),
    pay("f", { status: "abandoned" }),
  ];
  it("keeps Kwacha and dollars apart, takes out refunds and ignores failed attempts", () => {
    const t = moneyIn(payments);
    expect(t.gross).toEqual({ ZMW: 199 + 299 + 199, USD: 42.5 });
    expect(t.refunds).toEqual({ ZMW: 199, USD: 0 });
    expect(t.net).toEqual({ ZMW: 498, USD: 42.5 });
    expect([t.paid, t.refunded, t.failed, t.abandoned, t.withPromo]).toEqual([4, 1, 1, 1, 2]);
  });
  it("discount is the plan price minus what was paid, only with a promo code", () => {
    expect(discountOf(payments[1]!)).toBe(100);
    expect(discountOf(payments[2]!)).toBe(7.5);
    expect(discountOf(pay("x", { amount: 150 }))).toBe(0);
    expect(moneyIn(payments).discounts).toEqual({ ZMW: 100, USD: 7.5 });
  });
  it("formats money per currency", () => {
    expect(money(1045, "ZMW")).toBe("K1,045");
    expect(money(104.5, "ZMW")).toBe("K104.5");
    expect(money(-30, "ZMW")).toBe("-K30");
    expect(money(50, "USD")).toBe("$50");
  });
});

describe("date ranges and filters", () => {
  it("includes both ends of a range and works on datetimes", () => {
    const r = { from: "2026-11-01", to: "2026-11-30" };
    expect(inRange("2026-11-01T00:00:00Z", r)).toBe(true);
    expect(inRange("2026-11-30T23:59:00Z", r)).toBe(true);
    expect(inRange("2026-12-01", r)).toBe(false);
    expect(inRange("2026-10-31", { from: "2026-11-01", to: null })).toBe(false);
    expect(inRange("1999-01-01", { from: null, to: null })).toBe(true);
  });
  it("knows month lengths and lists months", () => {
    expect(monthRange("2026-11")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(monthRange("2028-02").to).toBe("2028-02-29");
    expect(monthsBetween("2026-08-15", "2027-01-02")).toEqual([
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
  });
  it("filters payments by range, plan, promo, source, channel and failed attempts", () => {
    const db = {
      users: [user("a"), user("b", { source: "tiktok" })],
      payments: [
        pay("a", { createdAt: "2026-10-31T23:00:00Z" }),
        pay("a", { createdAt: "2026-11-02T10:00:00Z", channel: "manual" }),
        pay("b", { createdAt: "2026-11-03T10:00:00Z", promoCode: "MWILA10", amount: 179 }),
        pay("b", { createdAt: "2026-11-04T10:00:00Z", status: "failed" }),
      ],
    };
    const nov = monthRange("2026-11");
    expect(filterPayments(db, { range: nov })).toHaveLength(2);
    expect(filterPayments(db, { range: nov, includeFailed: true })).toHaveLength(3);
    expect(filterPayments(db, { source: "tiktok" }).map((p) => p.promoCode)).toEqual(["MWILA10"]);
    expect(filterPayments(db, { promo: "none" })).toHaveLength(2);
    expect(filterPayments(db, { channel: "manual" })).toHaveLength(1);
    expect(filterPayments(db, { plan: "assisted" })).toHaveLength(0);
    // newest first
    expect(filterPayments(db)[0]!.createdAt).toBe("2026-11-03T10:00:00Z");
  });
});

describe("money out and profit", () => {
  it("profit is revenue minus expenses, per currency", () => {
    const payments = [
      pay("a"),
      pay("b", { refundedAt: "2026-11-12T00:00:00Z" }),
      pay("c", { currency: "USD", amount: 50, plan: "international" }),
    ];
    const expenses = [exp({ amount: 250 }), exp({ amount: 25, currency: "USD" })];
    expect(expenseTotals(expenses)).toEqual({ ZMW: 250, USD: 25 });
    expect(profit(payments, expenses)).toEqual({ ZMW: 199 - 250, USD: 25 });
  });
  it("splits money in and out by month", () => {
    const rows = monthly(
      [pay("a", { createdAt: "2026-10-05T00:00:00Z" }), pay("a")],
      [exp({ date: "2026-11-30" })],
      ["2026-10", "2026-11"],
    );
    expect(rows.map((r) => [r.in.ZMW, r.out.ZMW, r.profit.ZMW])).toEqual([
      [199, 0, 199],
      [199, 100, 99],
    ]);
  });
});

describe("expense actions", () => {
  beforeEach(() => {
    localStorage.clear();
    resetExpenses();
    resetAuditLog();
    resetPartners();
  });
  const log = () =>
    readJson<{ area: string; action: string; reason: string | null }[]>(
      "instayhomes-admin-audit-demo",
      [],
    );
  it("adds, edits and deletes, logging each", () => {
    const before = readExpenses().length;
    const e = addExpense({
      date: "2026-11-29",
      category: "transport",
      amount: 80,
      currency: "ZMW",
      note: " Bus to viewing ",
      project: " Landlord visits ",
      paidBy: " Jackson ",
      receipt: null,
      source: null,
      campaign: null,
      partnerId: null,
    })!;
    expect(e.note).toBe("Bus to viewing");
    expect(e.project).toBe("Landlord visits");
    expect(e.paidBy).toBe("Jackson");
    expect(readExpenses()[0]!.id).toBe(e.id);
    expect(readExpenses()).toHaveLength(before + 1);
    updateExpense(e.id, { ...e, amount: 90 });
    expect(readExpenses().find((x) => x.id === e.id)!.amount).toBe(90);
    deleteExpense(e.id, "Entered twice");
    expect(readExpenses()).toHaveLength(before);
    expect(
      log()
        .slice(0, 3)
        .map((l) => l.action),
    ).toEqual(["delete", "update", "create"]);
    expect(log()[0]!.reason).toBe("Entered twice");
  });
});

describe("projects and payers", () => {
  it("suggests projects by how often they're used, and lists who paid", () => {
    const rows = [
      exp({ project: "Landlord visits", paidBy: "Jackson" }),
      exp({ project: "Launch", paidBy: null }),
      exp({ project: "Landlord visits", paidBy: "Marcus" }),
      exp({ project: null, paidBy: "Jackson" }),
    ];
    expect(usedProjects(rows)).toEqual(["Landlord visits", "Launch"]);
    expect(usedPayers(rows)).toEqual(["Jackson", "Marcus"]);
    expect(paidByLabel(rows[1]!)).toBe("Instay");
  });
});

describe("partners", () => {
  beforeEach(() => {
    localStorage.clear();
    resetExpenses();
    setPartnersForTests({ partners: samplePartners, promos: samplePromos });
  });
  const rule = (r: Partner["rule"]): Partner => ({
    id: "pt",
    name: "P",
    contactName: "",
    phone: "",
    email: "",
    promoCodes: ["CODE"],
    rule: r,
    notes: "",
    createdAt: "",
  });
  const payments = [
    pay("a", { promoCode: "CODE", amount: 180 }),
    pay("a", { promoCode: "CODE", amount: 180 }), // same person again: one subscriber
    pay("b", { promoCode: "CODE", amount: 360, plan: "assisted" }),
    pay("c", { promoCode: "CODE", amount: 180, refundedAt: "2026-11-12T00:00:00Z" }), // refunded: left out
    pay("d", { promoCode: "CODE", status: "failed" }),
    pay("e", { promoCode: "CODE", amount: 40, currency: "USD", plan: "international" }),
    pay("f", { promoCode: "OTHER" }),
  ];
  it("per sign-up pays a Kwacha amount per paying subscriber, minus payouts", () => {
    const b = partnerBalance(rule({ kind: "per-signup", amount: 30 }), payments, [
      exp({ category: "partner-payout", partnerId: "pt", amount: 50 }),
      exp({ partnerId: "pt", amount: 999 }),
    ]);
    expect(b.payers).toBe(3);
    expect(b.earned).toEqual({ ZMW: 90, USD: 0 });
    expect(b.paid).toEqual({ ZMW: 50, USD: 0 }); // only payout expenses count
    expect(b.owed).toEqual({ ZMW: 40, USD: 0 });
  });
  it("percent of revenue works per currency", () => {
    const b = partnerBalance(rule({ kind: "percent", percent: 10 }), payments, []);
    expect(b.revenue).toEqual({ ZMW: 720, USD: 40 });
    expect(b.earned).toEqual({ ZMW: 72, USD: 4 });
    expect(partnerBalance(rule({ kind: "none" }), payments, []).earned).toEqual({ ZMW: 0, USD: 0 });
  });
  it("splits revenue by partner through linked codes", () => {
    const rows = revenueByPartner(payments, [rule({ kind: "none" })]);
    expect(rows.map((r) => [r.key, r.net.ZMW, r.net.USD])).toEqual([
      ["pt", 720, 40],
      ["none", 199, 0],
    ]);
  });
  it("builds partners from promo codes, and a code belongs to one partner", () => {
    expect(samplePartners.map((p) => [p.id, p.promoCodes])).toEqual([
      ["partner-unza-su", ["UNZA25"]],
      ["partner-mwila", ["MWILA10"]],
    ]);
    localStorage.clear();
    const mwila = readPartners().find((p) => p.id === "partner-mwila")!;
    updatePartner(mwila.id, { ...mwila, promoCodes: ["MWILA10", "UNZA25"] });
    expect(readPartners().find((p) => p.id === "partner-unza-su")!.promoCodes).toEqual([]);
  });
  it("recording a payout adds a partner payout expense that lowers the balance", () => {
    localStorage.clear();
    const e = recordPayout("partner-mwila", {
      date: "2026-11-29",
      amount: 30,
      currency: "ZMW",
      note: "",
      receipt: null,
    })!;
    expect(e).toMatchObject({
      category: "partner-payout",
      partnerId: "partner-mwila",
      note: "Payout to Mwila (TikTok)",
    });
    const p = readPartners().find((x) => x.id === "partner-mwila")!;
    const withIt = partnerBalance(p, payments, readExpenses());
    const without = partnerBalance(
      p,
      payments,
      readExpenses().filter((x) => x.id !== e.id),
    );
    expect(without.owed.ZMW - withIt.owed.ZMW).toBe(30);
  });
});

describe("traffic sources", () => {
  const db: Pick<AdminDb, "users" | "payments"> = {
    users: [
      user("a", { sourceDetail: "Story ad" }),
      user("b", { sourceDetail: "Story ad" }),
      user("c"),
      user("d"),
      user("t", { source: "tiktok", signedUpAt: "2026-10-01T00:00:00Z" }),
    ],
    payments: [
      pay("a"),
      pay("b", { plan: "assisted", amount: 399 }),
      pay("c", { refundedAt: "2026-11-12T00:00:00Z" }),
      pay("t", { createdAt: "2026-10-02T00:00:00Z" }),
    ],
  };
  const spend = [
    exp({ source: "instagram", amount: 1000, campaign: "Story ad" }),
    exp({ source: "instagram", amount: 10, currency: "USD" }),
  ];
  it("counts sign-ups, paying subscribers, conversion, revenue and cost per subscriber", () => {
    const ig = sourceStats(db, spend).find((r) => r.key === "instagram")!;
    expect([ig.signups, ig.payers, ig.conversion]).toEqual([4, 2, 0.5]);
    expect(ig.revenue).toEqual({ ZMW: 598, USD: 0 });
    expect(ig.spend).toEqual({ ZMW: 1000, USD: 10 });
    expect(ig.costPerSubscriber).toEqual({ ZMW: 500, USD: 5 });
    const none = sourceStats(db, [exp({ source: "facebook" })]).find((r) => r.key === "facebook")!;
    expect([none.signups, none.conversion, none.costPerSubscriber.ZMW]).toEqual([0, null, null]);
  });
  it("respects the date range", () => {
    const tt = sourceStats(db, [], monthRange("2026-11")).find((r) => r.key === "tiktok")!;
    expect([tt.signups, tt.revenue.ZMW]).toEqual([0, 0]);
  });
  it("breaks a source into campaigns", () => {
    const rows = campaignStats(db, spend, [], "instagram");
    expect(rows.map((r) => [r.key, r.signups, r.payers, r.spend.ZMW])).toEqual([
      ["Story ad", 2, 2, 1000],
      ["", 2, 0, 0],
    ]);
  });
});

describe("fixture data", () => {
  it("partner balances and November totals", () => {
    const db = sampleAdminDb();
    const [unza, mwila] = samplePartners;
    // UNZA25: 3 x K149 + 2 x K299 = K1,045, 10% = K104.50, nothing paid yet
    expect(partnerBalance(unza!, db.payments, sampleExpenses).owed).toEqual({ ZMW: 104.5, USD: 0 });
    // MWILA10: 3 paying subscribers x K30 = K90, minus K60 paid
    expect(partnerBalance(mwila!, db.payments, sampleExpenses).owed).toEqual({ ZMW: 30, USD: 0 });
    const nov = moneyIn(filterPayments(db, { range: monthRange("2026-11"), includeFailed: true }));
    expect(nov.refunds).toEqual({ ZMW: 199, USD: 0 });
    expect(nov.net.USD).toBe(50);
  });
});

describe("CSV export", () => {
  it("escapes commas, quotes and formulas", () => {
    expect(toCsv([["a,b", 'say "hi"', "=SUM(A1)", 12, null]])).toBe(
      '"a,b","say ""hi""",\'=SUM(A1),12,',
    );
  });
  it("lists the range's successful payments and, when allowed, its expenses", () => {
    const db = {
      users: [user("a", { name: "Chipo, M" })],
      payments: [
        pay("a", { promoCode: "UNZA25", amount: 149, reference: "MP1" }),
        pay("a", { status: "failed" }),
        pay("a", { createdAt: "2026-10-01T00:00:00Z" }),
      ],
    };
    const expenses = [exp({ note: "Posters", partnerId: "pt" }), exp({ date: "2026-10-01" })];
    const nov = monthRange("2026-11");
    const lines = financeCsv(db, expenses, nov, {
      includeExpenses: true,
      partnerName: () => "UNZA SU",
    }).split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe(
      'Payment,2026-11-10,MP1,"Chipo, M",Self-service,MTN MoMo,online,ZMW,149,,,UNZA25,50,Instagram,,,,',
    );
    expect(lines[2]).toBe(
      "Expense,2026-11-05," +
        expenses[0]!.id +
        ",Posters,Ads and promotion,,,ZMW,100,,,,,,UNZA SU,,,Instay",
    );
    expect(financeCsv(db, expenses, nov, { includeExpenses: false }).split("\r\n")).toHaveLength(2);
  });
});
