// The written guide on each university's search page: where the campuses are, where students
// live, getting to class, staying safe, and a few questions with answers (also sent as FAQ
// structured data). Pure and browser-safe, so the server renders the same text the browser does.
//
// Facts about campuses come from the universities' own pages and the campus list in
// supabase/migrations. Prices, areas with homes and distances are never typed in here: they are
// worked out from the live homes (guideFacts), so they stay true as listings change.
import { formatKwacha, fromPrice, kmTo, type Home } from "@/lib/homes";
import type { University } from "@/lib/universities";

export type GuideFaq = readonly [question: string, answer: string];

type GuideText = {
  /** Where the campus or campuses are. */
  campus: string;
  /** Where students tend to live, in general terms. */
  areas: string;
  /** Getting to class. */
  commute: string;
  /** Safety tips for this place. */
  safety: string;
  faqs: readonly GuideFaq[];
  /** Outside pages the text above is based on, listed under the guide. */
  sources?: readonly GuideSource[];
};

export type GuideSource = { label: string; url: string };

const lusakaSafety =
  "Always view a room in person, in daylight, before you pay anything, and never send a deposit to someone you have not met. Check that the door locks, ask how water and electricity work during load shedding, and walk the route to campus once so you know it before your first evening class.";

const GUIDES: Record<string, GuideText> = {
  unza: {
    campus:
      "The University of Zambia's main campus is on Great East Road in Lusaka. Its medical school is at the Ridgeway campus next to the University Teaching Hospital, so check which campus your classes are on before you choose a room.",
    areas:
      "UNZA has hostels for men and women on campus, but places are given out first come, first served, and studies of the Great East Road campus have found far more students than beds. Most students therefore rent in boarding houses near campus, in areas such as Kalingalinga, so they can walk to class. Medical students may prefer to live closer to Ridgeway.",
    commute:
      "From the areas next to campus most students walk. If you look at a home further out, take the trip to campus once at the time of your first lecture, so you know how long it takes in rush-hour traffic.",
    safety:
      "View a room in person, in daylight, before you pay anything, and never send a deposit to someone you have not met. Ask the landlord what happens during load shedding, since students in boarding houses near UNZA have said power cuts make it hard to study at night. Check that the door locks, and walk the route to campus once before your first evening class.",
    faqs: [
      [
        "Does UNZA have hostels on campus?",
        "Yes. UNZA has hostels for men and women on its campus. Places are limited and given out first come, first served through the Dean of Students' office, so many students rent a room off campus instead.",
      ],
      [
        "Which UNZA campus should I live near?",
        "Most programmes are taught at the main campus on Great East Road. Medical and health students study at the Ridgeway campus by the University Teaching Hospital. Pick a home near the campus where most of your classes are.",
      ],
      [
        "Can international students rent near UNZA?",
        "Yes. International students can rent any home listed near UNZA. Each listing shows the rent, the deposit and what is included, and you can arrange a viewing with the landlord on WhatsApp before you arrive. UNZA's International Link Office also has guidance on arriving, permits and accommodation.",
      ],
    ],
    sources: [
      { label: "UNZA: Accommodation information", url: "https://unza.zm/node/2096" },
      {
        label: "UNZA: International Link Office, incoming students",
        url: "https://www.unza.zm/index.php/units/international-link-office/international-link-incoming",
      },
      {
        label: "Mwelwa and Chipindi (2016), study of student boarding at UNZA",
        url: "https://dspace.unza.zm/items/d0e03d6a-6617-44bb-9ef2-766c748e5a94",
      },
      {
        label: "Lusaka Star: UNZA students living off campus and load shedding",
        url: "https://lusakastar.com/news/buy-us-gensets-unza-students-living-outside-campus-urge-boarding-house-landlords",
      },
    ],
  },
  unilus: {
    campus:
      "The University of Lusaka has three campuses. The Pioneer campus is off Alick Nkhata Road in Mass Media, the Law campus is off Leopards Hill Road, and the Silverest campus is on the Great East Road in Chongwe, outside the city.",
    areas:
      "UNILUS runs its own student hostels, and students apply for a room online before each intake. Spaces are limited, so many students rent a room near the campus they attend. If you study at Silverest, look for a home near that campus, since it is a long trip from town.",
    commute:
      "The Pioneer and Law campuses are both in Lusaka. Silverest is out on the Great East Road in Chongwe, so living in town means a long daily trip.",
    safety: lusakaSafety,
    faqs: [
      [
        "Does UNILUS have student hostels?",
        "Yes. UNILUS has hostels and opens online applications for rooms before each intake. Spaces are limited, so many students rent a room off campus.",
      ],
      [
        "Which UNILUS campus should I live near?",
        "Check where most of your classes are. The Pioneer campus in Mass Media and the Law campus off Leopards Hill Road are in Lusaka, while Silverest is out in Chongwe, so students there usually live close to that campus.",
      ],
      [
        "Can international students rent near UNILUS?",
        "Yes. International students can rent any home listed near UNILUS and arrange a viewing with the landlord on WhatsApp before they arrive.",
      ],
    ],
    sources: [
      {
        label: "UNILUS: Applying for accommodation",
        url: "https://www.unilus.ac.zm/site/accommodation",
      },
      {
        label: "UNILUS: Prospectus 2026 (campuses)",
        url: "https://web.unilus.ac.zm/wp-content/uploads/2026/04/UNILUS-PROSPECTUS-2026-11.pdf",
      },
    ],
  },
  cavendish: {
    campus:
      "Cavendish University Zambia has two campuses in Lusaka. The main campus is in Villa Elizabetha, at the corner of Great North Road and Washama Road. The Longacres campus is on Alick Nkhata Road, opposite the UN offices.",
    areas:
      "Students at the main campus often look for rooms in and around Villa Elizabetha so they can walk to class. Students at Longacres look in Longacres and the areas close to it. The two campuses are on opposite sides of the city centre, so choose the one you will use most.",
    commute:
      "Minibuses run along Great North Road past the main campus. Getting between the two campuses means crossing town, so avoid a home that leaves you doing that trip every day.",
    safety: lusakaSafety,
    faqs: [
      [
        "Where are the Cavendish University campuses?",
        "The main campus is in Villa Elizabetha, at the corner of Great North Road and Washama Road. The second campus is in Longacres on Alick Nkhata Road, opposite the UN offices.",
      ],
      [
        "Should I live near the Villa Elizabetha or the Longacres campus?",
        "Live near the campus where most of your classes are. The two are on different sides of the city centre, so a daily trip between them takes time.",
      ],
      [
        "Can international students rent near Cavendish?",
        "Yes. International students can rent any home listed near either campus, and arrange a viewing with the landlord on WhatsApp before they travel.",
      ],
    ],
    sources: [
      {
        label: "Wikipedia: Cavendish University Zambia",
        url: "https://en.wikipedia.org/wiki/Cavendish_University_Zambia",
      },
    ],
  },
  zcas: {
    campus: "ZCAS University's campus is on Dedan Kimathi Road in Lusaka.",
    areas:
      "ZCAS has its own hostels. Rooms are reserved and paid for online through the student portal, first come, first served, and students already in a hostel have to reserve again to keep their room. Demand for rooms is rising, so many students rent off campus, on a direct route to Dedan Kimathi Road.",
    commute:
      "Before you sign, take the trip from the home to campus once at the time of your first class, so you know how long it takes in traffic and how many minibuses you need. When you compare homes, add the monthly fares to the rent, and check whether water, electricity and wifi are included.",
    safety: lusakaSafety,
    faqs: [
      [
        "Does ZCAS University have hostels?",
        "Yes. ZCAS has hostels, and rooms are reserved online through the student portal, first come, first served. You pay when you reserve, so watch the portal for the reservation dates before each semester. Many students rent a room off campus instead.",
      ],
      [
        "Where is ZCAS University?",
        "The ZCAS University campus is on Dedan Kimathi Road in Lusaka.",
      ],
      [
        "Can international students rent near ZCAS?",
        "Yes. International students can rent any home listed near ZCAS and arrange a viewing with the landlord on WhatsApp before they arrive.",
      ],
    ],
    sources: [
      {
        label: "ZCAS: Reservation of hostel accommodation for Semester I of 2026 (October 2025)",
        url: "https://zcas.ac.zm/zcas-professional/wp-content/uploads/2025/10/RESERVATION-OF-HOSTEL-ACOMMODATION-FOR-SEMESTER-I-OF-2026.pdf",
      },
    ],
  },
  cbu: {
    campus:
      "The Copperbelt University's main campus is on Jambo Drive in Riverside, Kitwe. Its School of Graduate Studies is in Parklands.",
    areas:
      "CBU has halls of residence on its main campus, but all rooms are shared and places are given out first come, first served. Many students live off campus in boarding houses close to the university, so they can walk to class.",
    commute:
      "Living within walking distance of Riverside saves on bus fares. A study of CBU students living off campus found that commuting costs add to the strain on their budgets. If you live further out, check the minibus route to Jambo Drive before you sign.",
    safety:
      "View a room in person before you pay anything, and never send money to someone you have not met. Ask how the house handles power cuts and load shedding, check that doors and windows lock, and agree in writing who fixes things when they break.",
    faqs: [
      [
        "Does CBU have accommodation on campus?",
        "Yes. CBU has halls of residence on its main campus in Riverside, and a smaller number of rooms for graduate students in Parklands. All rooms are shared and places go first come, first served.",
      ],
      [
        "What should I check before renting a boarding house near CBU?",
        "Check the walk or bus route to campus, how the house copes with load shedding, whether the doors and windows lock, and who does repairs. View it in person before you pay.",
      ],
      [
        "Can international students rent near CBU?",
        "Yes. International students can rent any home listed near CBU and arrange a viewing with the landlord on WhatsApp before they arrive in Kitwe.",
      ],
    ],
    sources: [
      {
        label: "CBU Dean of Students: Accommodation section",
        url: "https://www.cbu.ac.zm/schoolsAndUnits/deanofstudents/accommodation-section/",
      },
      {
        label: "Study: challenges of off-campus accommodation at CBU (IJRISS)",
        url: "https://repository.gyaanarth.com/ijriss/9/10/challenges-faced-by-university-students-in-off-campus-accommodation-a-case-of-copperbelt-university-kitwe-zambia-2520",
      },
    ],
  },
  texila: {
    campus:
      "Texila American University Zambia is on Given Lubinda Road in Lilayi, in the south of Lusaka.",
    areas:
      "Lilayi is further from the city centre than most universities, so students usually look for homes in and around Lilayi itself to keep their trip to class short.",
    commute:
      "Getting to Lilayi from central Lusaka takes longer than most campus trips, so a home close by saves both time and fares. Check the route before you agree to a room further away.",
    safety: lusakaSafety,
    faqs: [
      [
        "Where is Texila American University Zambia?",
        "Texila American University Zambia is on Given Lubinda Road in Lilayi, in the south of Lusaka.",
      ],
      [
        "Can international students rent near Texila?",
        "Yes. International students can rent any home listed near the campus, and arrange a viewing with the landlord on WhatsApp before they travel.",
      ],
      [
        "Should I live in town or near the Texila campus?",
        "Most students are better off living near the campus in Lilayi, since the trip from central Lusaka is long.",
      ],
    ],
    sources: [
      { label: "Texila American University Zambia: About us", url: "https://tau.edu.zm/about-us/" },
    ],
  },
  "gideon-robert": {
    campus: "Gideon Robert University is based off Kafue Road in Lilayi, in the south of Lusaka.",
    areas:
      "Because Lilayi is some way from the city centre, students tend to look for homes close to the campus to keep the daily trip short.",
    commute:
      "A home near Lilayi saves time and fares. If you choose a home in town, check the route and the travel time at rush hour first.",
    safety: lusakaSafety,
    faqs: [
      [
        "Where is Gideon Robert University?",
        "Gideon Robert University is based off Kafue Road in Lilayi, in the south of Lusaka.",
      ],
      [
        "Should I live in town or near the Gideon Robert campus?",
        "Most students are better off living near the campus in Lilayi, since the trip from central Lusaka is long.",
      ],
      [
        "Can international students rent near Gideon Robert University?",
        "Yes. International students can rent any home listed near the campus and arrange a viewing with the landlord on WhatsApp before they arrive.",
      ],
    ],
    sources: [
      {
        label: "Gideon Robert University: Contact details",
        url: "https://gideonrobertuniversity.com",
      },
    ],
  },
  "dmi-seu": {
    campus:
      "DMI St. Eugene University's Lusaka campus is in Woodlands. It also has campuses in Chibombo and Chipata, and its main office is at 9 Miles on the Great North Road in Chibombo.",
    areas:
      "Students at the Woodlands campus look for homes in Woodlands and the areas close to it. If your classes are at Chibombo or Chipata, look near that campus instead.",
    commute:
      "Homes in and around Woodlands keep the trip to class short. Check the route to campus before you choose a home further away.",
    safety: lusakaSafety,
    faqs: [
      [
        "Where is DMI St. Eugene University in Lusaka?",
        "The Lusaka campus is in Woodlands. The university also has campuses in Chibombo and Chipata, and its main office is at 9 Miles on the Great North Road in Chibombo.",
      ],
      [
        "Can international students rent near DMI St. Eugene University?",
        "Yes. International students can rent any home listed near the campus and arrange a viewing with the landlord on WhatsApp before they arrive.",
      ],
      [
        "Which campus should I live near?",
        "Live near the campus where your classes are. Woodlands is in Lusaka, while Chibombo and Chipata are in other towns.",
      ],
    ],
    sources: [
      {
        label: "DMI St. Eugene University: About the university",
        url: "https://www.dmiseu.edu.zm/about_sjuit.php",
      },
    ],
  },
};

