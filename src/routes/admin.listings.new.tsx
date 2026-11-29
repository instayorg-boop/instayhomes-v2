import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { ActionButton, adminHead, BackLink, cardCls, Field, fieldSelectCls, PageHeader, Panel, textLink } from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { createListing, genderLabel, homeTypes, listingSteps, type ListingBasics, type ListingGender } from "@/lib/admin-listings";
import { useLandlordDb } from "@/lib/admin-landlords";
import { useCan } from "@/lib/admin-team";

export const Route = createFileRoute("/admin/listings/new")({
  head: () => adminHead("New listing", "Add a home step by step."),
  component: NewListing,
});

function NewListing() {
  const navigate = useNavigate();
  const landlords = useLandlordDb().landlords.filter((l) => l.active).sort((a, b) => a.name.localeCompare(b.name));
  const can = useCan();
  const [b, setB] = useState<ListingBasics>({ title: "", area: "", city: "Lusaka", gender: "mixed", homeType: "Boarding house", landlordId: null });
  const set = <K extends keyof ListingBasics>(k: K, v: ListingBasics[K]) => setB((p) => ({ ...p, [k]: v }));
  const ok = b.title.trim() && b.area.trim() && b.city.trim();
  const submit = () => {
    if (!ok) return;
    const id = createListing(b);
    toast.success("Saved as a draft");
    navigate({ to: "/admin/listings/$id", params: { id }, search: { step: "location" } });
  };
  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/listings">All listings</BackLink>}
        title="Add a listing"
        sub={`Step 1 of ${listingSteps.length}: ${listingSteps[0].label}. It's saved as a draft, students don't see it until it goes live.`}
      />
      <Stepper steps={listingSteps} current={0} />
      <Panel title="Basics" description="Where the home is, who it's for, and who lets it." className="max-w-3xl">
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Field label="Listing name" id="n-title" className="sm:col-span-2">
            <Input id="n-title" value={b.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Kabulonga shared house" required className="h-10" />
          </Field>
          <Field label="Area" id="n-area"><Input id="n-area" value={b.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. Kabulonga" required className="h-10" /></Field>
          <Field label="City" id="n-city"><Input id="n-city" value={b.city} onChange={(e) => set("city", e.target.value)} required className="h-10" /></Field>
          <Field label="Who can live here" id="n-gender">
            <select id="n-gender" className={fieldSelectCls} value={b.gender} onChange={(e) => set("gender", e.target.value as ListingGender)}>
              {(Object.keys(genderLabel) as ListingGender[]).map((g) => <option key={g} value={g}>{genderLabel[g]}</option>)}
            </select>
          </Field>
          <Field label="Home type" id="n-type">
            <select id="n-type" className={fieldSelectCls} value={b.homeType} onChange={(e) => set("homeType", e.target.value as ListingBasics["homeType"])}>
              {homeTypes.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field
            label="Landlord"
            id="n-landlord"
            className="sm:col-span-2"
            hint={can("landlords") && <>Not in the list? <Link to="/admin/landlords/$id" params={{ id: "new" }} className={cn(textLink, "underline")}>Add the landlord first</Link>.</>}
          >
            <select id="n-landlord" className={fieldSelectCls} value={b.landlordId ?? ""} onChange={(e) => set("landlordId", e.target.value || null)}>
              <option value="">Choose later</option>
              {landlords.map((l) => <option key={l.id} value={l.id}>{l.name} · {l.phone}</option>)}
            </select>
          </Field>
          <div className="-mx-5 mt-2 flex justify-end border-t px-5 pt-4 sm:col-span-2">
            <ActionButton type="submit" disabled={!ok}>Save and continue</ActionButton>
          </div>
        </form>
      </Panel>
    </>
  );
}

/**
 * Numbered steps with done / current / to-do states. The same stepper lives in admin.listings.$id.tsx;
 * it belongs in the admin kit once both pages settle.
 */
function Stepper({ steps, current }: { steps: readonly { id: string; label: string }[]; current: number }) {
  return (
    <nav aria-label="Steps" className={cn(cardCls, "mb-6 overflow-x-auto px-4 py-3")}>
      <ol className="flex w-max min-w-full items-center gap-2">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={s.id} className="flex shrink-0 items-center gap-2">
              {i > 0 && <span aria-hidden className={cn("h-px w-5 shrink-0 sm:w-8", i <= current ? "bg-foreground/40" : "bg-border")} />}
              <span aria-current={state === "current" ? "step" : undefined} className="inline-flex items-center gap-2 py-1 text-[13px]">
                <StepDot n={i + 1} state={state} />
                <span className={cn(state === "todo" ? "text-muted-foreground" : "text-foreground", state === "current" && "font-medium")}>{s.label}</span>
                {state !== "current" && <span className="sr-only">{state === "done" ? "(done)" : "(to do)"}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepDot({ n, state }: { n: number; state: "done" | "current" | "todo" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
        state === "done" && "bg-foreground text-background",
        state === "current" && "bg-background text-foreground ring-2 ring-foreground",
        state === "todo" && "bg-muted text-muted-foreground ring-1 ring-inset ring-foreground/10",
      )}
    >
      {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : n}
    </span>
  );
}
