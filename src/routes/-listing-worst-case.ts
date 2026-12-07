// Dev-only stress-test data for /listing (the leading "-" keeps this file out of the route tree).
// /listing?data=worst | empty (everything booked out) | one (a single room type).
import type { DataMode } from "./-search-worst-case";
import type { Home, Room } from "@/lib/homes";

const image = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=85`;

const worstRooms: Room[] = [
  {
    id: "sonnenblume",
    name: "Room 1 · The big en-suite room at the back with the garden door",
    shortName: "The big en-suite room at the back with the garden door",
    price: 4200,
    size: "24 m²",
    bed: "King bed",
    floor: "Ground floor, garden side",
    available: "Available now",
    availableRooms: 1,
    description: "",
    features: [],
    images: [
      { src: image("photo-1505693416388-ac5ce068fe85"), alt: "En-suite bedroom" },
      { src: image("photo-0000000000000-doesnotexist"), alt: "Broken photo" },
    ],
  },
  {
    id: "linden",
    name: "Room 2 · Linden",
    shortName: "Linden",
    price: 2800,
    size: "20 m²",
    bed: "Queen bed",
    floor: "3rd floor",
    available: "Available from 1 Feb",
    availableRooms: 0,
    description: "",
    features: [],
    images: [{ src: image("photo-1616594039964-ae9021a400a0"), alt: "Linden bedroom" }],
  },
  {
    id: "o",
    name: "Room 3 · B",
    shortName: "B",
    price: 45000,
    size: "9 m²",
    bed: "Single bed",
    floor: "5th floor (no lift)",
    available: "Available from 15 Jan",
    availableRooms: 12,
    description: "",
    features: [],
    images: [],
  },
];

// More room types than fit, so "Show all" appears.
const manyRooms: Room[] = [
  ...worstRooms,
  ...Array.from({ length: 6 }, (_, i): Room => ({
    ...worstRooms[1]!,
    id: `extra-${i}`,
    name: `Room ${i + 4} · Extra`,
    shortName:
      i === 0 ? "Supercalifragilisticexpialidocious-room-with-no-spaces-at-all" : `Extra ${i + 4}`,
    availableRooms: i % 2,
    bed: i === 1 ? "" : "Single bed",
    floor: i === 2 ? "" : "1st floor",
  })),
];

const worstAbout = `A bright, secure house on a quiet street a short walk from campus. Cook in the shared kitchen, study in the lounge, or retreat to your own room.

Shops and minibuses are a few minutes away, the borehole means water never runs out, and solar keeps the lights and Wi-Fi on during load-shedding. The landlord lives two doors down and answers quickly.

Rent covers water, electricity up to 200 units a month, Wi-Fi and weekly cleaning of the shared areas. Visitors are welcome until 20:00. https://example.com/a-very-long-link-pasted-by-the-landlord-with-no-spaces-at-all-to-see-if-it-wraps`;

export function pickListing<T extends Home>(mode: DataMode, demo: T): T {
  if (mode === "worst") {
    return {
      ...demo,
      title:
        "Bright and spacious shared student house with borehole water, solar backup and a study room near the UNZA Great East Road campus",
      area: "Chudleigh-Kabulonga-Woodlands Extension, behind the filling station",
      rooms: manyRooms,
      about: worstAbout,
      deposit: "1 month's rent plus a K500 refundable breakage deposit paid on move-in",
      minStay: "1 full academic year (two semesters)",
      bills:
        "Water and Wi-Fi included. Electricity is prepaid: each room has its own meter and tokens are bought by the tenant.",
      universities: [
        { id: "unza", distance: "1.4 km" },
        { id: "chreso", distance: "4.1 km" },
        { id: "unilus", distance: "6.2 km" },
        { id: "cavendish", distance: "7.8 km" },
        { id: "zcas", distance: "8.0 km" },
        { id: "made-up-college", distance: "12.5 km by minibus" },
      ],
      offers: [
        "Wi-Fi",
        "Shared kitchen",
        "Laundry area",
        "Furnished rooms",
        "Common room",
        "Secure gate and guard",
        "Weekly cleaning of shared areas",
        "Borehole water",
        "Solar backup for lights and Wi-Fi during load-shedding",
        "Parking for one car per room",
        "Study room open 24 hours",
        "DSTV in the lounge",
      ],
      rules: [
        "Move in from 08:00",
        "Gate closes at 22:00",
        "No smoking inside",
        "Quiet hours: 22:00–06:00",
        "No pets",
        "Visitors until 20:00",
        "No cooking in bedrooms, please use the shared kitchen",
        "Overnight guests need the landlord's OK",
      ],
      landlord: {
        ...demo.landlord,
        firstName: "Mwansa-Chilufya Bwalya-Mulenga",
        photo: "https://images.unsplash.com/photo-0000000000000-doesnotexist",
        years: 0,
        whatsapp: "0971234545123",
      },
    };
  }
  if (mode === "empty") {
    // Everything booked out, and every optional field missing.
    const { video: _video, ...withoutVideo } = demo;
    return {
      ...(withoutVideo as T),
      rooms: demo.rooms.map((room) => ({
        ...room,
        availableRooms: 0,
        images: [],
        bed: "",
        floor: "",
      })),
      photos: [],
      universities: [],
      about: "",
      deposit: "",
      minStay: "",
      bills: "",
      offers: [],
      rules: [],
      landlord: { ...demo.landlord, firstName: "", photo: "", whatsapp: "", phone: "" },
    };
  }
  if (mode === "one") return { ...demo, rooms: demo.rooms.slice(0, 1) };
  return demo;
}
