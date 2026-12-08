// Test-only fixture: made-up partners built from the sample promo codes. The app ships with none of this.
import type { Partner } from "@/lib/admin-partners";
import { samplePromos } from "./admin-promos";

const seedInfo: Record<string, Omit<Partner, "id" | "name" | "promoCodes" | "createdAt">> = {
  "partner-unza-su": {
    contactName: "Natasha (SU welfare secretary)",
    phone: "+260 977 100 245",
    email: "welfare@unzasu.example",
    rule: { kind: "percent", percent: 10 },
    notes: "Posters on campus and the SU WhatsApp channel.",
  },
  "partner-mwila": {
    contactName: "Mwila Chanda",
    phone: "+260 966 552 013",
    email: "mwila@mail.com",
    rule: { kind: "per-signup", amount: 30 },
    notes: "TikTok creator, Kitwe. Paid by Airtel Money.",
  },
};
export const samplePartners: Partner[] = [
  ...new Set(samplePromos.map((p) => p.partnerId).filter((id): id is string => !!id)),
].map((id) => {
  const codes = samplePromos.filter((p) => p.partnerId === id);
  return {
    id,
    name: codes[0]!.partner ?? id,
    promoCodes: codes.map((p) => p.code),
    createdAt: "2026-10-01T08:00:00Z",
    ...(seedInfo[id] ?? {
      contactName: "",
      phone: "",
      email: "",
      rule: { kind: "none" },
      notes: "",
    }),
  };
});
