import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ExternalLink, GraduationCap, History, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  ActionButton, adminHead, BackLink, cardCls, DefinitionList, DetailLayout, EmptyState, Feed, FeedItem, Field, focusRing, Notice,
  PageHeader, Panel, Row, textLink, Td, Th, THead, Tr,
} from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  BIG_IMAGE_BYTES, campusesOf, createCampus, createUniversity, deleteCampus, googleMapsUrl, isValidLatLng, osmEmbedUrl,
  readFileAsDataUrl, updateCampus, updateUniversity, useUniversityDb, type AdminUniversity, type Campus,
} from "@/lib/admin-universities";
import { listingsUsingCampus, unlinkCampus, useListingDb } from "@/lib/admin-listings";
import { entriesFor, useAuditLog } from "@/lib/admin-audit";
import { fmtDate, fmtDateTime } from "@/lib/admin-users";
import { useCan } from "@/lib/admin-team";

export const Route = createFileRoute("/admin/universities/$id")({
  head: () => adminHead("University", "A university's details and its campuses."),
  component: UniversityPage,
});

function UniversityPage() {
  const { id } = Route.useParams();
  const db = useUniversityDb();
  const listingDb = useListingDb();
  const auditLog = useAuditLog();
  const can = useCan();
  const [campusDialog, setCampusDialog] = useState<null | "new" | Campus>(null);
  const [deleting, setDeleting] = useState<Campus | null>(null);
  const back = <BackLink to="/admin/universities">All universities</BackLink>;

  if (id === "new") {
    return (
      <>
        <PageHeader eyebrow={back} title="Add a university" sub="Then add its campuses." />
        <Panel title="Details" className="max-w-xl"><UniversityForm /></Panel>
      </>
    );
  }
  const u = db.universities.find((x) => x.id === id);
  if (!u) {
    return (
      <div className={cardCls}>
        <EmptyState icon={GraduationCap} title="We couldn't find this university" action={<Link to="/admin/universities" className={textLink}>Back to universities</Link>}>
          It may have been removed, or the link is wrong.
        </EmptyState>
      </div>
    );
  }
  const campuses = campusesOf(db, u.id);
  const history = entriesFor(auditLog, "universities", u.id);
  const edit = can("universities");

  return (
    <>
      <PageHeader
        eyebrow={back}
        leading={<Logo u={u} className="size-14" />}
        title={u.name}
        sub={`${u.short} · ${campuses.length} campus${campuses.length === 1 ? "" : "es"} · added ${fmtDate(u.createdAt)}, updated ${fmtDate(u.updatedAt)}`}
      />

      <DetailLayout
        aside={
          <Panel title="Details">
            {edit ? <UniversityForm key={u.updatedAt} u={u} /> : (
              <DefinitionList>
                <Row label="Full name">{u.name}</Row>
                <Row label="Short name">{u.short}</Row>
              </DefinitionList>
            )}
          </Panel>
        }
      >
        <Panel
          title="Campuses"
          description="Listings link to campuses, and distances are worked out from each campus's map location."
          flush
          action={edit && <ActionButton size="sm" onClick={() => setCampusDialog("new")}><Plus /> Add campus</ActionButton>}
        >
          {campuses.length === 0 ? (
            <EmptyState icon={MapPin} title="No campuses yet">Listings link to campuses, so add at least one.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm" aria-label="Campuses">
                <THead><Th>Campus</Th><Th>Map location</Th><Th>Listings</Th><Th><span className="sr-only">Actions</span></Th></THead>
                <tbody>
                  {campuses.map((c) => {
                    const used = listingsUsingCampus(listingDb, c.id);
                    return (
                      <Tr key={c.id} className="[&>td]:align-top">
                        <Td>
                          <span className="block font-medium text-foreground">{c.name}</span>
                          <span className="block text-xs text-muted-foreground">{c.city}</span>
                        </Td>
                        <Td>
                          <a href={googleMapsUrl(c)} target="_blank" rel="noreferrer" className={cn(textLink, "inline-flex items-center gap-1 font-mono text-xs font-normal tabular-nums")}>
                            {c.lat}, {c.lng} <ExternalLink className="size-3" aria-hidden />
                          </a>
                        </Td>
                        <Td>
                          {used.length === 0 ? <span className="text-muted-foreground">None</span> : (
                            <ul className="space-y-0.5">
                              {used.map((l) => (
                                <li key={l.id}><Link to="/admin/listings/$id" params={{ id: l.id }} className={cn(textLink, "font-normal")}>{l.title}</Link></li>
                              ))}
                            </ul>
                          )}
                        </Td>
                        <Td align="right" className="whitespace-nowrap">
                          {edit && (
                            <span className="inline-flex gap-1">
                              <Button size="icon" variant="ghost" className="size-8" onClick={() => setCampusDialog(c)} aria-label={`Edit ${c.name}`}><Pencil /></Button>
                              <Button size="icon" variant="ghost" className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`}><Trash2 /></Button>
                            </span>
                          )}
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Changes by the team">
          {history.length === 0 ? (
            <EmptyState icon={History} title="No changes yet" className="py-6">Nobody on the team has changed this university yet.</EmptyState>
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

      {campusDialog && <CampusDialog universityId={u.id} campus={campusDialog === "new" ? null : campusDialog} onClose={() => setCampusDialog(null)} />}
      {deleting && <DeleteCampusDialog campus={deleting} used={listingsUsingCampus(listingDb, deleting.id).map((l) => l.title)} onClose={() => setDeleting(null)} />}
    </>
  );
}

/** The university's logo on a white tile, or its short name when there's no logo (or it fails to load). */
function Logo({ u, className = "size-10" }: { u: Pick<AdminUniversity, "logo" | "short">; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!u.logo || broken === u.logo) {
    return <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-xl bg-muted text-[11px] font-semibold text-muted-foreground ring-1 ring-inset ring-foreground/10", className)}>{u.short}</span>;
  }
  return <img src={u.logo} alt="" onError={() => setBroken(u.logo)} className={cn("shrink-0 rounded-xl border bg-white object-contain p-1", className)} />;
}

/** Create (no `u`) or edit a university. */
function UniversityForm({ u }: { u?: AdminUniversity }) {
  const navigate = useNavigate();
  const [name, setName] = useState(u?.name ?? "");
  const [short, setShort] = useState(u?.short ?? "");
  const [logo, setLogo] = useState(u?.logo ?? "");
  const [warn, setWarn] = useState("");
  const dirty = !u || name !== u.name || short !== u.short || logo !== u.logo;
  const submit = () => {
    if (!name.trim() || !short.trim()) return;
    if (u) { updateUniversity(u.id, { name, short, logo }); toast.success("Saved"); return; }
    const id = createUniversity({ name, short, logo });
    toast.success(`Added ${name.trim()}. Now add its campuses.`);
    navigate({ to: "/admin/universities/$id", params: { id } });
  };
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Field label="Full name" id="u-name"><Input id="u-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. University of Zambia" required className="h-10" /></Field>
      <Field label="Short name" id="u-short"><Input id="u-short" value={short} onChange={(e) => setShort(e.target.value)} placeholder="e.g. UNZA" required className="h-10" /></Field>
      <Field label="Logo" id="u-logo">
        <div className="flex items-start gap-3">
          <Logo u={{ logo, short: short || "?" }} className="size-14" />
          <div className="min-w-0 flex-1 space-y-2">
            <Input id="u-logo" value={logo.startsWith("data:") ? "" : logo} onChange={(e) => setLogo(e.target.value.trim())} placeholder={logo.startsWith("data:") ? "Uploaded image (paste a URL to replace)" : "Paste an image URL"} className="h-10" />
            <input
              type="file"
              accept="image/*"
              aria-label="Upload a logo"
              className={cn(
                "block w-full rounded-sm text-xs text-muted-foreground file:mr-3 file:h-8 file:cursor-pointer file:rounded-lg file:border file:border-solid file:border-border file:bg-background file:px-3 file:text-[13px] file:font-medium file:text-foreground file:shadow-xs hover:file:bg-muted",
                focusRing,
              )}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setWarn(f.size > BIG_IMAGE_BYTES ? `This image is ${(f.size / 1024 / 1024).toFixed(1)} MB. Over 1 MB fills this browser's storage fast; use a smaller file if you can.` : "");
                setLogo(await readFileAsDataUrl(f));
                e.target.value = "";
              }}
            />
            {logo && <button type="button" className={cn(textLink, "text-xs font-normal text-muted-foreground underline")} onClick={() => setLogo("")}>Remove logo</button>}
          </div>
        </div>
      </Field>
      {warn && <Notice tone="warning" icon={AlertTriangle} className="p-3">{warn}</Notice>}
      <div className={cn("flex", u && "justify-end")}>
        <ActionButton type="submit" variant={u ? "outline" : "default"} disabled={!name.trim() || !short.trim() || !dirty}>{u ? "Save details" : "Add university"}</ActionButton>
      </div>
    </form>
  );
}

const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

function CampusDialog({ universityId, campus, onClose }: { universityId: string; campus: Campus | null; onClose: () => void }) {
  const [name, setName] = useState(campus?.name ?? "");
  const [city, setCity] = useState(campus?.city ?? "");
  const [lat, setLat] = useState(campus ? String(campus.lat) : "");
  const [lng, setLng] = useState(campus ? String(campus.lng) : "");
  const point = { lat: num(lat), lng: num(lng) };
  const ok = name.trim() && city.trim() && isValidLatLng(point);
  const submit = () => {
    if (!ok) return;
    if (campus) updateCampus(campus.id, { name, city, ...point });
    else createCampus(universityId, { name, city, ...point });
    toast.success(campus ? "Campus saved" : `Added campus ${name.trim()}`);
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{campus ? `Edit ${campus.name}` : "Add a campus"}</DialogTitle>
          <DialogDescription>The map location is used to work out how far each listing is.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Campus name" id="c-name"><Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ridgeway" required className="h-10" /></Field>
            <Field label="City" id="c-city"><Input id="c-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Lusaka" required className="h-10" /></Field>
            <Field label="Latitude" id="c-lat"><Input id="c-lat" type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="-15.3925" required className="h-10 tabular-nums" /></Field>
            <Field label="Longitude" id="c-lng"><Input id="c-lng" type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="28.3283" required className="h-10 tabular-nums" /></Field>
          </div>
          <p className="text-xs text-muted-foreground">Tip: in Google Maps, right-click the campus gate and click the numbers at the top to copy them.</p>
          {isValidLatLng(point) ? (
            <div className="space-y-1.5">
              <iframe title="Campus on the map" src={osmEmbedUrl(point)} className="h-48 w-full rounded-lg border" loading="lazy" />
              <a href={googleMapsUrl(point)} target="_blank" rel="noreferrer" className={cn(textLink, "inline-flex items-center gap-1 text-xs")}>Open in Google Maps <ExternalLink className="size-3" aria-hidden /></a>
            </div>
          ) : (lat || lng) && (
            <Notice tone="danger" icon={AlertTriangle} className="p-3">Enter a valid latitude (-90 to 90) and longitude (-180 to 180).</Notice>
          )}
          <DialogFooter className="gap-2 border-t pt-4">
            <ActionButton type="button" variant="outline" onClick={onClose}>Cancel</ActionButton>
            <ActionButton type="submit" disabled={!ok}>{campus ? "Save campus" : "Add campus"}</ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteCampusDialog({ campus, used, onClose }: { campus: Campus; used: string[]; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const confirm = () => {
    const n = used.length ? unlinkCampus(campus.id, campus.name, reason.trim() || null) : 0;
    deleteCampus(campus.id, reason.trim() || null);
    toast.success(n ? `Deleted ${campus.name} and unlinked it from ${n} listing${n === 1 ? "" : "s"}` : `Deleted ${campus.name}`);
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete {campus.name}?</DialogTitle>
          <DialogDescription>
            {used.length === 0 ? "No listings use this campus." : `${used.length} listing${used.length === 1 ? " uses" : "s use"} this campus. Deleting it unlinks it from ${used.length === 1 ? "that listing" : "them"}. A live listing with no campus left will need a new one before it can go live again.`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {used.length > 0 && (
            <ul className="list-disc space-y-0.5 rounded-lg bg-muted/50 py-2.5 pl-8 pr-3 text-sm text-foreground">{used.map((t) => <li key={t}>{t}</li>)}</ul>
          )}
          <Field label={`Reason${used.length ? "" : " (optional)"}`} id="del-reason">
            <Textarea id="del-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Campus closed, merged into Great East Road" />
          </Field>
        </div>
        <DialogFooter className="gap-2 border-t pt-4">
          <ActionButton variant="outline" onClick={onClose}>Cancel</ActionButton>
          <ActionButton variant="destructive" disabled={used.length > 0 && !reason.trim()} onClick={confirm}>{used.length ? "Unlink and delete" : "Delete campus"}</ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
