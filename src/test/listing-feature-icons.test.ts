import { describe, expect, it } from "vitest";
import { CookingPot, CigaretteOff, Check, ShieldCheck, Wifi } from "@/components/icons";
import { listingFeatureIcon } from "@/lib/listing-feature-icons";

describe("listingFeatureIcon", () => {
  it("matches common amenity label variations", () => {
    expect(listingFeatureIcon("Wet kitchen", "offer")).toBe(CookingPot);
    expect(listingFeatureIcon("Security guard on site", "offer")).toBe(ShieldCheck);
    expect(listingFeatureIcon("Wireless internet", "offer")).toBe(Wifi);
  });

  it("maps house rules to meaningful icons and has a safe generic fallback", () => {
    expect(listingFeatureIcon("No smoking", "rule")).toBe(CigaretteOff);
    expect(listingFeatureIcon("A custom house rule", "rule")).toBe(Check);
  });
});
