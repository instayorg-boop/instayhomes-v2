import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Copy, Plus, Shuffle, Ticket } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  ActionButton, adminHead, EmptyState, Field, fieldSelectCls, focusRing, MoneyPair, PageHeader, StatusPill, TableCard, TableEmpty,
  Td, Th, THead, Tr, cardCls,
} from "@/components/admin-ui";
import { planName, promos as samplePromos, promoStats, type Promo } from "@/lib/admin-sample";
import { plans, type PlanId } from "@/lib/plus";
import { partnerForCode, usePartners, type Partner } from "@/lib/admin-partners";
import { fmtDay } from "@/lib/admin-finance";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/promos/")({
  head: () => adminHead("Promo codes", "Create promo codes and see who subscribes with them."),
  component: Promos,
});

const discount = (p: Promo) => (p.type === "percent" ? `${p.value}% off` : `K${p.value} off`);
const status = (p: Promo) => (p.active && p.ends >= "2026-11-26" ? "active" : "ended");
const copy = (code: string) => { void navigator.clipboard?.writeText(code); toast.success(`${code} copied`); };
const codeLink = cn("rounded-sm font-mono font-semibold text-foreground underline-offset-4 hover:underline", focusRing);

function NewPromo({ onCreate, partners }: { onCreate: (p: Promo) => void; partners: Partner[] }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [type, setType] = useState<Promo["type"]>("percent");
  const [value, setValue] = useState(10);
  const [picked, setPicked] = useState<PlanId[]>(["self-service"]);
  const [limit, setLimit] = useState("");
  const [starts, setStarts] = useState("2026-11-26");
  const [ends, setEnds] = useState("2026-12-31");
  const [partnerId, setPartnerId] = useState("");
  const gen = () => setCode(Math.random().toString(36).slice(2, 8).toUpperCase());
  const submit = () => {
    if (!code) {
      toast.error("Give the code a name");
      return;
    }
    onCreate({ code, type, value, plans: picked, limit: limit ? Number(limit) : null, starts, ends, partner: partners.find((x) => x.id === partnerId)?.name ?? null, partnerId: partnerId || null, active: true, uses: [] });
    toast.success(`${code} is ready to share`);
    setOpen(false); setCode("");
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><ActionButton><Plus /> New promo code</ActionButton></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>New promo code</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <Field label="Code" id="np-code">
            <div className="flex gap-2">
              <Input id="np-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="e.g. UNZA25" className="h-10 font-mono" />
              <ActionButton type="button" variant="outline" className="h-10" onClick={gen}><Shuffle /> Generate</ActionButton>
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <p id="np-type" className="text-[13px] font-medium leading-none text-foreground">Discount type</p>
              <div role="group" aria-labelledby="np-type" className="flex h-10 gap-1 rounded-lg border bg-muted/40 p-1">
                {(["percent", "fixed"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={type === t}
                    onClick={() => setType(t)}
                    className={cn(
                      "flex-1 rounded-md text-sm font-medium transition-colors",
                      focusRing,
                      type === t ? "bg-background text-foreground shadow-xs ring-1 ring-foreground/10" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t === "percent" ? "%" : "Kwacha"}
                  </button>
                ))}
              </div>
            </div>
            <Field label={type === "percent" ? "Percent off" : "Amount off (K)"} id="np-value">
              <Input id="np-value" type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} className="h-10" />
            </Field>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-medium text-foreground">Works on</legend>
            <div className="space-y-2 rounded-lg border p-3">
              {plans.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm text-foreground">
                  <Checkbox checked={picked.includes(p.id)} onCheckedChange={(c) => setPicked((x) => (c ? [...x, p.id] : x.filter((i) => i !== p.id)))} /> {p.name} <span className="text-muted-foreground">({p.price})</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Max uses" id="np-limit"><Input id="np-limit" type="number" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="No limit" className="h-10" /></Field>
            <Field label="Starts" id="np-starts"><Input id="np-starts" type="date" value={starts} onChange={(e) => setStarts(e.target.value)} className="h-10" /></Field>
            <Field label="Ends" id="np-ends"><Input id="np-ends" type="date" value={ends} onChange={(e) => setEnds(e.target.value)} className="h-10" /></Field>
          </div>
          <Field
            label="Belongs to a partner (optional)"
            id="np-partner"
            hint="Add new partners on the Partners page. The demo doesn't save new codes, so link them for real from the partner's page once saved."
          >
            <select id="np-partner" className={fieldSelectCls} value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
              <option value="">No partner</option>
              {partners.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </Field>
        </div>
        <DialogFooter className="gap-2 border-t pt-4">
          <ActionButton type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</ActionButton>
          <ActionButton type="button" onClick={submit}>Create code</ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Promos() {
  const [rows, setRows] = useState(samplePromos);
  const partners = usePartners();
  const partnerOf = (p: Promo) => partnerForCode(partners, p.code) ?? partners.find((x) => x.id === p.partnerId) ?? null;
  return (
    <>
      <PageHeader title="Promo codes" sub="Share a code, then see who subscribed with it." action={<NewPromo partners={partners} onCreate={(p) => setRows((r) => [p, ...r])} />} />

      <TableCard label="Promo codes" minWidth={900} className="hidden md:block">
        <THead>
          <Th>Code</Th><Th>Discount</Th><Th>Plans</Th><Th align="right">Used</Th><Th align="right">Subscribers</Th><Th align="right">Revenue</Th><Th>Ends</Th><Th>Status</Th><Th><span className="sr-only">Actions</span></Th>
        </THead>
        <tbody>
          {rows.length === 0 && (
            <TableEmpty colSpan={9} icon={Ticket} title="No promo codes yet">Create a code to share with a partner or on social media.</TableEmpty>
          )}
          {rows.map((p) => {
            const s = promoStats(p);
            const partner = partnerOf(p);
            return (
              <Tr key={p.code}>
                <Td>
                  <Link to="/admin/promos/$code" params={{ code: p.code }} className={codeLink}>{p.code}</Link>
                  <span className="block text-xs text-muted-foreground">
                    {partner ? (
                      <Link to="/admin/partners/$id" params={{ id: partner.id }} className={cn("rounded-sm hover:text-foreground hover:underline underline-offset-4", focusRing)}>{partner.name}</Link>
                    ) : "—"}
                  </span>
                </Td>
                <Td className="whitespace-nowrap">{discount(p)}</Td>
                <Td><span className="text-xs text-muted-foreground">{p.plans.map(planName).join(", ")}</span></Td>
                <Td align="right">{p.uses.length}{p.limit ? <span className="text-muted-foreground"> / {p.limit}</span> : ""}</Td>
                <Td align="right">{s.subscribers}</Td>
                <Td align="right"><MoneyPair zmw={s.revenueZMW} usd={s.revenueUSD} empty="K0" className="justify-end" /></Td>
                <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDay(p.ends)}</Td>
                <Td><StatusPill status={status(p)} /></Td>
                <Td align="right">
                  <Button size="icon" variant="ghost" className="size-8" onClick={() => copy(p.code)} aria-label={`Copy ${p.code}`}><Copy /></Button>
                </Td>
              </Tr>
            );
          })}
        </tbody>
      </TableCard>

      <div className={cn(cardCls, "overflow-hidden md:hidden")}>
        {rows.length === 0 ? (
          <EmptyState icon={Ticket} title="No promo codes yet">Create a code to share with a partner or on social media.</EmptyState>
        ) : (
          <ul className="divide-y">
            {rows.map((p) => (
              <li key={p.code} className="flex items-center gap-3 px-4 py-3">
                <Link to="/admin/promos/$code" params={{ code: p.code }} className={cn("min-w-0 flex-1 rounded-sm", focusRing)}>
                  <span className="block truncate font-mono font-semibold text-foreground">{p.code}</span>
                  <span className="block truncate text-xs text-muted-foreground">{discount(p)} · {partnerOf(p)?.name ?? "No partner"} · {promoStats(p).subscribers} subscribers</span>
                </Link>
                <StatusPill status={status(p)} />
                <Button size="icon" variant="ghost" className="size-8 shrink-0" onClick={() => copy(p.code)} aria-label={`Copy ${p.code}`}><Copy /></Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
