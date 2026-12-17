// Plan wording shared by /pricing and the checkout, so both pages promise the same thing.
export const featuredPlanId = "self-service";
export const billingLine = "One payment · 30 days · never renews";

/** What a street agent typically charges per gate, used for the savings example only. */
export const AGENT_VIEWING_FEE = 150;
export const EXAMPLE_VIEWINGS = 4;

export const planPitch = {
  "self-service": {
    badge: "Most popular for students",
    tag: "Search on your own",
    blurb: "Search on your own and talk to landlords directly on WhatsApp.",
    cta: "Get 30-day access",
    features: [
      "Direct WhatsApp chats with every checked landlord",
      "Exact locations and directions to every home",
      "Unlimited in-person viewings, no gate fees",
      "A ready-written first message to each landlord",
      "Money-back Promise on every home you contact",
    ],
  },
  assisted: {
    badge: "Concierge support",
    tag: "Hands-on help",
    blurb: "For students arriving from another city, or parents who want it handled.",
    cta: "Get Assisted search",
    features: [
      "Everything in Self-service",
      "A named Instay helper on WhatsApp, with you from first search to move-in",
      "Shortlists matched to your campus, budget and room type",
      "We contact landlords and book your viewings for you",
      "Help comparing homes and checking what's fair to pay",
      "Someone to call if a viewing falls through or you hit a dead end",
    ],
  },
  international: {
    badge: "Moving from abroad",
    tag: "Pay after you choose a home",
    blurb: "One person looking after you from your first message to your first night.",
    cta: "Talk to our team",
    features: [
      "A dedicated person helps you one-on-one",
      "We shortlist rooms and arrange viewings, with video tours before you fly",
      "Support until the room is secured and the agreement is settled",
      "Airport pick-up and a drop-off at your new home when you arrive",
      "We make sure you're safely settled in before we hand over",
      "Invoiced in USD only once you've picked a place",
    ],
  },
} as const;

/** The payment page highlights Assisted; /pricing still leads with Self-service. */
export const checkoutPopularPlanId = "assisted";

/** Badge wording for the payment page's plan cards. */
export const checkoutBadge = (id: keyof typeof planPitch): string =>
  id === checkoutPopularPlanId
    ? "Most popular"
    : id === "self-service"
      ? "Search on your own"
      : planPitch[id].badge;
