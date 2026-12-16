// Test-only fixture: made-up expenses. The app ships with none of this.
import type { Currency } from "@/lib/admin-users";
import type { Expense, ExpenseCategory } from "@/lib/admin-finance";

const ex = (
  id: string,
  date: string,
  category: ExpenseCategory,
  amount: number,
  currency: Currency,
  note: string,
  extra: Partial<Expense> = {},
): Expense => ({
  id,
  date,
  category,
  amount,
  currency,
  note,
  project: null,
  paidBy: null,
  hasReceipt: false,
  source: null,
  campaign: null,
  partnerId: null,
  createdAt: `${date}T12:00:00Z`,
  createdBy: "Mwansa K.",
  updatedAt: null,
  ...extra,
});
export const sampleExpenses: Expense[] = [
  ex("exp-1", "2026-08-01", "hosting", 25, "USD", "Website hosting, August"),
  ex("exp-2", "2026-08-05", "ads", 500, "ZMW", "Facebook boost, welcome week", {
    source: "facebook",
  }),
  ex("exp-3", "2026-09-01", "hosting", 25, "USD", "Website hosting, September"),
  ex("exp-4", "2026-10-01", "hosting", 25, "USD", "Website hosting, October"),
  ex("exp-5", "2026-10-03", "other", 300, "ZMW", "Printing UNZA posters", {
    source: "promo",
    campaign: "UNZA Students' Union poster",
    partnerId: "partner-unza-su",
  }),
  ex("exp-6", "2026-10-31", "staff", 1500, "ZMW", "Bupe, October allowance"),
  ex("exp-7", "2026-11-01", "hosting", 25, "USD", "Website hosting, November"),
  ex("exp-8", "2026-11-04", "ads", 1200, "ZMW", "Instagram story ads, November", {
    source: "instagram",
    campaign: "Story ad, November",
  }),
  ex("exp-9", "2026-11-10", "ads", 20, "USD", "Google search ads", { source: "google" }),
  ex("exp-10", "2026-11-14", "transport", 150, "ZMW", "Taxi to Kabulonga viewing with Bwalya"),
  ex("exp-11", "2026-11-20", "partner-payout", 60, "ZMW", "Mwila, first payout", {
    source: "tiktok",
    campaign: "Mwila's video",
    partnerId: "partner-mwila",
  }),
  ex("exp-12", "2026-11-28", "staff", 1500, "ZMW", "Bupe, November allowance"),
];
