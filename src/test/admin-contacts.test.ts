import { describe, expect, it } from "vitest";
import { studentsWhoContacted } from "@/lib/admin-users";
import { contactsToActivity } from "@/lib/db/admin-payments";

const rows = [
  { user_id: "u1", listing_id: "h1", created_at: "2026-12-30T10:00:00+00:00" },
  { user_id: "u1", listing_id: "h2", created_at: "2026-12-29T10:00:00+00:00" },
  { user_id: "u2", listing_id: "h1", created_at: "2026-12-28T10:00:00+00:00" },
  { user_id: "team", listing_id: "h1", created_at: "2026-12-27T10:00:00+00:00" },
  { user_id: "u3", listing_id: "gone", created_at: "2026-12-26T10:00:00+00:00" },
];
const activity = contactsToActivity(
  rows,
  new Map([
    ["h1", "House One"],
    ["h2", "House Two"],
  ]),
  (id) => id === "team",
);

describe("landlord chats in the admin", () => {
  it("keeps students' chats, names the home and leaves out the team's own", () => {
    expect(activity.map((a) => [a.userId, a.homeName])).toEqual([
      ["u1", "House One"],
      ["u1", "House Two"],
      ["u2", "House One"],
      ["u3", "a home that was removed"],
    ]);
    expect(new Set(activity.map((a) => a.id)).size).toBe(4);
  });

  it("counts each student once per landlord", () => {
    expect(studentsWhoContacted({ activity }, ["h1", "h2"])).toBe(2);
    expect(studentsWhoContacted({ activity }, ["h2"])).toBe(1);
    expect(studentsWhoContacted({ activity }, [])).toBe(0);
  });
});
