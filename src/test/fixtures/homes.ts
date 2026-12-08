// Test fixture: a few made-up homes. Not used by app code; tests seed or pass them in explicitly.
import type { Home, Photo, Room } from "@/lib/homes";

const photo = (name: string): Photo => ({ src: `https://fixtures.test/${name}.jpg`, alt: name });

const room = (
  id: string,
  price: number,
  availableRooms: number,
  extra: Partial<Room> = {},
): Room => ({
  id,
  name: `Room ${id}`,
  shortName: id,
  price,
  size: "15 m²",
  bed: "Double bed",
  floor: "Ground floor",
  available: availableRooms > 0 ? "Available now" : "Fully booked",
  availableRooms,
  description: "",
  features: [],
  images: [1, 2, 3].map((n) => photo(`${id}-${n}`)),
  ...extra,
});

const landlord = { firstName: "Test", photo: "", years: 1, whatsapp: "", phone: "" };

/** A three-room house with one room per price, deposit and availability. */
export const fixtureHome: Home = {
  id: "aurora-house",
  title: "Fixture house",
  shortTitle: "Fixture house",
  area: "Fixtureville",
  city: "Lusaka",
  type: "Boarding house",
  gender: "mixed",
  rating: "4.0",
  status: "listed",
  universities: [{ id: "unza", distance: "1.4 km" }],
  photos: [photo("home-1"), photo("home-2")],
  rooms: [
    room("aurora", 2500, 3, { deposit: "month" }),
    room("linden", 2800, 2, { deposit: 1500 }),
    room("willow", 2200, 1, { deposit: 500 }),
  ],
  about: "A fixture home for tests.",
  deposit: "1 month's rent",
  minStay: "1 semester",
  bills: "Included",
  landlordVerified: true,
  landlord,
};

export const fixtureHomes: Home[] = [
  fixtureHome,
  {
    ...fixtureHome,
    id: "fixture-hostel",
    title: "Fixture hostel",
    shortTitle: "Fixture hostel",
    area: "Hostelton",
    city: "Kitwe",
    type: "Hostel",
    gender: "female",
    universities: [{ id: "cbu", distance: "0.8 km" }],
    rooms: [room("shared", 950, 6, { sharing: 3 }), room("single", 1500, 1)],
  },
  {
    ...fixtureHome,
    id: "fixture-removed",
    title: "Fixture removed home",
    shortTitle: "Fixture removed",
    status: "removed",
    rooms: [room("only", 2600, 0)],
  },
];
