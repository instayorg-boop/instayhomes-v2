import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Handshake, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, Avatar, Field, focusRing, KpiCard, KpiGrid, MoneyPair, Notice, PageHeader, TableCard, TableEmpty, Td, Th,
  THead, Tr,
} from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAdminDb } from "@/lib/admin-users";
import { money, useExpenses, zero, type PerCurrency } from "@/lib/admin-finance";
import { addPartner, partnerBalance, ruleLabel, usePartners } from "@/lib/admin-partners";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/partners/")({
  head: () => adminHead("Partners", "Influencers, student unions and campus reps, and what we owe them."),
  component: Partners,
});

function Partners() {
  const db = useAdminDb();
  const expenses = useExpenses();
  const partners = usePartners();
  const [adding, setAdding] = useState(false);
  const rows = partners.map((p) => ({ p, b: partnerBalance(p, db.payments, expenses) }));
  const owed = rows.reduce<PerCurrency>((t, r) => ({ ZMW: t.ZMW + Math.max(0, r.b.owed.ZMW), USD: t.USD + Math.max(0, r.b.owed.USD) }), zero());

  return (
    <>
      <PageHeader
        title="Partners"
        sub="What each partner earned from their promo codes, and what we still owe."
        action={<ActionButton onClick={() => setAdding(true)}><Plus /> Add partner</ActionButton>}
      />
      <KpiGrid className="mb-6">
        <KpiCard label="Partners" value={partners.length} hint="Influencers, unions and campus reps" />
        <KpiCard
          label="We owe in total"
          value={<MoneyPair zmw={owed.ZMW} usd={owed.USD} empty={money(0, "ZMW")} />}
          hint="Earned minus payouts recorded"
          attention={owed.ZMW > 0 || owed.USD > 0}
        />
      </KpiGrid>

      <TableCard label="Partners" minWidth={900}>
        <THead>
          <Th>Partner</Th><Th>Codes</Th><Th>Payout rule</Th><Th align="right">Paying subscribers</Th><Th align="right">Earned</Th><Th align="right">Paid out</Th><Th align="right">Owed</Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={7} icon={Handshake} title="No partners yet">
              Add a partner, then link their promo codes and set how they're paid.
            </TableEmpty>
          )}
          {rows.map(({ p, b }) => (
            <Tr key={p.id}>
              <Td>
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={p.name} size="sm" />
                  <div className="min-w-0">
                    <Link to="/admin/partners/$id" params={{ id: p.id }} className={cn("block truncate rounded-sm font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>{p.name}</Link>
                    <span className="block max-w-56 truncate text-xs text-muted-foreground">{[p.contactName, p.phone].filter(Boolean).join(" · ") || "No contact yet"}</span>
                  </div>
                </div>
              </Td>
              <Td>{p.promoCodes.length ? <span className="font-mono text-xs">{p.promoCodes.join(", ")}</span> : <span className="text-muted-foreground">—</span>}</Td>
              <Td><span className="text-xs text-muted-foreground">{ruleLabel(p.rule)}</span></Td>
              <Td align="right">{b.payers}</Td>
              <Td align="right"><MoneyPair zmw={b.earned.ZMW} usd={b.earned.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>
              <Td align="right"><MoneyPair zmw={b.paid.ZMW} usd={b.paid.USD} empty={money(0, "ZMW")} className="justify-end" /></Td>
              <Td align="right" className="font-medium"><SignedMoneyPair value={b.owed} className="justify-end" /></Td>
            </Tr>
          ))}
        </tbody>
      </TableCard>
      <AddPartner open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

/** MoneyPair for amounts that can go below zero (owed: negative means paid ahead). Both zero shows "K0". */
function SignedMoneyPair({ value, className }: { value: PerCurrency; className?: string }) {
  if (!value.ZMW && !value.USD) return <span className={cn("tabular-nums", className)}>{money(0, "ZMW")}</span>;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5 tabular-nums", className)}>
      {!!value.ZMW && <span>{money(value.ZMW, "ZMW")}</span>}
      {!!value.ZMW && !!value.USD && <span className="text-muted-foreground" aria-label="and">·</span>}
      {!!value.USD && <span>{money(value.USD, "USD")}</span>}
    </span>
  );
}

function AddPartner({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const done = () => { setName(""); setError(""); onClose(); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Give the partner a name.");
    const p = addPartner({ name, contactName: "", phone: "", email: "", promoCodes: [], rule: { kind: "none" }, notes: "" });
    toast.success(`${p.name} added. Now link their codes and set the payout rule.`);
    done();
    void navigate({ to: "/admin/partners/$id", params: { id: p.id }, search: { edit: true } });
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) done(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add partner</DialogTitle>
          <DialogDescription>Next you'll add their contact, promo codes and payout rule.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name" id="np-name">
            <Input id="np-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. CBU Students' Union" className="h-10" />
          </Field>
          {error && <Notice tone="danger" icon={AlertTriangle} className="p-3"><span role="alert">{error}</span></Notice>}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={done}>Cancel</ActionButton>
            <ActionButton type="submit">Add partner</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
