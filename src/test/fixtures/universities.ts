// Test fixture: a few universities and campuses. Not used by app code.
import type { AdminUniversity, Campus, UniversityDb } from "@/lib/admin-universities";

const publicUniversities: {
  id: string;
  short: string;
  name: string;
  city: string;
  logo: string;
}[] = [
  {
    id: "unza",
    short: "UNZA",
    name: "University of Zambia",
    city: "Lusaka",
    logo: "https://www.unza.zm/sites/default/files/Unza%20Logo%20sm_0.png",
  },
  {
    id: "cbu",
    short: "CBU",
    name: "Copperbelt University",
    city: "Kitwe",
    logo: "https://www.cbu.ac.zm/images/cbu.webp",
  },
  {
    id: "unilus",
    short: "UNILUS",
    name: "University of Lusaka",
    city: "Lusaka",
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR6hoak0oL9VYRey17B3FMitsrcG1LZBPySEucJzfSAqA&s=10",
  },
  {
    id: "mulungushi",
    short: "MU",
    name: "Mulungushi University",
    city: "Kabwe",
    logo: "https://www.mu.ac.zm/static/assets/images/logo.png",
  },
  {
    id: "cavendish",
    short: "CUZ",
    name: "Cavendish University Zambia",
    city: "Lusaka",
    logo: "https://www.cavendishza.org/wp-content/themes/CUU_wp_2024-child/img/logo.png",
  },
  {
    id: "zcas",
    short: "ZCAS",
    name: "ZCAS University",
    city: "Lusaka",
    logo: "https://zcasu.edu.zm/images/zcasu/logo-shield-transparent.png",
  },
  {
    id: "chreso",
    short: "CU",
    name: "Chreso University",
    city: "Lusaka",
    logo: "https://chresouniversity.edu.zm/wp-content/uploads/2020/08/CU-Logo.png",
  },
  {
    id: "northrise",
    short: "NU",
    name: "Northrise University",
    city: "Ndola",
    logo: "https://northrise.edu.zm/wp-content/uploads/2021/01/NR_Logo_Retina.png",
  },
  {
    id: "mukuba",
    short: "MKU",
    name: "Mukuba University",
    city: "Kitwe",
    logo: "https://mukuba.edu.zm/wp-content/uploads/2020/11/cropped-MukubaLogo.png",
  },
  {
    id: "kwame-nkrumah",
    short: "KNU",
    name: "Kwame Nkrumah University",
    city: "Kabwe",
    logo: "https://www.nkrumah.edu.zm/home/assets/img/logo.png",
  },
];

const SEEDED = "2026-08-01T08:00:00Z";
const campus = (
  universityId: string,
  slug: string,
  name: string,
  city: string,
  lat: number,
  lng: number,
): Campus => ({
  id: `${universityId}-${slug}`,
  universityId,
  name,
  city,
  lat,
  lng,
  createdAt: SEEDED,
  updatedAt: SEEDED,
});

function build(): UniversityDb {
  return {
    universities: publicUniversities.map((u) => ({
      id: u.id,
      name: u.name,
      short: u.short,
      logo: u.logo,
      city: u.city,
      active: true,
      createdAt: SEEDED,
      updatedAt: SEEDED,
    })),
    campuses: [
      campus("unza", "great-east-road", "Great East Road", "Lusaka", -15.3925, 28.3283),
      campus("unza", "ridgeway", "Ridgeway", "Lusaka", -15.4305, 28.3135),
      campus("cbu", "riverside", "Riverside", "Kitwe", -12.8029, 28.241),
      campus("cbu", "ndola-medicine", "School of Medicine, Ndola", "Ndola", -12.97, 28.635),
      campus("unilus", "main", "Main campus, Alick Nkhata Road", "Lusaka", -15.4045, 28.3075),
      campus("mulungushi", "great-north-road", "Great North Road", "Kabwe", -14.293, 28.552),
      campus("cavendish", "villa-elizabetta", "Villa Elizabetta", "Lusaka", -15.384, 28.276),
      campus("cavendish", "longacres", "Longacres", "Lusaka", -15.415, 28.3085),
      campus("zcas", "dedan-kimathi", "Dedan Kimathi Road", "Lusaka", -15.418, 28.287),
      campus("chreso", "makeni", "Makeni", "Lusaka", -15.473, 28.255),
      campus("northrise", "ndola", "Ndola", "Ndola", -12.925, 28.61),
      campus("mukuba", "itimpi", "Itimpi", "Kitwe", -12.83, 28.18),
      campus("kwame-nkrumah", "kabwe", "Kabwe", "Kabwe", -14.444, 28.452),
    ],
  };
}

export const universitiesFixture: UniversityDb = build();
export const universityList: AdminUniversity[] = universitiesFixture.universities;
