import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Phone, Users } from "@/components/admin-icons";
import {
  adminHead,
  buttonCls,
  cardCls,
  EmptyState,
  PageHeader,
  TableCard,
  Td,
  Th,
  THead,
  trCls,
} from "@/components/admin-ui";
import { LaunchSmsComposer } from "@/components/admin-launch-sms";
import { useCan } from "@/lib/admin-team";
import { fetchLaunchSignupsFn } from "@/lib/db/launch-signups";

export const Route = createFileRoute("/admin/launch-signups/")({
  head: () => adminHead("Launch sign-ups", "People who asked for a message when browsing opens."),
  component: LaunchSignups,
});

const queryKey = ["admin", "launch-signups"] as const;

function LaunchSignups() {
  const can = useCan();
  const query = useQuery({
    queryKey,
    queryFn: () => fetchLaunchSignupsFn(),
    staleTime: 30_000,
  });

  return (
    <>
      <PageHeader
        title="Launch sign-ups"
        sub="People who opted in to one message when browsing opens."
        meta={
          query.data ? (
            <span className="rounded-full border bg-background px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
              {query.data.length}
            </span>
          ) : undefined
        }
      />
      {can("users.manage") && query.data && query.data.length > 0 && <LaunchSmsComposer />}
      {query.isPending ? (
        <div className={`${cardCls} p-5 text-sm text-muted-foreground`} role="status">
          Loading sign-ups…
        </div>
      ) : query.isError ? (
        <div className={`${cardCls} p-5 text-center`}>
          <p className="text-sm text-destructive" role="alert">
            We couldn’t load the launch sign-ups.
          </p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className={`${buttonCls("outline", "sm")} mt-3`}
          >
            Try again
          </button>
        </div>
      ) : query.data.length === 0 ? (
        <div className={cardCls}>
          <EmptyState icon={Users} title="No sign-ups yet">
            Phone numbers will appear here after someone opts in on the opening page.
          </EmptyState>
        </div>
      ) : (
        <TableCard minWidth={560} label="Launch sign-ups">
          <table className="w-full border-separate border-spacing-0 text-left">
            <THead>
              <tr>
                <Th>Phone number</Th>
                <Th>Signed up</Th>
                <Th className="text-right">Contact</Th>
              </tr>
            </THead>
            <tbody>
              {query.data.map((signup) => {
                const digits = signup.phone.replace(/\D/g, "");
                return (
                  <tr key={signup.id} className={trCls}>
                    <Td className="font-medium tabular-nums">{signup.phone}</Td>
                    <Td className="text-muted-foreground">
                      {new Intl.DateTimeFormat("en-ZM", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Africa/Lusaka",
                      }).format(new Date(signup.created_at))}
                    </Td>
                    <Td className="text-right">
                      <a
                        href={`https://wa.me/${digits}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Message ${signup.phone} on WhatsApp`}
                        className={buttonCls("outline", "sm")}
                      >
                        <Phone className="size-3.5" aria-hidden />
                        WhatsApp
                      </a>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableCard>
      )}
    </>
  );
}
