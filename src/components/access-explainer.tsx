import { useId } from "react";
import { accessBenefits, accessReassurance } from "@/lib/access-benefits";
import { plans, usePlanPrices } from "@/lib/plus";
import { cn } from "@/lib/utils";

export function AccessReassurance({ className }: { className?: string }) {
  return (
    <p className={cn("text-pretty text-xs leading-5 text-muted-foreground", className)}>
      {accessReassurance}
    </p>
  );
}

export function AccessComparison({ className }: { className?: string }) {
  usePlanPrices();
  const id = useId();
  const rows = [
    [
      "Access cost",
      "Fees depend on the agent, often K100–K200 a viewing",
      plans.map((plan) => `${plan.name} ${plan.price}`).join(" · "),
    ],
    [
      "In-person viewings",
      "A separate viewing charge may apply",
      accessBenefits.viewingFee === 0
        ? "Free for every property after access is paid"
        : "See plan details",
    ],
    [
      "Landlord chats",
      "Contact may go through the agent",
      "Chat directly with landlords, at no extra cost",
    ],
    [
      "Agent fees",
      "Commission may apply",
      accessBenefits.agentFee === 0 ? "None" : "See plan details",
    ],
    [
      "Help finding a room",
      "Service depends on the agent",
      "Browse yourself or choose help with shortlisting and viewings",
    ],
  ];
  return (
    <section aria-labelledby={id} className={cn("py-6", className)}>
      <h2 id={id} className="type-heading">
        Why paying once saves you money
      </h2>
      <p className="mt-1 text-muted-foreground">
        Your access fee covers verification and direct contact, not the rent. Viewings are always
        free, and you pay rent directly to the landlord after you've inspected the room.
      </p>
      <div className="mt-4 overflow-hidden rounded-2xl border bg-card">
        <table className="w-full table-fixed border-collapse text-left text-xs leading-5 sm:text-sm">
          <thead>
            <tr className="border-b">
              <th
                scope="col"
                className="w-[27%] px-2 py-2 text-xs font-medium text-muted-foreground sm:px-4"
              >
                What you pay for
              </th>
              <th
                scope="col"
                className="w-[30%] px-2 py-2 text-xs font-medium text-muted-foreground"
              >
                Agents
              </th>
              <th scope="col" className="bg-tint px-3 py-2 text-xs font-medium text-primary">
                Instay
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, agents, instay]) => (
              <tr key={label} className="border-b align-top last:border-0">
                <th scope="row" className="px-2 py-3 font-medium wrap-anywhere sm:px-4">
                  {label}
                </th>
                <td className="px-2 py-3 text-muted-foreground wrap-anywhere">{agents}</td>
                <td className="bg-tint px-3 py-3 wrap-anywhere">{instay}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Agent charges vary. Local access lasts 30 days. International support is invoiced after you
        choose a home. Rent and security deposits are paid separately to the landlord.
      </p>
    </section>
  );
}

export function ViewingSteps() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-b py-6">
      <h2 id={id} className="type-heading">
        How viewings work
      </h2>
      <AccessReassurance className="mt-1 text-[13px]" />
      <ol className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          [
            "Choose your access plan",
            "Browse yourself or get help finding a room. Your plan explains the price and when to pay.",
          ],
          [
            "Message the landlord",
            "Ask about the room and agree on a time to visit. Direct chats cost nothing extra.",
          ],
          [
            "Visit for free",
            "Inspect the room in person. No viewing fees and no agent fees, for any property.",
          ],
        ].map(([title, detail], index) => (
          <li key={title} className="rounded-2xl border bg-card p-4">
            <span className="flex size-7 items-center justify-center rounded-full bg-tint text-xs font-medium tabular-nums text-primary">
              {index + 1}
            </span>
            <h3 className="type-title mt-3">{title}</h3>
            <p className="mt-1 text-muted-foreground">{detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
