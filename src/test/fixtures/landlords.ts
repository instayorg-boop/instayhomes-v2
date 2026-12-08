// Test fixture: landlords and notes. Not used by app code.
import type { Landlord, LandlordDb, VerificationChecks } from "@/lib/admin-landlords";

const none: VerificationChecks = { id: false, ownership: false, visited: false };
const ll = (id: string, name: string, phone: string, p: Partial<Landlord> = {}): Landlord => ({
  id,
  name,
  photo: "",
  phone,
  whatsapp: phone,
  email: `${name.split(" ")[0]!.toLowerCase()}.${name.split(" ")[1]?.toLowerCase() ?? "landlord"}@mail.com`,
  verification: "unverified",
  checks: none,
  verifiedAt: null,
  verifiedBy: null,
  active: true,
  deactivatedAt: null,
  deactivatedReason: null,
  createdAt: "2026-08-10T09:00:00Z",
  updatedAt: "2026-08-10T09:00:00Z",
  ...p,
});

function build(): LandlordDb {
  return {
    landlords: [
      ll("ll-daniel", "Daniel Mwale", "+260 977 120 334", {
        verification: "verified",
        checks: { id: true, ownership: true, visited: true },
        verifiedAt: "2026-08-20T10:00:00Z",
        verifiedBy: "Mwansa K.",
        createdAt: "2026-08-12T09:00:00Z",
        updatedAt: "2026-08-20T10:00:00Z",
      }),
      ll("ll-grace", "Grace Banda", "+260 966 402 118", {
        verification: "verified",
        checks: { id: true, ownership: true, visited: false },
        verifiedAt: "2026-09-04T14:00:00Z",
        verifiedBy: "Chola N.",
        createdAt: "2026-09-01T09:00:00Z",
        updatedAt: "2026-09-04T14:00:00Z",
      }),
      ll("ll-peter", "Peter Chanda", "+260 955 870 221", {
        verification: "pending",
        checks: { id: true, ownership: false, visited: false },
        createdAt: "2026-10-03T09:00:00Z",
        updatedAt: "2026-10-15T11:00:00Z",
      }),
      ll("ll-ruth", "Ruth Phiri", "+260 978 330 905", {
        whatsapp: "",
        email: "",
        createdAt: "2026-11-18T09:00:00Z",
        updatedAt: "2026-11-18T09:00:00Z",
      }),
      ll("ll-joseph", "Joseph Kalaba", "+260 969 551 040", {
        verification: "verified",
        checks: { id: true, ownership: true, visited: true },
        verifiedAt: "2026-09-12T09:00:00Z",
        verifiedBy: "Mwansa K.",
        active: false,
        deactivatedAt: "2026-11-02T08:30:00Z",
        deactivatedReason: "Sold the house. No longer letting to students.",
        createdAt: "2026-08-25T09:00:00Z",
        updatedAt: "2026-11-02T08:30:00Z",
      }),
    ],
    notes: [
      {
        id: "lln-1",
        landlordId: "ll-peter",
        body: "Sent the title deed photo but it's blurry. Asked for a clearer copy on 15 Oct.",
        by: "Chola N.",
        at: "2026-10-15T11:00:00Z",
      },
      {
        id: "lln-2",
        landlordId: "ll-daniel",
        body: "Prefers WhatsApp in the evenings.",
        by: "Bupe S.",
        at: "2026-09-02T17:00:00Z",
      },
    ],
  };
}

export const landlordsFixture: LandlordDb = build();
