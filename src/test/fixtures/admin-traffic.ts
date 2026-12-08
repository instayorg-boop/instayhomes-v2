// Test-only fixture: made-up campaigns. The app ships with none of this.
import type { Campaign } from "@/lib/admin-traffic";

export const sampleCampaigns: Campaign[] = [
  {
    id: "camp-1",
    source: "instagram",
    name: "Story ad, November",
    slug: "ig-nov",
    createdAt: "2026-11-03T09:00:00Z",
    createdBy: "Mwansa K.",
  },
  {
    id: "camp-2",
    source: "tiktok",
    name: "Mwila's video",
    slug: "tt-mwila",
    createdAt: "2026-11-01T09:00:00Z",
    createdBy: "Mwansa K.",
  },
  {
    id: "camp-3",
    source: "promo",
    name: "UNZA Students' Union poster",
    slug: "unza-poster",
    createdAt: "2026-10-02T09:00:00Z",
    createdBy: "Mwansa K.",
  },
];