/** For universities with no written guide yet: the same sections in general terms. */
function generalGuide(uni: University): GuideText {
  const city = uni.city || "Zambia";
  return {
    campus: `${uni.name} is in ${city}. Check which campus your classes are on before you choose a room.`,
    areas: `Students at ${uni.short} usually look for homes close enough to walk to class, or on a direct minibus route to campus.`,
    commute: `Before you sign, check the route from the home to campus and how long it takes at rush hour.`,
    safety: lusakaSafety,
    faqs: [
      [
        `Can international students rent near ${uni.short}?`,
        `Yes. International students can rent any home listed near ${uni.name} and arrange a viewing with the landlord on WhatsApp before they arrive.`,
      ],
      [
        `What should I check before renting near ${uni.short}?`,
        "View the room in person before you pay anything, check that the doors lock, ask how water and electricity work during load shedding, and walk the route to campus once.",
      ],
    ],
  };
}

/** What the live homes near a university show, worked out from the homes themselves. */
export type GuideFacts = {
  count: number;
  /** Lowest and highest "from" price across the homes, in kwacha a month. */
  minPrice: number;
  maxPrice: number;
  /** Areas with the most homes, most first (at most four). */
  areas: string[];
  /** The home closest to campus, when its distance is known (linked from the guide). */
  nearest: { id: string; title: string; km: number } | null;
};

