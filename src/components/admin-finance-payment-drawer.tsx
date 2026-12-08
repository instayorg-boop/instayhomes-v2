// One payment, opened from Money in (?payment=<id>): a side panel on desktop, a tall bottom drawer
// on phones. Who paid, how, the promo code, the reference, and a refund button for people allowed.
import { Link } from "@tanstack/react-router";
import { AlertTriangle, CreditCard, Undo2, UserRound } from "@/components/admin-icons";
import { StatusPill } from "@/components/admin-ui";
import { DetailDrawer, press } from "@/components/admin-overlay";
import {
  CopyButton,
  Fact,
  Facts,
  quietLink,
  RoundIcon,
  Section,
} from "@/components/admin-finance-kit";
import { pillSoft, WhatsAppLink } from "@/components/admin-users-kit";
import { discountOf, money } from "@/lib/admin-finance";
import { planName } from "@/lib/admin-format";
import { useCan } from "@/lib/admin-team";
import { fmtDateTime, methodLabel, sourceLabel, useAdminDb, type Payment } from "@/lib/admin-users";
import { cn } from "@/lib/utils";

export const paymentStatus = (p: Payment) =>
  p.status === "succeeded" && p.refundedAt ? "refunded" : p.status;
export const paymentStatusLabel: Record<string, string> = {
  succeeded: "Paid",
  failed: "Failed",
  abandoned: "Didn't finish",
  refunded: "Refunded",
};

export function PaymentDrawer({
  paymentId,
  open,
  onOpenChange,
  onRefund,
}: {
  paymentId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onRefund: (paymentId: string) => void;
}) {
  const db = useAdminDb();
  const can = useCan();
  const p = paymentId ? db.payments.find((x) => x.id === paymentId) : undefined;
  if (!p) {
    return (
      <DetailDrawer
        open={open && Boolean(paymentId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this payment"
        icon={<RoundIcon icon={CreditCard} tone="bg-muted text-foreground/70" />}
      >
        <p className="text-sm text-muted-foreground">
          It may have been removed, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  const u = db.users.find((x) => x.id === p.userId);
  const status = paymentStatus(p);
  const canRefund = can("users.manage") && p.status === "succeeded" && !p.refundedAt;
  const discount = discountOf(p);

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={`${money(p.amount, p.currency)} for ${planName(p.plan)}`}
      description={`${u?.name ?? "Unknown person"} · ${fmtDateTime(p.createdAt)}`}
    >
      <div className="space-y-7">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <StatusPill status={status} label={paymentStatusLabel[status] ?? status} />
            <StatusPill status={p.channel} label={p.channel === "manual" ? "Manual" : "Online"} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {u && (
              <Link
                to="/admin/users"
                search={{ user: u.id }}
                className={cn(pillSoft, "flex-1 md:flex-none")}
              >
                <UserRound className="size-4" aria-hidden /> Open {u.name.split(" ")[0]}
              </Link>
            )}
            {u && <WhatsAppLink phone={u.phone} className="flex-1 md:flex-none" />}
            {canRefund && (
              <button
                type="button"
                onClick={() => onRefund(p.id)}
                className={cn(
                  "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-destructive/10 px-4 text-sm font-semibold text-destructive hover:bg-destructive/15 md:h-9 md:flex-none",
                  press,
                )}
              >
                <Undo2 className="size-4" aria-hidden /> Refund
              </button>
            )}
          </div>
        </div>

        {p.status !== "succeeded" && (
          <div className="flex items-start gap-3 rounded-3xl bg-red-50 p-5 dark:bg-red-500/10">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-foreground/70" aria-hidden />
            <div className="text-sm">
              <p className="font-semibold">
                {p.status === "abandoned"
                  ? "They didn't finish paying"
                  : "This payment didn't go through"}
              </p>
              <p className="mt-1 text-foreground/80">
                {p.failureReason ?? "The payment provider gave no reason."} No money was taken.
              </p>
            </div>
          </div>
        )}
        {p.refundedAt && (
          <div className="flex items-start gap-3 rounded-3xl bg-muted/70 p-5">
            <Undo2 className="mt-0.5 size-5 shrink-0 text-foreground/70" aria-hidden />
            <div className="text-sm">
              <p className="font-semibold">Refunded {fmtDateTime(p.refundedAt)}</p>
              <p className="mt-1 text-foreground/80">
                {[p.refundedBy && `By ${p.refundedBy}`, p.refundReason]
                  .filter(Boolean)
                  .join(": ") || "No reason given."}
              </p>
            </div>
          </div>
        )}

        <Section title="Details">
          <Facts>
            <Fact label="Person">
              {u ? (
                <Link to="/admin/users" search={{ user: u.id }} className={quietLink}>
                  {u.name}
                </Link>
              ) : (
                <span className="text-muted-foreground">Unknown</span>
              )}
              {u && <span className="block text-muted-foreground tabular-nums">{u.phone}</span>}
            </Fact>
            <Fact label="Plan">{planName(p.plan)}</Fact>
            <Fact label="Amount">
              <span className="font-semibold tabular-nums">{money(p.amount, p.currency)}</span>{" "}
              <span className="text-muted-foreground">
                {p.currency === "ZMW" ? "Kwacha" : "US dollars"}
              </span>
            </Fact>
            <Fact label="Paid with">
              {methodLabel[p.method]} · {p.channel === "manual" ? "recorded by hand" : "online"}
            </Fact>
            {p.recordedBy && <Fact label="Recorded by">{p.recordedBy}</Fact>}
            <Fact label="Promo code">
              {p.promoCode ? (
                <>
                  <Link
                    to="/admin/promos"
                    search={{ code: p.promoCode }}
                    className={cn(quietLink, "font-mono")}
                  >
                    {p.promoCode}
                  </Link>
                  {discount > 0 && (
                    <span className="text-muted-foreground">
                      {" "}
                      · {money(discount, p.currency)} off
                    </span>
                  )}
                </>
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
            </Fact>
            <Fact label="Came from">
              {u ? (
                <Link to="/admin/traffic" search={{ source: u.source }} className={quietLink}>
                  {sourceLabel[u.source]}
                </Link>
              ) : (
                "—"
              )}
            </Fact>
          </Facts>
        </Section>

        <Section title="Reference">
          <div className="flex items-center gap-2 rounded-2xl bg-muted px-4 py-2">
            <span className="min-w-0 flex-1 break-all font-mono text-sm">
              {p.reference ?? p.id}
            </span>
            <CopyButton text={p.reference ?? p.id} label="Copy reference" what="Reference" />
          </div>
          <p className="mt-2 text-[13px] text-muted-foreground">
            {p.reference
              ? "The provider's or mobile money transaction ID."
              : "No provider reference, so this is our payment ID."}
          </p>
        </Section>
      </div>
    </DetailDrawer>
  );
}
