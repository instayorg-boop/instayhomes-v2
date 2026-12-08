// "How roles work": a fold-out section with each role's summary and what it can do. Desktop shows
// a matrix (roles as columns); phones show one card per role with what it can and can't do.
import { ChevronDown, ShieldCheck } from "@/components/admin-icons";
import { useState } from "react";
import { Mark } from "@/components/admin-team-parts";
import { cn } from "@/lib/utils";
import {
  allPermissions,
  permissionLabel,
  roleLabel,
  rolePermissions,
  roles,
  roleSummary,
  type TeamMember,
} from "@/lib/admin-team";

const rowPress =
  "transition-colors duration-150 ease-out outline-none hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

export function RolesSection({
  members,
  defaultOpen = false,
}: {
  members: TeamMember[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const count = (r: (typeof roles)[number]) =>
    members.filter((m) => m.role === r && m.status === "active").length;
  return (
    <section aria-labelledby="roles-heading" className="overflow-hidden rounded-3xl border bg-card">
      <h2 id="roles-heading">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="roles-body"
          onClick={() => setOpen((o) => !o)}
          className={cn(
            "flex min-h-16 w-full items-center gap-4 px-5 py-4 text-left md:px-6",
            rowPress,
          )}
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-semibold tracking-[-0.02em] text-foreground">
              How roles work
            </span>
            <span className="block text-pretty text-sm font-normal text-muted-foreground">
              Four roles. What each one can see and change.
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-5 shrink-0 text-muted-foreground transition-[rotate] duration-200 ease-out",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </h2>
      {/* Grows a 0fr → 1fr grid row, so the height animates without measuring. */}
      <div
        id="roles-body"
        className={cn(
          "grid transition-[grid-template-rows,opacity] ease-out motion-reduce:transition-none",
          open
            ? "grid-rows-[1fr] opacity-100 duration-200"
            : "grid-rows-[0fr] opacity-0 duration-150",
        )}
        inert={!open}
      >
        <div className="relative min-h-0 overflow-hidden">
          <div className="border-t px-5 pb-6 pt-5 md:px-6">
            {/* Phones: one card per role. */}
            <ul className="grid gap-3 md:hidden">
              {roles.map((r) => {
                const yes = allPermissions.filter((p) => rolePermissions[r].includes(p));
                const no = allPermissions.filter((p) => !rolePermissions[r].includes(p));
                return (
                  <li key={r} className="rounded-2xl border p-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[16px] font-semibold text-foreground">{roleLabel[r]}</h3>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {count(r)} on the team
                      </span>
                    </div>
                    <p className="mt-1 text-pretty text-sm text-muted-foreground">
                      {roleSummary[r]}
                    </p>
                    <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Can
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {yes.map((p) => (
                        <li
                          key={p}
                          className="flex min-h-8 items-center gap-2.5 text-sm text-foreground"
                        >
                          <Mark yes /> {permissionLabel[p]}
                        </li>
                      ))}
                    </ul>
                    {no.length > 0 && (
                      <>
                        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Can't
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {no.map((p) => (
                            <li
                              key={p}
                              className="flex min-h-8 items-center gap-2.5 text-sm text-muted-foreground"
                            >
                              <Mark yes={false} /> {permissionLabel[p]}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Desktop: the matrix. */}
            <div className="hidden md:block">
              <div className="grid grid-cols-4 gap-3">
                {roles.map((r) => (
                  <div key={r} className="rounded-2xl bg-muted/60 p-4">
                    <p className="text-[15px] font-semibold text-foreground">{roleLabel[r]}</p>
                    <p className="mt-1 text-pretty text-[13px] text-muted-foreground">
                      {roleSummary[r]}
                    </p>
                    <p className="mt-3 text-xs tabular-nums text-muted-foreground">
                      {rolePermissions[r].length} of {allPermissions.length} · {count(r)} on the
                      team
                    </p>
                  </div>
                ))}
              </div>
              <table className="mt-5 w-full border-collapse text-sm">
                <caption className="sr-only">Permissions for each role</caption>
                <thead>
                  <tr className="border-b">
                    <th
                      scope="col"
                      className="h-11 px-3 text-left text-xs font-medium text-muted-foreground"
                    >
                      What they can do
                    </th>
                    {roles.map((r) => (
                      <th
                        key={r}
                        scope="col"
                        className="h-11 w-36 px-3 text-center text-xs font-semibold text-foreground"
                      >
                        {roleLabel[r]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allPermissions.map((p) => (
                    <tr
                      key={p}
                      className="border-b transition-colors last:border-0 hover:bg-muted/40"
                    >
                      <th scope="row" className="px-3 py-2.5 text-left font-normal text-foreground">
                        {permissionLabel[p]}
                      </th>
                      {roles.map((r) => (
                        <td key={r} className="px-3 py-2.5 text-center">
                          <Mark yes={rolePermissions[r].includes(p)} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
