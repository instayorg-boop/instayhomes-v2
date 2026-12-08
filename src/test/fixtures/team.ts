// Test fixture: a small team. Not used by app code.
import type { TeamState } from "@/lib/team-core";

export const teamFixture: TeamState = {
  currentId: "t-mwansa",
  members: [
    {
      id: "t-mwansa",
      name: "Mwansa K.",
      email: "mwansa@instayhomes.com",
      role: "owner",
      status: "active",
      invitedAt: "2026-06-01T08:00:00Z",
      invitedBy: null,
      lastActiveAt: "2026-11-29T08:00:00Z",
    },
    {
      id: "t-bupe",
      name: "Bupe S.",
      email: "bupe@instayhomes.com",
      role: "support",
      status: "active",
      invitedAt: "2026-09-10T08:00:00Z",
      invitedBy: "t-mwansa",
      lastActiveAt: "2026-11-28T10:15:00Z",
    },
    {
      id: "t-chola",
      name: "Chola N.",
      email: "chola@instayhomes.com",
      role: "editor",
      status: "active",
      invitedAt: "2026-10-02T08:00:00Z",
      invitedBy: "t-mwansa",
      lastActiveAt: "2026-11-27T15:00:00Z",
    },
    {
      id: "t-lubasi",
      name: "Lubasi M.",
      email: "lubasi@instayhomes.com",
      role: "manager",
      status: "invited",
      invitedAt: "2026-11-25T08:00:00Z",
      invitedBy: "t-mwansa",
      lastActiveAt: null,
    },
  ],
};
