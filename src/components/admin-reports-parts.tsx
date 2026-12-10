// Pieces shared by the Reports list and the report drawer.
import {
  CheckCircle2,
  Eye,
  MoreHorizontal,
  RotateCcw,
  Search,
  UserRoundCheck,
  XCircle,
} from "@/components/admin-icons";
import { toast } from "sonner";
import type { Tone } from "@/components/admin-ui";
import { MenuItem } from "@/components/admin-users-drawer";
import { iconPill } from "@/components/admin-users-kit";
import { menuContentCls, stop } from "@/components/admin-reports-kit";
import type { ReportTask } from "@/components/admin-reports-tasks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  assignReport,
  canMove,
  moveReport,
  problemOf,
  type AdminReport,
  type ReportStatus,
} from "@/lib/admin-reports";
import { cn } from "@/lib/utils";

export const statusTone: Record<ReportStatus, Tone> = {
  open: "danger",
  investigating: "warning",
  resolved: "success",
  dismissed: "neutral",
};

/** A ready-to-send WhatsApp message to whoever sent the report. */
export function reporterMessage(r: AdminReport, name: string, from: string) {
  const hi = `Hi ${name.split(" ")[0]}, it's ${from.split(" ")[0]} from Instay Homes.`;
  if (r.kind === "claim") {
    return `${hi} We've got your Money-back claim${r.reference ? ` (${r.reference})` : ""} about ${r.homeName}. We're looking into it and will get back to you soon.`;
  }
  return `${hi} Thanks for telling us about ${r.homeName} (${problemOf(r).toLowerCase()}). We're looking into it. Is there anything else we should know?`;
}

/** The "⋯" menu on a row or card. */
export function ReportRowMenu({
  report: r,
  meId,
  meName,
  onOpen,
  onTask,
  className,
}: {
  report: AdminReport;
  meId: string;
  meName: string;
  onOpen: (id: string) => void;
  onTask: (t: ReportTask) => void;
  className?: string;
}) {
  const closed = r.status === "resolved" || r.status === "dismissed";
  const start = () => {
    const res = moveReport(r.id, "investigating");
    if (res.ok) toast.success("Marked as investigating");
    else toast.error(res.error);
  };
  const takeIt = () => {
    const res = assignReport(r.id, meId, meName);
    if (res.ok) toast.success("Assigned to you");
    else toast.error(res.error);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onClick={stop}
        onKeyDown={stop}
        aria-label={`More for the report on ${r.homeName}`}
        className={cn(iconPill, className)}
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={menuContentCls} onClick={stop}>
        <MenuItem icon={Eye} onSelect={() => onOpen(r.id)}>
          Open details
        </MenuItem>
        {r.status === "open" && (
          <MenuItem icon={Search} onSelect={start}>
            Start investigating
          </MenuItem>
        )}
        {!closed && r.assignedTo !== meId && (
          <MenuItem icon={UserRoundCheck} onSelect={takeIt}>
            Assign to me
          </MenuItem>
        )}
        {canMove(r.status, "resolved") && (
          <MenuItem icon={CheckCircle2} onSelect={() => onTask({ to: "resolved", reportId: r.id })}>
            Resolve…
          </MenuItem>
        )}
        {closed && (
          <MenuItem icon={RotateCcw} onSelect={() => onTask({ to: "open", reportId: r.id })}>
            Reopen…
          </MenuItem>
        )}
        {canMove(r.status, "dismissed") && (
          <>
            <DropdownMenuSeparator />
            <MenuItem
              icon={XCircle}
              danger
              onSelect={() => onTask({ to: "dismissed", reportId: r.id })}
            >
              Dismiss…
            </MenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
