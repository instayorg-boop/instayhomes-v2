import { beforeEach, describe, expect, it, vi } from "vitest";

// adminClient(permission) = getRequest -> requirePermission (auth.getUser + user_roles +
// team_members lookups) -> asAdmin. Supabase and the request are stubbed; service.server is real.
const state = vi.hoisted(() => ({
  user: { id: "u1", email: "a@b.com" } as { id: string; email: string } | null,
  isAdmin: true,
  member: null as { id: string; name: string; email: string; role: string; status: string } | null,
}));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("http://x.test", { headers: { authorization: "Bearer t" } }),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      getUser: async () =>
        state.user
          ? { data: { user: state.user }, error: null }
          : { data: { user: null }, error: {} },
    },
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: state.isAdmin ? { role: "admin" } : null,
              error: null,
            }),
          }),
          maybeSingle: async () => ({
            data: table === "team_members" ? state.member : null,
            error: null,
          }),
        }),
      }),
    }),
  }),
}));

import { AuthError } from "@/lib/db/auth.server";
import { adminClient, adminUserOf } from "@/lib/db/service.server";
import { adminActor } from "@/lib/db/admin-actor.server";
import { AREA_READ, AREA_WRITE, readableAreas } from "@/lib/db/audit";
import { createCampaignSchema } from "@/lib/db/campaigns";
import { saveListingSchema, LISTING_LIMITS } from "@/lib/db/listings";
import { savePartnerSchema, createPromoSchema } from "@/lib/db/partners";
import { savePostSchema } from "@/lib/db/blog";
import { safeReturnPath } from "@/lib/plus";
import { allPermissions, roles, type Permission, type Role } from "@/lib/team-core";

const row = (role: string, status = "active") => ({
  id: "m1",
  name: "Mwansa",
  email: "a@b.com",
  role,
  status,
});
const as = (role: Role) => {
  state.member = row(role);
};
const code = async (p: Promise<unknown>) =>
  p.then(
    () => 200,
    (e: unknown) => (e instanceof AuthError ? e.statusCode : 500),
  );

beforeEach(() => {
  process.env["SUPABASE_URL"] = "http://x.test";
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "k";
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = "s";
  state.user = { id: "u1", email: "a@b.com" };
  state.isAdmin = true;
  state.member = row("owner");
});

// What each role may do per area (from rolePermissions in team-core.ts).
const matrix: Record<string, Record<Role, boolean>> = {
  "users.manage": { owner: true, manager: true, editor: false, support: false },
  listings: { owner: true, manager: true, editor: true, support: false },
  promos: { owner: true, manager: true, editor: false, support: false },
  reports: { owner: true, manager: true, editor: false, support: true },
  activity: { owner: true, manager: true, editor: false, support: false },
  team: { owner: true, manager: false, editor: false, support: false },
};

describe("adminClient(permission)", () => {
  for (const [perm, byRole] of Object.entries(matrix)) {
    for (const role of roles) {
      it(`${perm}: ${role} is ${byRole[role] ? "allowed" : "denied"}`, async () => {
        as(role);
        expect(await code(adminClient(perm as Permission))).toBe(byRole[role] ? 200 : 403);
      });
    }
  }
  it("denies an admin with no team row, and deactivated or invited members", async () => {
    state.member = null;
    expect(await code(adminClient("overview"))).toBe(403);
    state.member = row("owner", "deactivated");
    expect(await code(adminClient("listings"))).toBe(403);
    state.member = row("owner", "invited");
    expect(await code(adminClient("listings"))).toBe(403);
  });
  it("401 without a session, 403 for a non-admin", async () => {
    state.user = null;
    expect(await code(adminClient("listings"))).toBe(401);
    state.user = { id: "u1", email: "a@b.com" };
    state.isAdmin = false;
    expect(await code(adminClient("listings"))).toBe(403);
  });
  it("accepts any of several permissions (e.g. unlinking a campus)", async () => {
    as("editor");
    expect(await code(adminClient(["listings", "universities"]))).toBe(200);
    as("support");
    expect(await code(adminClient(["listings", "universities"]))).toBe(403);
    expect(await code(adminClient(["listings", "reports"]))).toBe(200);
  });
  it("ties the client to the verified user for audit rows", async () => {
    as("manager");
    const sb = await adminClient("listings");
    expect(adminUserOf(sb)).toEqual({ id: "u1", email: "a@b.com" });
  });
});

describe("adminActor(permission)", () => {
  it("names the verified team member and enforces the permission", async () => {
    as("support");
    const a = await adminActor("reports");
    expect(a).toMatchObject({ userId: "u1", name: "Mwansa", teamMemberId: "m1" });
    expect(await code(adminActor("landlords"))).toBe(403);
  });
});

