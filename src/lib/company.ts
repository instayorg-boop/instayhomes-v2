// Instay Homes Limited's registration, from its PACRA Certificate of Incorporation (CF45).
// Shown wherever students decide whether to trust us with money: footer, checkout, About, Terms.
export const company = {
  legalName: "Instay Homes Limited",
  registrationNumber: "120261049684",
  registeredWith: "PACRA",
  incorporated: "6 July 2026",
  /** Where anyone can look the company up for themselves. */
  registryUrl: "https://www.pacra.org.zm",
} as const;

/** One line for footers and small print. */
export const registrationLine = `${company.legalName} · Registered in Zambia with ${company.registeredWith}, company no. ${company.registrationNumber}`;
