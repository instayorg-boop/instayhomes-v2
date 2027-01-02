import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  currentPlanPrices,
  earlyPlanPrices,
  planPricesKey,
  planPricesQuery,
  savePlanPricesFn,
  type EarlyPrice,
} from "@/lib/db/plan-prices";
import { applyPlanPrices, earlyLastDay, plans } from "@/lib/plus";
import { primaryButton, softField } from "@/components/admin-overlay";

const editable = plans.filter((p) => p.currency === "ZMW");

/** Change what each paid plan costs. The payment server charges from the same prices. */
export function PlanPricesCard() {
  const qc = useQueryClient();
  const { data: table } = useQuery(planPricesQuery);
  const early = table ? earlyPlanPrices(table) : {};
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const data = table ? currentPlanPrices(table) : undefined;
    setDraft(Object.fromEntries(editable.map((p) => [p.id, String(data?.[p.id] ?? p.amount)])));
  }, [table]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = Object.fromEntries(editable.map((p) => [p.id, Number(draft[p.id])]));
    if (Object.values(next).some((n) => !Number.isInteger(n) || n < 1)) {
      toast.error("Enter whole kwacha amounts, 1 or more.");
      return;
    }
    setSaving(true);
    try {
      await savePlanPricesFn({ data: next as { "self-service": number; assisted: number } });
      applyPlanPrices(next);
      await qc.invalidateQueries({ queryKey: planPricesKey });
      toast.success("Prices saved. New payments use them straight away.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the prices.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mb-4 rounded-2xl border bg-card p-4">
      <h2 className="text-sm font-semibold">Plan prices</h2>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        What students pay for 30 days. Changes apply to new payments straight away. Wording that
        mentions a price elsewhere on the site (help, about, welcome popup) is edited in the code.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        {editable.map((p) => (
          <label key={p.id} className="text-sm">
            <span className="mb-1 block font-medium">{p.name} (K)</span>
            <input
              inputMode="numeric"
              value={draft[p.id] ?? ""}
              onChange={(e) =>
                setDraft((d) => ({ ...d, [p.id]: e.target.value.replace(/\D/g, "") }))
              }
              className={`${softField} w-32`}
            />
            <EarlyNote early={early[p.id]} />
          </label>
        ))}
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Saving…" : "Save prices"}
        </button>
      </div>
    </form>
  );
}

function EarlyNote({ early }: { early: EarlyPrice | undefined }) {
  if (!early) return null;
  return (
    <span className="mt-1 block text-xs text-muted-foreground">
      Early price until {earlyLastDay(early.endsAt)}, then K{early.regular}
    </span>
  );
}
