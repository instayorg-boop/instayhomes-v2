import { useId } from "react";
import { accessBenefits, accessReassurance } from "@/lib/access-benefits";
import { plans } from "@/lib/plus";
import { cn } from "@/lib/utils";

export function AccessReassurance({ className }: { className?: string }) {
  return (
    <p className={cn("text-pretty text-xs leading-5 text-muted-foreground", className)}>
      {accessReassurance}
    </p>
  );
}

export function AccessComparison({ className }: { className?: string }) {
  const id = useId();
  const rows = [
    [
      "Access cost",
      "Fees depend on the agent",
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
    <section aria-labelledby={id} className={cn("py-8", className)}>
      <h2 id={id} className="text-2xl font-medium">
        Agents vs Instay
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Your access fee covers the search, not the rent. Inspect the room before paying rent or a
        deposit.
      </p>
      <table className="mt-5 w-full table-fixed border-collapse text-left text-xs leading-5 sm:text-sm">
        <thead>
          <tr className="border-b">
            <th scope="col" className="w-[27%] py-3 pr-2 font-medium text-muted-foreground">
              What you pay for
            </th>
            <th scope="col" className="w-[30%] px-2 py-3 font-semibold">
              Agents
            </th>
            <th scope="col" className="bg-primary/5 px-3 py-3 font-semibold text-primary">
              Instay
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, agents, instay]) => (
            <tr key={label} className="border-b align-top">
              <th scope="row" className="py-4 pr-2 font-medium wrap-anywhere">
                {label}
              </th>
              <td className="px-2 py-4 text-muted-foreground wrap-anywhere">{agents}</td>
              <td className="bg-primary/5 px-3 py-4 wrap-anywhere">{instay}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Agent charges vary. Local access lasts 30 days. International support is invoiced after you
        choose a home. Rent and deposits are paid separately to the landlord.
      </p>
    </section>
  );
}

export function ViewingSteps() {
  const id = useId();
  return (
    <section aria-labelledby={id} className="border-b py-8">
      <h2 id={id} className="text-[22px] font-medium">
        How viewings work
      </h2>
      <AccessReassurance className="mt-3 text-sm" />
      <ol className="mt-5 grid gap-5 sm:grid-cols-3">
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
          <li key={title}>
            <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {index + 1}
            </span>
            <h3 className="mt-3 text-sm font-semibold">{title}</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
