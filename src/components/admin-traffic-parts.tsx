// Traffic sources: one source in a drawer (?source=instagram), the "build a tracked link" window
// (landscape on desktop: the form beside a preview) and the remove-link window.
import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDownLeft, Compass, Link2, Trash2 } from "@/components/admin-icons";
import { toast } from "sonner";
import {
  Feed,
  FeedItem,
  inputCls,
  MoneyPair,
  StatusPill,
  textareaCls,
} from "@/components/admin-ui";
import {
  dangerButton,
  DetailDrawer,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
} from "@/components/admin-overlay";
import {
  CopyButton,
  ErrorNote,
  KeyNumbers,
  MenuItem,
  miniList,
  quietLink,
  RoundIcon,
  RowMenu,
  Section,
} from "@/components/admin-finance-kit";
import { Label, OptionPills, pillInk, pillSoft } from "@/components/admin-users-kit";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { inRange, money, rangeLabel, useExpenses, type Range } from "@/lib/admin-finance";
import {
  addCampaign,
  campaignStats,
  SITE,
  costLabel,
  deleteCampaign,
  isSource,
  pct,
  slugify,
  sources,
  sourceStats,
  trackingLink,
  useCampaigns,
  validateCampaign,
  type Campaign,
} from "@/lib/admin-traffic";
import { useCan } from "@/lib/admin-team";
import {
  fmtDate,
  fmtDateTime,
  sourceLabel,
  statusLabel,
  useAdminDb,
  userStatus,
  type Source,
} from "@/lib/admin-users";
import { cn } from "@/lib/utils";

/* ── Drawer ── */