export function guideFacts(uni: University, homes: readonly Home[]): GuideFacts | null {
  const priced = homes.map((home) => fromPrice(home)).filter((price) => price > 0);
  if (homes.length === 0 || priced.length === 0) return null;
  const byArea = new Map<string, number>();
  for (const home of homes) {
    if (home.area) byArea.set(home.area, (byArea.get(home.area) ?? 0) + 1);
  }
  const areas = [...byArea]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([area]) => area);
  let nearest: GuideFacts["nearest"] = null;
  for (const home of homes) {
    const km = kmTo(home, uni.id);
    if (Number.isFinite(km) && km < 99 && (!nearest || km < nearest.km)) {
      nearest = { id: home.id, title: home.title, km };
    }
  }
  return {
    count: homes.length,
    minPrice: Math.min(...priced),
    maxPrice: Math.max(...priced),
    areas,
    nearest,
  };
}

const list = (items: string[]) =>
  items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const priceRange = (f: GuideFacts) =>
  f.minPrice === f.maxPrice
    ? `${formatKwacha(f.minPrice)} a month`
    : `${formatKwacha(f.minPrice)} to ${formatKwacha(f.maxPrice)} a month`;

/** The sentence on what is listed right now (the closest home is added by the page, as a link). */
export function liveSentence(uni: University, f: GuideFacts): string {
  const homes = f.count === 1 ? "1 home" : `${f.count} homes`;
  const where = f.areas.length ? `, in ${list(f.areas)}` : "";
  return `Right now we list ${homes} near ${uni.short}${where}. Rooms start from ${priceRange(f)}, depending on the home and whether you share.`;
}

