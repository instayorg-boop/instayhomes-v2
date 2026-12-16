// Money out in the database (the expenses table). Admin reads/writes are createServerFn handlers
// on the service-role client, for team members with "finance.expenses" (owners). Others get an
// empty list, so pages that only use expenses for a sum don't show an error.
// Receipt photos are never sent with the list: one is read when its expense is opened.
// The UI-facing wrapper is src/lib/admin-finance.ts.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminActor } from "@/lib/db/admin-actor.server";
import {
  expenseCategories,
  MAX_RECEIPT_CHARS,
  validateExpense,
  type Expense,
  type ExpenseCategory,
  type ExpenseInput,
} from "@/lib/admin-finance";
import type { Source } from "@/lib/admin-users";

// TODO: drop this local row type and the casts once src/lib/db/types.ts is regenerated with expenses.
export type ExpenseRow = {
  id: string;
  spent_on: string;
  category: string;
  amount: number | string;
  currency: string;
  note: string;
  project: string | null;
  paid_by: string | null;
  source: string | null;
  campaign: string | null;
  partner_id: string | null;
  has_receipt: boolean;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
};

const LIST_COLUMNS =
  "id, spent_on, category, amount, currency, note, project, paid_by, source, campaign, partner_id, has_receipt, created_by, created_at, updated_by, updated_at";

export const expenseFromRow = (r: ExpenseRow): Expense => ({
  id: r.id,
  date: r.spent_on,
  category: r.category as ExpenseCategory,
  amount: Number(r.amount),
  currency: r.currency === "USD" ? "USD" : "ZMW",
  note: r.note,
  project: r.project,
  paidBy: r.paid_by,
  hasReceipt: r.has_receipt,
  source: r.source as Source | null,
  campaign: r.campaign,
  partnerId: r.partner_id,
  createdAt: r.created_at,
  createdBy: r.created_by,
  updatedAt: r.updated_at,
  updatedBy: r.updated_by,
});

const PERMISSION = "finance.expenses" as const;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

async function actor() {
  const a = await adminActor(PERMISSION);
  return { ...a, client: a.db as unknown as SupabaseClient };
}

async function loadAll(client: SupabaseClient): Promise<Expense[]> {
  const r = await client
    .from("expenses")
    .select(LIST_COLUMNS)
    .order("spent_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (r.error) throw new Error(r.error.message);
  return (r.data as unknown as ExpenseRow[]).map(expenseFromRow);
}

const isForbidden = (e: unknown) =>
  typeof e === "object" && e !== null && (e as { status?: unknown }).status === 403;

/** Every expense, newest first. Empty for team members who can't see expenses. */
export const fetchExpenses = createServerFn({ method: "GET" }).handler(
  async (): Promise<Expense[]> => {
    try {
      return loadAll((await actor()).client);
    } catch (e) {
      if (isForbidden(e)) return [];
      throw e;
    }
  },
);

/** One expense's receipt photo (a data URL), or null. */
export const fetchExpenseReceipt = createServerFn({ method: "GET" })
  .inputValidator(z.object({ id: z.string().regex(ID) }))
  .handler(async ({ data }): Promise<string | null> => {
    const { client } = await actor();
    const r = await client.from("expenses").select("receipt").eq("id", data.id).maybeSingle();
    if (r.error) throw new Error(r.error.message);
    return (r.data as { receipt: string | null } | null)?.receipt ?? null;
  });

const text = (max: number) => z.string().trim().max(max).nullable();
const inputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.enum(expenseCategories as [ExpenseCategory, ...ExpenseCategory[]]),
  amount: z.number().positive().max(1_000_000_000),
  currency: z.enum(["ZMW", "USD"]),
  note: z.string().trim().min(1).max(500),
  project: text(80),
  paidBy: text(80),
  source: text(40),
  campaign: text(120),
  partnerId: text(64),
  /** A data URL to set, null to remove, missing to leave as it is. */
  receipt: z
    .string()
    .max(MAX_RECEIPT_CHARS)
    .regex(/^data:image\/(jpeg|png|webp);base64,/)
    .nullable()
    .optional(),
});

const columns = (input: z.infer<typeof inputSchema>) => ({
  spent_on: input.date,
  category: input.category,
  amount: Math.round(input.amount * 100) / 100,
  currency: input.currency,
  note: input.note.trim(),
  project: input.project?.trim() || null,
  paid_by: input.paidBy?.trim() || null,
  source: input.source || null,
  campaign: input.source ? input.campaign?.trim() || null : null,
  partner_id: input.partnerId || null,
  ...(input.receipt !== undefined ? { receipt: input.receipt } : {}),
});

function check(input: z.infer<typeof inputSchema>) {
  const problem = validateExpense(input as ExpenseInput);
  if (problem) throw new Error(problem);
}

/** Adds an expense. created_by is always the verified admin. Returns every expense. */
export const createExpenseFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().regex(ID), input: inputSchema }))
  .handler(async ({ data }): Promise<Expense[]> => {
    check(data.input);
    const { client, name } = await actor();
    const r = await client
      .from("expenses")
      .insert({ id: data.id, ...columns(data.input), created_by: name.slice(0, 120) });
    if (r.error) throw new Error(r.error.message);
    return loadAll(client);
  });

/** Edits an expense. Returns every expense. */
export const updateExpenseFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().regex(ID), input: inputSchema }))
  .handler(async ({ data }): Promise<Expense[]> => {
    check(data.input);
    const { client, name } = await actor();
    const r = await client
      .from("expenses")
      .update({
        ...columns(data.input),
        updated_by: name.slice(0, 120),
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (r.error) throw new Error(r.error.message);
    return loadAll(client);
  });

/** Deletes an expense. Returns every expense. */
export const deleteExpenseFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().regex(ID) }))
  .handler(async ({ data }): Promise<Expense[]> => {
    const { client } = await actor();
    const r = await client.from("expenses").delete().eq("id", data.id);
    if (r.error) throw new Error(r.error.message);
    return loadAll(client);
  });
