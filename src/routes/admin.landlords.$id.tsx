import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Ban, Building2, History, MessageCircle, Phone, StickyNote, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, BackLink, CellStack, cardCls, DefinitionList, DetailLayout, EmptyState, Feed, FeedItem, Field, focusRing,
  Notice, PageHeader, Panel, Row, StatusPill, textLink, Td, Th, THead, Toolbar, Tr,
} from "@/components/admin-ui";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  addLandlordNote, checkLabel, createLandlord, landlordById, setLandlordActive, setVerification, updateLandlord, useLandlordDb,
  verificationLabel, verificationMissing, verificationTone, type Landlord, type LandlordInput, type Verification, type VerificationChecks,
} from "@/lib/admin-landlords";
import { hideListingsOfLandlord, listingsOfLandlord, statusLabel, totalAvailable, useListingDb } from "@/lib/admin-listings";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { fmtDate, fmtDateTime } from "@/lib/admin-users";
import { useCan } from "@/lib/admin-team";

export const Route = createFileRoute("/admin/landlords/$id")({
  head: () => adminHead("Landlord", "A landlord's details, verification, listings and notes."),
  component: LandlordPage,
});

function LandlordPage() {
  const { id } = Route.useParams();
  const db = useLandlordDb();
  const listingDb = useListingDb();
  const auditLog = useAuditLog();
  const can = useCan();
  const [toggling, setToggling] = useState(false);
  const back = <BackLink to="/admin/landlords">All landlords</BackLink>;

  if (id === "new") {
    return (
      <>
        <PageHeader eyebrow={back} title="Add a landlord" sub="Then record what you've checked." />
        <Panel title="Contact details" className="max-w-xl"><DetailsForm /></Panel>
      </>
    );
  }
  const l = landlordById(db, id);
  if (!l) {
    return (
      <div className={cardCls}>
        <EmptyState icon={UserRound} title="We couldn't find this landlord" action={<Link to="/admin/landlords" className={textLink}>Back to landlords</Link>}>
          They may have been removed, or the link is wrong.
        </EmptyState>
      </div>
    );
  }
  const edit = can("landlords");
  const listings = listingsOfLandlord(listingDb, l.id);
  const notes = db.notes.filter((n) => n.landlordId === l.id).sort((a, b) => b.at.localeCompare(a.at));
  const history = entriesFor(auditLog, "landlords", l.id);

  return (
    <>
      <PageHeader
        eyebrow={back}
        title={l.name}
        meta={l.active ? <StatusPill status={verificationTone[l.verification]} label={verificationLabel[l.verification]} /> : <StatusPill status="ended" label="Deactivated" />}
        sub={`Added ${fmtDate(l.createdAt)} · updated ${fmtDateTime(l.updatedAt)}`}
        action={edit && (
          <Toolbar>
            <ActionButton variant={l.active ? "outline" : "default"} onClick={() => setToggling(true)}>{l.active ? "Deactivate" : "Reactivate"}</ActionButton>
          </Toolbar>
        )}
      />

      {!l.active && (
        <Notice tone="danger" icon={Ban} title={<>Deactivated {l.deactivatedAt && fmtDate(l.deactivatedAt)}</>}>
          {l.deactivatedReason}
        </Notice>
      )}

      <DetailLayout
        className={cn(!l.active && "mt-6")}
        aside={
          <>
            <Panel title="Contact">
              <DefinitionList>
                <Row label="Phone">
                  {l.phone
                    ? <a href={`tel:${l.phone.replace(/\s/g, "")}`} className={`${textLink} inline-flex items-center gap-1 font-normal`}><Phone className="size-3.5" aria-hidden />{l.phone}</a>
                    : <span className="text-muted-foreground">None</span>}
                </Row>
                <Row label="WhatsApp">
                  {l.whatsapp
                    ? <a href={`https://wa.me/${l.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className={`${textLink} inline-flex items-center gap-1 text-emerald-700! dark:text-emerald-400!`}><MessageCircle className="size-3.5" aria-hidden />{l.whatsapp}</a>
                    : <span className="text-muted-foreground">Calls only</span>}
                </Row>
                <Row label="Email">
                  {l.email ? <a href={`mailto:${l.email}`} className={`${textLink} break-all font-normal`}>{l.email}</a> : <span className="text-muted-foreground">None</span>}
                </Row>
              </DefinitionList>
              {edit && <div className="mt-5 border-t pt-5"><DetailsForm key={l.updatedAt} l={l} /></div>}
            </Panel>
            <Panel title="Notes" description="Only the team sees these.">
              {edit && <NoteForm id={l.id} />}
              {notes.length === 0 ? (
                edit ? <p className="mt-3 text-sm text-muted-foreground">No notes.</p> : <EmptyState icon={StickyNote} title="No notes" className="py-6" />
              ) : (
                <Feed className={cn(edit && "mt-4 border-t pt-4")}>
                  {notes.map((n) => (
                    <FeedItem key={n.id} meta={`${n.by} · ${fmtDateTime(n.at)}`}>
                      <p className="whitespace-pre-wrap">{n.body}</p>
                    </FeedItem>
                  ))}
                </Feed>
              )}
            </Panel>
          </>
        }
      >
        <Panel title="Verification" action={<StatusPill status={verificationTone[l.verification]} label={verificationLabel[l.verification]} />}>
          <VerificationForm key={l.updatedAt} l={l} readOnly={!edit} />
        </Panel>

        <Panel
          title={`Listings (${listings.length})`}
          flush
          action={can("listings") && <ActionButton size="sm" variant="outline" asChild><Link to="/admin/listings/new">Add listing</Link></ActionButton>}
        >
          {listings.length === 0 ? (
            <EmptyState icon={Building2} title="No listings yet">Homes this landlord lets will show here.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm" aria-label="Listings">
                <THead><Th>Home</Th><Th>Status</Th><Th align="right">Rooms free</Th><Th>Updated</Th></THead>
                <tbody>
                  {listings.map((x) => (
                    <Tr key={x.id}>
                      <Td>
                        <CellStack
                          primary={<Link to="/admin/listings/$id" params={{ id: x.id }} className={cn("rounded-sm hover:underline underline-offset-4", focusRing)}>{x.title}</Link>}
                          secondary={`${x.area}, ${x.city}`}
                        />
                      </Td>
                      <Td><StatusPill status={x.status} label={statusLabel[x.status]} /></Td>
                      <Td align="right">{totalAvailable(x)}</Td>
                      <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{fmtDate(x.updatedAt)}</Td>
                    </Tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Changes by the team">
          {history.length === 0 ? (
            <EmptyState icon={History} title="No changes yet" className="py-6">Nobody on the team has changed anything for this landlord yet.</EmptyState>
          ) : (
            <Feed>
              {history.map((e) => (
                <FeedItem key={e.id} meta={`${e.by} · ${fmtDateTime(e.at)}`}>
                  <p>{e.summary}</p>
                  {e.reason && <p className="text-muted-foreground">Reason: {e.reason}</p>}
                </FeedItem>
              ))}
            </Feed>
          )}
        </Panel>
      </DetailLayout>

      {toggling && <ActiveDialog l={l} liveCount={listings.filter((x) => x.status === "live").length} onClose={() => setToggling(false)} />}
    </>
  );
}

/** Create (no `l`) or edit a landlord's contact details. */
function DetailsForm({ l }: { l?: Landlord }) {
  const navigate = useNavigate();
  const [v, setV] = useState<LandlordInput>({ name: l?.name ?? "", phone: l?.phone ?? "", whatsapp: l?.whatsapp ?? "", email: l?.email ?? "" });
  const [sameAsPhone, setSameAsPhone] = useState(!l || (!!l.whatsapp && l.whatsapp === l.phone));
  const input = { ...v, whatsapp: sameAsPhone ? v.phone : v.whatsapp };
  const ok = input.name.trim() && input.phone.trim();
  const dirty = !l || (Object.keys(input) as (keyof LandlordInput)[]).some((k) => input[k].trim() !== l[k]);
  const set = (k: keyof LandlordInput) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    if (!ok) return;
    if (l) { updateLandlord(l.id, input); toast.success("Saved"); return; }
    const id = createLandlord(input);
    toast.success(`Added ${input.name.trim()}`);
    navigate({ to: "/admin/landlords/$id", params: { id } });
  };
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Field label="Full name" id="l-name"><Input id="l-name" value={v.name} onChange={set("name")} required className="h-10" /></Field>
      <Field label="Phone for calls" id="l-phone"><Input id="l-phone" type="tel" value={v.phone} onChange={set("phone")} placeholder="+260 97..." required className="h-10" /></Field>
      <label className="flex items-center gap-2 text-sm text-foreground"><Checkbox checked={sameAsPhone} onCheckedChange={(c) => setSameAsPhone(c === true)} /> WhatsApp on the same number</label>
      {!sameAsPhone && (
        <Field label="WhatsApp (leave empty for calls only)" id="l-wa"><Input id="l-wa" type="tel" value={v.whatsapp} onChange={set("whatsapp")} className="h-10" /></Field>
      )}
      <Field label="Email (optional)" id="l-email"><Input id="l-email" type="email" value={v.email} onChange={set("email")} className="h-10" /></Field>
      <div className={cn("flex", l && "justify-end")}>
        <ActionButton type="submit" variant={l ? "outline" : "default"} disabled={!ok || !dirty}>{l ? "Save contact details" : "Add landlord"}</ActionButton>
      </div>
    </form>
  );
}

function VerificationForm({ l, readOnly }: { l: Landlord; readOnly: boolean }) {
  const [checks, setChecks] = useState<VerificationChecks>(l.checks);
  const [status, setStatus] = useState<Verification>(l.verification);
  const [reason, setReason] = useState("");
  const missing = status === "verified" ? verificationMissing(checks) : [];
  const dirty = status !== l.verification || JSON.stringify(checks) !== JSON.stringify(l.checks);
  const save = () => {
    const problems = setVerification(l.id, status, checks, reason.trim() || null);
    if (problems.length) toast.error(`Can't mark as verified yet: ${problems.join(", ")}`);
    else toast.success("Verification saved");
  };
  return (
    <div className="space-y-5">
      <p className="text-sm text-pretty text-muted-foreground">
        The site shows "Verified landlord" with a blue tick, and tells students we checked the landlord's NRC and proof they own or manage the home.
        Both must be ticked before you can mark them verified.
      </p>
      <div className="rounded-lg bg-muted/50 p-1.5">
        {(Object.keys(checkLabel) as (keyof VerificationChecks)[]).map((k) => (
          <label key={k} className={cn("flex items-center gap-3 rounded-md px-2.5 py-2 text-sm text-foreground", !readOnly && "hover:bg-background")}>
            <Checkbox disabled={readOnly} checked={checks[k]} onCheckedChange={(c) => setChecks((p) => ({ ...p, [k]: c === true }))} />
            <span className="min-w-0 flex-1">{checkLabel[k]}</span>
            {k === "visited" && <span className="text-xs text-muted-foreground">Optional</span>}
          </label>
        ))}
      </div>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-foreground" aria-hidden>Status</p>
        <div className="flex flex-wrap gap-1 rounded-lg border bg-muted/50 p-1" role="radiogroup" aria-label="Verification status">
          {(Object.keys(verificationLabel) as Verification[]).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={status === s}
              disabled={readOnly}
              onClick={() => setStatus(s)}
              className={cn(
                "h-8 flex-1 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed",
                focusRing,
                status === s ? "bg-background text-foreground shadow-xs ring-1 ring-foreground/10" : "text-muted-foreground hover:text-foreground disabled:hover:text-muted-foreground",
              )}
            >
              {verificationLabel[s]}
            </button>
          ))}
        </div>
      </div>
      {missing.length > 0 && <Notice tone="danger" icon={AlertTriangle} className="p-3">Still to check: {missing.join(", ")}.</Notice>}
      {l.verifiedAt && <p className="text-xs text-muted-foreground">Verified {fmtDate(l.verifiedAt)}{l.verifiedBy ? ` by ${l.verifiedBy}` : ""}.</p>}
      {!readOnly && dirty && (
        <div className="space-y-4 border-t pt-4">
          <Field label="Note for the log (optional)" id="v-reason">
            <Input id="v-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Saw the title deed at the house" className="h-10" />
          </Field>
          <div className="flex justify-end">
            <ActionButton onClick={save} disabled={missing.length > 0}>Save verification</ActionButton>
          </div>
        </div>
      )}
    </div>
  );
}

function NoteForm({ id }: { id: string }) {
  const [body, setBody] = useState("");
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (!body.trim()) return; addLandlordNote(id, body); setBody(""); toast.success("Note added"); }}>
      <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Only the team sees notes" aria-label="New note" />
      <div className="flex justify-end">
        <ActionButton type="submit" size="sm" variant="outline" disabled={!body.trim()}>Add note</ActionButton>
      </div>
    </form>
  );
}