describe("audit areas", () => {
  it("support reads only user and report history, owner and manager read everything", () => {
    expect(readableAreas({ role: "support", status: "active" }).sort()).toEqual([
      "reports",
      "users",
    ]);
    expect(readableAreas({ role: "editor", status: "active" }).sort()).toEqual([
      "landlords",
      "listings",
      "universities",
    ]);
    expect(readableAreas({ role: "owner", status: "active" })).toHaveLength(
      Object.keys(AREA_READ).length,
    );
    expect(readableAreas({ role: "manager", status: "active" })).toHaveLength(
      Object.keys(AREA_READ).length,
    );
    expect(readableAreas({ role: "owner", status: "deactivated" })).toEqual([]);
  });
  it("every area needs a real permission to write", async () => {
    for (const perms of Object.values(AREA_WRITE))
      for (const p of perms) expect(allPermissions).toContain(p);
    // an editor cannot write finance, promos or team history
    as("editor");
    for (const a of ["finance", "promos", "team", "reports"] as const)
      expect(await code(adminClient(AREA_WRITE[a]))).toBe(403);
  });
});

describe("input validation", () => {
  it("campaign: createdBy is optional and ignored by the schema contract", () => {
    const base = { id: "c1", source: "tiktok", name: "N", slug: "n" };
    expect(createCampaignSchema.safeParse({ campaign: base }).success).toBe(true);
    expect(
      createCampaignSchema.safeParse({ campaign: { ...base, createdBy: "Someone else" } }).success,
    ).toBe(true);
  });
  const listing = {
    id: "ls-1",
    title: "T",
    area: "A",
    city: "Lusaka",
    gender: "mixed",
    homeType: "Hostel",
    landlordId: null,
    description: "d",
    lat: null,
    lng: null,
    photos: [],
    coverPhotoId: null,
    rooms: [],
    amenities: [],
    rules: [],
    campuses: [],
    status: "draft",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    publishedAt: null,
  };
  it("listing: accepts a normal listing, rejects oversize arrays and bad values", () => {
    expect(saveListingSchema.safeParse({ listing, changed: [] }).success).toBe(true);
    const photo = (i: number) => ({ id: `p${i}`, src: "https://x/y.jpg", alt: "" });
    const many = Array.from({ length: LISTING_LIMITS.photos + 1 }, (_, i) => photo(i));
    expect(
      saveListingSchema.safeParse({ listing: { ...listing, photos: many }, changed: [] }).success,
    ).toBe(false);
    expect(
      saveListingSchema.safeParse({
        listing: { ...listing, description: "x".repeat(10_001) },
        changed: [],
      }).success,
    ).toBe(false);
    expect(
      saveListingSchema.safeParse({ listing: { ...listing, lat: 120 }, changed: [] }).success,
    ).toBe(false);
    expect(
      saveListingSchema.safeParse({ listing: { ...listing, id: "../x" }, changed: [] }).success,
    ).toBe(false);
  });
  it("post, partner and promo bounds", () => {
    const post = {
      slug: "a-post",
      title: "T",
      dek: "d",
      category: "Money",
      image: null,
      imageAlt: "",
      body: "b",
      status: "draft",
      published: null,
      updatedAt: "",
    };
    expect(savePostSchema.safeParse({ post, create: true }).success).toBe(true);
    expect(
      savePostSchema.safeParse({ post: { ...post, body: "x".repeat(100_001) }, create: true })
        .success,
    ).toBe(false);
    const partner = {
      id: "p1",
      name: "N",
      contactName: "",
      phone: "",
      email: "",
      promoCodes: [],
      rule: { kind: "none" },
      notes: "",
      createdAt: "",
    };
    expect(savePartnerSchema.safeParse({ partner, create: true }).success).toBe(true);
    expect(
      savePartnerSchema.safeParse({
        partner: { ...partner, promoCodes: Array(101).fill("ABC") },
        create: true,
      }).success,
    ).toBe(false);
    expect(
      createPromoSchema.safeParse({
        promo: {
          code: "ABC",
          type: "percent",
          value: 10,
          plans: ["nope"],
          limit: null,
          starts: "",
          ends: "",
          partnerId: null,
          active: true,
        },
      }).success,
    ).toBe(false);
  });
});

describe("safeReturnPath", () => {
  it("keeps same-site paths and rejects outside, protocol-relative and backslash paths", () => {
    expect(safeReturnPath("/plans?x=1")).toBe("/plans?x=1");
    expect(safeReturnPath("//evil.com")).toBe("/");
    expect(safeReturnPath("/\\evil.com")).toBe("/");
    expect(safeReturnPath("/a\\b")).toBe("/");
    expect(safeReturnPath("https://evil.com")).toBe("/");
    expect(safeReturnPath(undefined)).toBe("/");
  });
});
