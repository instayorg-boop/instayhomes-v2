// One landlord, opened from the Landlords list in a drawer (side panel on desktop, tall bottom drawer
// on phones): how to reach them, what we've checked, their listings, notes and the team's changes.
import {
  AlertCircle,
  Ban,
  BadgeCheck,
  Check,
  Copy,
  Eye,
  KeyRound,
  Mail,
  MoreHorizontal,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
  UserRoundPen,
  X,
} from "@/components/admin-icons";
import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  DefinitionList,
  noteCls,
  Row,
  rowLinkCls,
  StatusPill,
  textareaCls,
} from "@/components/admin-ui";
import { DetailDrawer } from "@/components/admin-overlay";
import { ChangeFeed, NextBox, RoundIcon, Section, stop } from "@/components/admin-listings-kit";
import type { LandlordTask } from "@/components/admin-landlords-tasks";
import { MenuItem } from "@/components/admin-users-drawer";
import { iconPill, pillInk, pillSoft, ring, WhatsAppLink } from "@/components/admin-users-kit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import {
  addLandlordNote,
  checkLabel,
  landlordById,
  useLandlordDb,
  verificationLabel,
  verificationMissing,
  verificationTone,
  type Landlord,
  type VerificationChecks,
} from "@/lib/admin-landlords";
import {
  listingsOfLandlord,
  statusLabel,
  totalAvailable,
  useListingDb,
} from "@/lib/admin-listings";
import { useCan } from "@/lib/admin-team";
import {
  fmtDate,
  fmtShortDate,
  fmtShortDateTime,
  studentsWhoContacted,
  telUrl,
  useAdminDb,
} from "@/lib/admin-users";
import { cn } from "@/lib/utils";

/** The landlord's status as one flat badge. */
export function LandlordPill({
  l,
  className,
}: {
  l: Pick<Landlord, "active" | "verification">;
  className?: string;
}) {
  return l.active ? (
    <StatusPill
      status={verificationTone[l.verification]}
      label={verificationLabel[l.verification]}
      {...(className ? { className } : {})}
    />
  ) : (
    <StatusPill status="ended" label="Deactivated" {...(className ? { className } : {})} />
  );
}

export function LandlordDrawer({
  landlordId,
  open,
  onOpenChange,
  onTask,
}: {
  landlordId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: LandlordTask) => void;
}) {
  const db = useLandlordDb();
  const l = landlordId ? landlordById(db, landlordId) : null;
  if (!l) {
    return (
      <DetailDrawer
        open={open && Boolean(landlordId)}
        onOpenChange={onOpenChange}
        title="We couldn't find this landlord"
        icon={<RoundIcon icon={KeyRound} tone="bg-subtle text-muted-foreground" />}
      >
        <p className="text-sm text-muted-foreground">
          They may have been removed, or the link is wrong.
        </p>
      </DetailDrawer>
    );
  }
  return (
    <LandlordDetails key={l.id} l={l} open={open} onOpenChange={onOpenChange} onTask={onTask} />
  );
}

