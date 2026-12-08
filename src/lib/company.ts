// Instay Homes Limited's registration, from its PACRA Certificate of Incorporation (CF45).
// Shown wherever students decide whether to trust us with money: footer, checkout, About, Terms.
export const company = {
  legalName: "Instay Homes Limited",
  registrationNumber: "120261049684",
  registeredWith: "PACRA",
  incorporated: "6 July 2026",
  /** The registered address on the PACRA record. Not a walk-in office. */
  registeredAddress: "Kabanana 20/81, Kabanana, Lusaka, Zambia",
  /** Page 1 of the certificate, watermarked "for verification only" so it can't be passed off elsewhere. */
  certificateImage: "/pacra-certificate.webp",
  /** Where anyone can look the company up for themselves. */
  registryUrl: "https://www.pacra.org.zm",
  /** The team's number, for both calls and WhatsApp. */
  phone: "+260 77972215",
  email: "hello@instayhomes.com",
  openingHours: "Monday to Saturday, 8am to 8pm",
} as const;

/** One line for footers and small print. */
export const registrationLine = `${company.legalName} · Registered in Zambia with ${company.registeredWith}, company no. ${company.registrationNumber}`;