export function SourceDrawer({
  sourceId,
  range,
  open,
  onOpenChange,
  onBuildLink,
  onRemoveLink,
}: {
  sourceId: string | null;
  range: Range;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onBuildLink: (source: Source) => void;
  onRemoveLink: (c: Campaign) => void;
}) {
  const db = useAdminDb();
  const expenses = useExpenses();
  const campaigns = useCampaigns();
  const log = useAuditLog();
  const can = useCan();
  if (!sourceId || !isSource(sourceId)) {
    return (
      <DetailDrawer
        open={open && Boolean(sourceId)}
        onOpenChange={onOpenChange}
        title="Unknown traffic source"
        icon={<RoundIcon icon={Compass} tone="bg-subtle text-muted-foreground" />}
      >
        <p className="text-sm text-muted-foreground">The link may be wrong.</p>
      </DetailDrawer>
    );
  }
  const id = sourceId;
  const s = sourceStats(db, expenses, range).find((r) => r.key === id)!;
  const rows = campaignStats(db, expenses, campaigns, id, range);
  const links = campaigns.filter((c) => c.source === id);
  const people = db.users
    .filter((u) => u.source === id && inRange(u.signedUpAt, range))
    .sort((a, b) => b.signedUpAt.localeCompare(a.signedUpAt));
  const showRevenue = can("finance.revenue");
  const showSpend = can("finance.expenses");
  const history = entriesFor(log, "traffic", id);

  return (
    <DetailDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={sourceLabel[id]}
      description={`People who said they came from here · ${rangeLabel(range)}`}
    >
      <div className="divide-y *:py-4 *:first:pt-0 *:last:pb-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onBuildLink(id)}
            className={cn(pillInk, "flex-1 md:flex-none")}
          >
            <Link2 className="size-4" aria-hidden /> Build a tracked link
          </button>
          {showRevenue && (
            <Link
              to="/admin/finance/payments"
              search={{ source: id, from: range.from ?? undefined, to: range.to ?? undefined }}
              className={cn(pillSoft, "flex-1 md:flex-none")}
            >
              <ArrowDownLeft className="size-4" aria-hidden /> Their payments
            </Link>
          )}
        </div>

        <KeyNumbers
          compact
          items={[
            { label: "Sign-ups", value: s.signups },
            { label: "Paying", value: s.payers },
            { label: "Conversion", value: pct(s.conversion) },
            ...(showRevenue
              ? [
                  {
                    label: "Revenue",
                    value: (
                      <MoneyPair zmw={s.revenue.ZMW} usd={s.revenue.USD} empty={money(0, "ZMW")} />
                    ),
                  },
                ]
              : []),
            ...(showSpend
              ? [
                  {
                    label: "Ad spend",
                    value: (
                      <MoneyPair zmw={s.spend.ZMW} usd={s.spend.USD} empty={money(0, "ZMW")} />
                    ),
                  },
                  {
                    label: "Per subscriber",
                    value: <span className="text-[15px]">{costLabel(s)}</span>,
                  },
                ]
              : []),
          ]}
        />

        <Section title="Campaigns">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Campaigns show here once people arrive with one.
            </p>
          ) : (
            <ul className={miniList}>
              {rows.map((r) => (
                <li key={r.key} className="px-4 py-3 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={r.key ? "font-medium" : "text-muted-foreground"}>
                      {r.label}
                    </span>
                    {showRevenue && (
                      <MoneyPair
                        zmw={r.revenue.ZMW}
                        usd={r.revenue.USD}
                        empty={money(0, "ZMW")}
                        className="shrink-0 font-medium"
                      />
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    {r.signups} sign-up{r.signups === 1 ? "" : "s"} · {r.payers} paying ·{" "}
                    {pct(r.conversion)}
                    {showSpend && (r.spend.ZMW || r.spend.USD) ? (
                      <>
                        {" "}
                        · spent <MoneyPair zmw={r.spend.ZMW} usd={r.spend.USD} /> · {costLabel(r)}{" "}
                        each
                      </>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[13px] text-muted-foreground">
            A campaign is the detail people gave with their source. Spend counts when an expense in
            Money out uses the same name.
          </p>
        </Section>

        <Section title="Tracked links">
          {links.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No tracked links for {sourceLabel[id]} yet.
            </p>
          ) : (
            <ul className={miniList}>
              {links.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-2 pl-4 pr-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{c.name}</span>
                    <span className="block break-all font-mono text-xs text-muted-foreground">
                      {trackingLink(c.slug)}
                    </span>
                    <span className="block text-[13px] text-muted-foreground">
                      {visitsLabel(c.visits ?? 0)}
                    </span>
                  </span>
                  <CopyButton
                    text={trackingLink(c.slug)}
                    label={`Copy link for ${c.name}`}
                    what="Link"
                  />
                  <RowMenu label={`More for ${c.name}`}>
                    <MenuItem icon={Trash2} danger onSelect={() => onRemoveLink(c)}>
                      Remove link
                    </MenuItem>
                  </RowMenu>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[13px] text-muted-foreground">
            Visits count each phone or browser once. People who open a link and create an account
            within 30 days show under its campaign above.
          </p>
        </Section>

        <Section title="People">
          {people.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody in these dates.</p>
          ) : (
            <ul className={miniList}>
              {people.map((u) => {
                const st = userStatus(db, u.id);
                return (
                  <li
                    key={u.id}
                    className="flex items-start justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <span className="min-w-0">
                      <Link to="/admin/users" search={{ user: u.id }} className={quietLink}>
                        {u.name}
                      </Link>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {[u.sourceDetail, u.promoCode, `joined ${fmtDate(u.signedUpAt)}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <StatusPill
                      status={st.kind}
                      label={statusLabel[st.kind]}
                      className="shrink-0"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        {history.length > 0 && (
          <Section title="History">
            <Feed>
              {history.map((h) => (
                <FeedItem key={h.id} meta={`${h.by} · ${fmtDateTime(h.at)}`}>
                  <p className="text-pretty">{h.summary}</p>
                  {h.reason && (
                    <p className="text-[13px] text-muted-foreground">Reason: {h.reason}</p>
                  )}
                </FeedItem>
              ))}
            </Feed>
          </Section>
        )}
      </div>
    </DetailDrawer>
  );
}

/* ── Build a tracked link ── */

export function TrackedLinkModal({
  source: start,
  open,
  onOpenChange,
}: {
  source: Source;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const campaigns = useCampaigns();
  const [source, setSource] = useState<Source>(start);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const shown = touched ? slug : slugify(name);
  const formId = "tracked-link";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { source, name, slug: shown };
    const problem = validateCampaign(campaigns, input);
    if (problem) return setError(problem);
    const c = addCampaign(input);
    void navigator.clipboard?.writeText(trackingLink(c.slug)).catch(() => undefined);
    toast.success("Link made and copied");
    onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Build a tracked link"
      description="A link for one campaign, so you can see who came from it. Use the same name in Money out so its spend counts too."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form={formId} className={primaryButton}>
            Make and copy link
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={submit}
        noValidate
        className="grid gap-x-6 gap-y-4 md:grid-cols-[1.1fr_1fr]"
      >
        <div className="space-y-4">
          <OptionPills
            label="Where will you share it?"
            value={source}
            onChange={(s) => {
              setSource(s);
              setError("");
            }}
            options={sources.map((s) => ({ value: s, label: sourceLabel[s] }))}
          />
          <div>
            <Label htmlFor="tl-name">Campaign name</Label>
            <input
              id="tl-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              placeholder="e.g. Story ad, December"
              autoComplete="off"
              className={inputCls}
            />
          </div>
          <div>
            <Label htmlFor="tl-slug" hint="Lowercase, numbers and dashes">
              Link code
            </Label>
            <input
              id="tl-slug"
              value={shown}
              onChange={(e) => {
                setTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                setError("");
              }}
              placeholder="ig-dec"
              autoComplete="off"
              className={cn(inputCls, "font-mono")}
            />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="rounded-xl bg-subtle p-4">
            <p className="text-[13px] font-medium text-muted-foreground">Your link</p>
            <p className="mt-2 break-all font-mono text-sm font-medium">
              {shown ? trackingLink(shown) : `${SITE}/?src=…`}
            </p>
            <p className="mt-3 text-[13px] text-muted-foreground">
              People who arrive through it will show under{" "}
              <span className="font-medium text-foreground">{sourceLabel[source]}</span>
              {name.trim() ? (
                <>
                  , campaign <span className="font-medium text-foreground">{name.trim()}</span>
                </>
              ) : null}
              .
            </p>
          </div>
          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      </form>
    </ResponsiveModal>
  );
}

const visitsLabel = (n: number) => (n === 1 ? "1 visit" : `${n} visits`);

/* ── Remove a link ── */

export function RemoveLinkModal({
  campaign,
  open,
  onOpenChange,
}: {
  campaign: Campaign;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError("Add a reason. It goes in the log so the team knows why.");
    deleteCampaign(campaign.id, reason.trim());
    toast.success("Link removed");
    onOpenChange(false);
  };
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={`Remove ${campaign.name}?`}
      description="The link stops being listed. People who already came through it keep their campaign name."
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" form="remove-link" className={dangerButton}>
            Remove
          </button>
        </>
      }
    >
      <form id="remove-link" onSubmit={submit} noValidate>
        <Label htmlFor="rl-reason" hint="Goes in the log">
          Reason
        </Label>
        <textarea
          id="rl-reason"
          rows={3}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError("");
          }}
          placeholder="e.g. Campaign ended"
          className={textareaCls}
          aria-invalid={Boolean(error)}
        />
        {error && (
          <div className="mt-3">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}
      </form>
    </ResponsiveModal>
  );
}