function ActiveDialog({ l, liveCount, onClose }: { l: Landlord; liveCount: number; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [hide, setHide] = useState(true);
  const deactivating = l.active;
  const confirm = () => {
    setLandlordActive(l.id, !deactivating, reason.trim());
    const n = deactivating && hide ? hideListingsOfLandlord(l.id, reason.trim()) : 0;
    toast.success(deactivating ? `Deactivated ${l.name}${n ? ` and hid ${n} listing${n === 1 ? "" : "s"}` : ""}` : `Reactivated ${l.name}`);
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{deactivating ? `Deactivate ${l.name}?` : `Reactivate ${l.name}?`}</DialogTitle>
          <DialogDescription>
            {deactivating ? "They stay on record with their listings and history. You can reactivate them later." : "Their hidden listings stay hidden until you put them live again."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {deactivating && liveCount > 0 && (
            <label className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-foreground">
              <Checkbox checked={hide} onCheckedChange={(c) => setHide(c === true)} /> Also hide their {liveCount} live listing{liveCount === 1 ? "" : "s"}
            </label>
          )}
          <Field label="Reason" id="a-reason">
            <Textarea id="a-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={deactivating ? "e.g. Sold the house" : "e.g. Letting again from January"} />
          </Field>
        </div>
        <DialogFooter className="gap-2 border-t pt-4">
          <ActionButton variant="outline" onClick={onClose}>Cancel</ActionButton>
          <ActionButton variant={deactivating ? "destructive" : "default"} disabled={!reason.trim()} onClick={confirm}>{deactivating ? "Deactivate" : "Reactivate"}</ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
