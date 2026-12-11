import {
  BedDouble,
  BookOpen,
  Car,
  Check,
  CigaretteOff,
  Clock,
  CookingPot,
  Drop,
  Lightning,
  PawPrint,
  ShieldCheck,
  Sofa,
  Sparkles,
  Television,
  Tree,
  Users,
  Volume2,
  WashingMachine,
  Wifi,
  type Icon,
} from "@/components/icons";

type FeatureKind = "offer" | "rule";

const featureIcons: Record<FeatureKind, { keywords: string[]; icon: Icon }[]> = {
  offer: [
    { keywords: ["wi-fi", "wifi", "wireless", "internet"], icon: Wifi },
    { keywords: ["kitchen", "cooking", "cook", "gas stove"], icon: CookingPot },
    { keywords: ["laundry", "washing machine", "wash area"], icon: WashingMachine },
    { keywords: ["furnished", "bed", "mattress"], icon: BedDouble },
    { keywords: ["common room", "living room", "lounge"], icon: Sofa },
    { keywords: ["security", "guard", "gated", "camera"], icon: ShieldCheck },
    { keywords: ["cleaning", "cleaner"], icon: Sparkles },
    { keywords: ["borehole", "water"], icon: Drop },
    { keywords: ["backup power", "electricity", "generator", "inverter"], icon: Lightning },
    { keywords: ["parking", "car park"], icon: Car },
    { keywords: ["television", "smart tv", " tv", "tv "], icon: Television },
    { keywords: ["garden", "yard", "lawn"], icon: Tree },
    { keywords: ["study", "workspace", "desk"], icon: BookOpen },
  ],
  rule: [
    { keywords: ["smoking", "smoke"], icon: CigaretteOff },
    { keywords: ["quiet", "noise"], icon: Volume2 },
    { keywords: ["pet", "animal"], icon: PawPrint },
    { keywords: ["visitor", "guest"], icon: Users },
    { keywords: ["gate", "curfew", "move in", "move-in"], icon: Clock },
  ],
};

/** Match common label variations to the same clear, familiar listing icon. */
export function listingFeatureIcon(label: string, kind: FeatureKind): Icon {
  const normalized = label.toLowerCase().replace(/[–—]/g, "-");
  return (
    featureIcons[kind].find(({ keywords }) =>
      keywords.some((keyword) => normalized.includes(keyword)),
    )?.icon ?? Check
  );
}