/** The "⋯" menu for a landlord: in rows, cards and the drawer. */
export function LandlordMenu({
  l,
  onOpen,
  onTask,
  className,
}: {
  l: Landlord;
  onOpen?: () => void;
  onTask: (t: LandlordTask) => void;
  className?: string;
}) {
  const can = useCan();
  const edit = can("landlords");
  const copy = (text: string, what: string) => {
    void navigator.clipboard?.writeText(text).then(
      () => toast.success(`${what} copied`),
      () => toast.error("Couldn't copy"),
    );
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onClick={stop}
        onKeyDown={stop}
        aria-label={`More for ${l.name}`}
        className={cn(iconPill, className)}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-60 rounded-xl p-1.5 shadow-lg"
        onClick={stop}
      >
        {onOpen && (
          <MenuItem icon={Eye} onSelect={onOpen}>
            Open details
          </MenuItem>
        )}
        {edit && l.active && (
          <MenuItem icon={BadgeCheck} onSelect={() => onTask({ kind: "verify", id: l.id })}>
            Update checks
          </MenuItem>
        )}
        {edit && (
          <MenuItem icon={UserRoundPen} onSelect={() => onTask({ kind: "edit", id: l.id })}>
            Edit contact details
          </MenuItem>
        )}
        {l.phone && (
          <MenuItem
            icon={Phone}
            onSelect={() => {
              window.location.href = telUrl(l.phone);
            }}
          >
            Call {l.phone}
          </MenuItem>
        )}
        {l.phone && (
          <MenuItem icon={Copy} onSelect={() => copy(l.phone, "Phone number")}>
            Copy phone number
          </MenuItem>
        )}
        {l.email && (
          <MenuItem
            icon={Mail}
            onSelect={() => {
              window.location.href = `mailto:${l.email}`;
            }}
          >
            Send an email
          </MenuItem>
        )}
        {edit && (
          <>
            <DropdownMenuSeparator />
            {l.active ? (
              <MenuItem icon={Ban} danger onSelect={() => onTask({ kind: "active", id: l.id })}>
                Deactivate
              </MenuItem>
            ) : (
              <MenuItem icon={RotateCcw} onSelect={() => onTask({ kind: "active", id: l.id })}>
                Reactivate
              </MenuItem>
            )}
            <MenuItem
              icon={Trash2}
              danger
              onSelect={() => onTask({ kind: "delete", id: l.id, name: l.name })}
            >
              Delete landlord…
            </MenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LandlordDetails({
  l,
  open,
  onOpenChange,
  onTask,
}: {
  l: Landlord;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onTask: (t: LandlordTask) => void;
}) {
  const db = useLandlordDb();
  const listings = listingsOfLandlord(useListingDb(), l.id);
  const log = useAuditLog();
  const can = useCan();
  const edit = can("landlords");
  const seesUsers = can("users.view");
  const users = useAdminDb();
  const contacted = studentsWhoContacted(
    users,
    listings.map((x) => x.id),
  );
  const notes = db.notes
    .filter((n) => n.landlordId === l.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const sub = [l.phone, `Added ${fmtShortDate(l.createdAt)}`].filter(Boolean).join(" · ");
  const missing = verificationMissing(l.checks);

  return (
    <DetailDrawer open={open} onOpenChange={onOpenChange} title={l.name} description={sub}>
      <div className="space-y-5">
        <div className="space-y-4">
          <LandlordPill l={l} />
          <div className="flex flex-wrap items-center gap-2">
            {l.whatsapp && (
              <WhatsAppLink
                phone={l.whatsapp}
                text={`Hi ${l.name.split(" ")[0]}, it's the Instay Homes team.`}
                className="flex-1 md:flex-none"
              />
            )}
            {l.phone && (
              <a href={telUrl(l.phone)} className={cn(pillSoft, "flex-1 md:flex-none")}>
                <Phone className="size-4" aria-hidden /> Call
              </a>
            )}
            <LandlordMenu l={l} onTask={onTask} className="border" />
          </div>

          {/* What needs doing */}
          {!l.active ? (
            <NextBox
              tone="plain"
              icon={Ban}
              title={`Deactivated${l.deactivatedAt ? ` on ${fmtDate(l.deactivatedAt)}` : ""}`}
              actions={
                edit && (
                  <button
                    type="button"
                    onClick={() => onTask({ kind: "active", id: l.id })}
                    className={pillInk}
                  >
                    <RotateCcw className="size-4" aria-hidden /> Reactivate
                  </button>
                )
              }
            >
              {l.deactivatedReason}
            </NextBox>
          ) : l.verification !== "verified" ? (
            <NextBox
              tone="warn"
              icon={AlertCircle}
              title={l.verification === "pending" ? "Checks in progress" : "Not verified yet"}
              actions={
                edit && (
                  <button
                    type="button"
                    onClick={() => onTask({ kind: "verify", id: l.id })}
                    className={pillInk}
                  >
                    <BadgeCheck className="size-4" aria-hidden /> Update checks
                  </button>
                )
              }
            >
              {missing.length ? (
                <>
                  Still to check: {missing.join(", ").toLowerCase()}. Their listings show without
                  the Verified landlord badge until then.
                </>
              ) : (
                "Everything needed is ticked. Mark them as verified to show the badge."
              )}
            </NextBox>
          ) : null}
        </div>

        <Section
          title="Checks"
          action={
            edit &&
            l.active &&
            l.verification === "verified" && (
              <button
                type="button"
                onClick={() => onTask({ kind: "verify", id: l.id })}
                className={pillSoft}
              >
                Update
              </button>
            )
          }
        >
          <ul className="space-y-2 text-sm">
            {(Object.keys(checkLabel) as (keyof VerificationChecks)[]).map((k) => (
              <li key={k} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full",
                    l.checks[k] ? "bg-success/10 text-success" : "bg-subtle text-muted-foreground",
                  )}
                >
                  {l.checks[k] ? (
                    <Check className="size-3" weight="bold" />
                  ) : (
                    <X className="size-3" weight="bold" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  {checkLabel[k]}
                  <span className="sr-only">{l.checks[k] ? ": done" : ": not done"}</span>
                </span>
                {k === "visited" && (
                  <span className="text-[13px] text-muted-foreground">Optional</span>
                )}
              </li>
            ))}
          </ul>
          {l.verifiedAt && (
            <p className="mt-3 text-[13px] text-muted-foreground">
              Verified {fmtDate(l.verifiedAt)}
              {l.verifiedBy ? ` by ${l.verifiedBy}` : ""}.
            </p>
          )}
        </Section>

        <Section
          title={`Listings (${listings.length})`}
          action={
            can("listings") && (
              <Link to="/admin/listings" search={{ add: true }} className={pillSoft}>
                <Plus className="size-4" aria-hidden /> Add listing
              </Link>
            )
          }
        >
          {seesUsers && contacted > 0 && (
            <p className="mb-3 text-sm text-muted-foreground">
              <span className="font-medium tabular-nums text-foreground">{contacted}</span>{" "}
              {contacted === 1 ? "student has" : "students have"} contacted this landlord from the
              website.
            </p>
          )}
          {listings.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Homes this landlord lets will show here.
            </p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-2xl border">
              {listings.map((x) => (
                <li key={x.id}>
                  <Link to="/admin/listings" search={{ listing: x.id }} className={rowLinkCls}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{x.title}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {x.area}, {x.city} · {totalAvailable(x)} free
                        {seesUsers &&
                          studentsWhoContacted(users, [x.id]) > 0 &&
                          ` · ${studentsWhoContacted(users, [x.id])} contacted`}
                      </span>
                    </span>
                    <StatusPill status={x.status} label={statusLabel[x.status]} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Contact">
          <DefinitionList>
            <Row label="Phone">
              {l.phone ? (
                <a
                  href={telUrl(l.phone)}
                  className={cn("rounded-sm tabular-nums underline-offset-4 hover:underline", ring)}
                >
                  {l.phone}
                </a>
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
            </Row>
            <Row label="WhatsApp">
              {l.whatsapp ? (
                <span className="tabular-nums">{l.whatsapp}</span>
              ) : (
                <span className="text-muted-foreground">Calls only</span>
              )}
            </Row>
            <Row label="Email">
              {l.email ? (
                <a
                  href={`mailto:${l.email}`}
                  className={cn("break-all rounded-sm underline-offset-4 hover:underline", ring)}
                >
                  {l.email}
                </a>
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
            </Row>
          </DefinitionList>
        </Section>

        <Section title="Notes">
          {edit && <NoteComposer id={l.id} />}
          {notes.length === 0 ? (
            <p className={cn("text-sm text-muted-foreground", edit && "mt-3")}>No notes yet.</p>
          ) : (
            <ol className={cn("space-y-2", edit && "mt-4")}>
              {notes.map((n) => (
                <li key={n.id} className={noteCls}>
                  <p className="whitespace-pre-wrap text-pretty text-sm text-foreground">
                    {n.body}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {n.by} · {fmtShortDateTime(n.at)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <Section title="Changes by the team">
          <ChangeFeed
            entries={entriesFor(log, "landlords", l.id)}
            empty="Nobody on the team has changed anything for this landlord yet."
          />
        </Section>
      </div>
    </DetailDrawer>
  );
}

function NoteComposer({ id }: { id: string }) {
  const [body, setBody] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    addLandlordNote(id, body);
    setBody("");
    toast.success("Note added");
  };
  return (
    <form onSubmit={submit}>
      <label htmlFor={`ll-note-${id}`} className="sr-only">
        New note
      </label>
      <textarea
        id={`ll-note-${id}`}
        rows={2}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Add a note for the team, e.g. Prefers WhatsApp in the evenings"
        className={cn(textareaCls, "min-h-16")}
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">Only the team sees notes.</span>
        <button type="submit" disabled={!body.trim()} className={pillSoft}>
          Add note
        </button>
      </div>
    </form>
  );
}
