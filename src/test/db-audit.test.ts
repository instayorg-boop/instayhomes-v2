import { describe, expect, it } from "vitest";
import { logChangeSchema, nameFromEmail, toAuditEntry } from "@/lib/db/audit";
import { auditPeople, isBy } from "@/lib/admin-audit";

const row = {
  id: 7,
  area: "team",
  entity_id: "m1",
  entity_label: "Bupe",
  action: "invite",
  summary: "Invited Bupe",
  reason: null,
  actor: null,
  by_name: "Mwansa K.",
  by_id: "u1",
  created_at: "2026-12-07T08:00:00Z",
};

describe("audit log mapping", () => {
  it("maps a row and keeps the verified actor", () => {
    expect(toAuditEntry(row)).toMatchObject({
      id: "7",
      area: "team",
      by: "Mwansa K.",
      byId: "u1",
      at: "2026-12-07T08:00:00Z",
    });
  });
  it("falls back to the legacy actor column and an empty id", () => {
    expect(toAuditEntry({ ...row, by_name: "", by_id: null, actor: "Old name" })).toMatchObject({
      by: "Old name",
      byId: "",
    });
  });
  it("logChange input has no actor fields and is bounded", () => {
    const ok = { area: "blog", entityId: "x", entityLabel: "X", action: "update", summary: "s" };
    expect(logChangeSchema.safeParse(ok).success).toBe(true);
    const parsed = logChangeSchema.parse({ ...ok, by: "Evil", byId: "1", by_name: "Evil" });
    expect(parsed).not.toHaveProperty("by");
    expect(parsed).not.toHaveProperty("byId");
    expect(logChangeSchema.safeParse({ ...ok, area: "nope" }).success).toBe(false);
    expect(logChangeSchema.safeParse({ ...ok, summary: "" }).success).toBe(false);
  });
  it("names an admin without a team row from their email", () => {
    expect(nameFromEmail("bupe@instayhomes.com")).toBe("bupe");
    expect(nameFromEmail(null)).toBe("An admin");
  });
  it("matches rows to a member by auth user id or member id", () => {
    const m = { id: "m1", userId: "u1" };
    expect(isBy({ byId: "u1" }, m)).toBe(true);
    expect(isBy({ byId: "m1" }, m)).toBe(true);
    expect(isBy({ byId: "" }, { id: "", userId: null })).toBe(false);
    const people = auditPeople(
      [toAuditEntry(row)],
      [{ id: "m1", userId: "u1", name: "Mwansa K." }],
    );
    expect(people).toEqual([{ id: "u1", name: "Mwansa K." }]);
  });
});