function priceFaq(uni: University, f: GuideFacts | null): GuideFaq {
  const question = `How much does student accommodation near ${uni.short} cost?`;
  if (!f) {
    return [
      question,
      `We don't have homes listed near ${uni.name} yet, so we can't give a fair range. Rent depends on the area, whether you share a room, and whether water, electricity and wifi are included.`,
    ];
  }
  return [
    question,
    `Homes listed near ${uni.short} right now start from ${priceRange(f)}. The price depends on the area, whether you share a room, and whether water, electricity and wifi are included. Each listing shows the rent and deposit up front.`,
  ];
}

export type UniversityGuide = {
  heading: string;
  campus: string;
  areas: string;
  commute: string;
  safety: string;
  /** What is listed right now; null when nothing is. */
  facts: GuideFacts | null;
  faqs: GuideFaq[];
  sources: readonly GuideSource[];
};

/** The guide for a university page, from its written text and the live homes near it. */
export function universityGuide(uni: University, homes: readonly Home[]): UniversityGuide {
  const text = GUIDES[uni.id] ?? generalGuide(uni);
  const facts = guideFacts(uni, homes);
  return {
    heading: `Living near ${uni.name}`,
    campus: text.campus,
    areas: text.areas,
    commute: text.commute,
    safety: text.safety,
    facts,
    faqs: [priceFaq(uni, facts), ...text.faqs],
    sources: text.sources ?? [],
  };
}

/** TEST ONLY: which universities have their own written guide. */
export const guideIds = () => Object.keys(GUIDES);
