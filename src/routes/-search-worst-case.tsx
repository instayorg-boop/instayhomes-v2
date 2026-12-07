// Dev-only stress-test data for /search and /listing (the leading "-" keeps this file out of the
// route tree). Open ?data=worst | empty | one | loading | error to see each state. Never in production.
import { useEffect, useState } from "react";
import type { HomeCard } from "@/lib/homes";

export type DataMode = "demo" | "worst" | "empty" | "one" | "loading" | "error";

const modes: DataMode[] = ["demo", "worst", "empty", "one", "loading", "error"];
const labels: Record<DataMode, string> = {
  demo: "Demo data",
  worst: "Worst case",
  empty: "Empty",
  one: "One",
  loading: "Loading",
  error: "Error",
};

const pic = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=700&q=80`;

const worstCase: HomeCard[] = [
  {
    id: "kalundu-house",
    title:
      "Bright self-contained two-bedroom apartment with balcony, borehole water and solar backup near the UNZA Great East Road campus",
    area: "Kalundu, Lusaka",
    type: "Apartment",
    price: 45000,
    size: "54 m²",
    available: "Available from 1 Feb",
    availableRooms: 1,
    rating: "4.8",
    image: pic("photo-1522708323590-d24dbb6b0267"),
  },
  {
    id: "great-east-road-hostel",
    title: "Room",
    area: "Munali, Lusaka",
    type: "Hostel",
    price: 200,
    size: "9 m²",
    available: "Available now",
    availableRooms: 0,
    rating: "4.9",
    image: pic("photo-1505693416388-ac5ce068fe85"),
  },
  {
    id: "chudleigh-rooms",
    title:
      "Boarding house rooms off Chudleigh Road behind the Kabulonga Shopping Centre filling station",
    area: "Chudleigh-Kabulonga-Woodlands Extension, Lusaka",
    type: "Boarding house",
    price: 2600,
    size: "17 m²",
    available: "Available from 15 Jan",
    availableRooms: 1,
    rating: "",
    image: pic("photo-0000000000000-doesnotexist"),
  },
  {
    id: "ibex-hill-room",
    title: "Room with en-suite in Ibex Hill",
    area: "Ibex Hill, Lusaka",
    type: "Boarding house",
    price: 2600,
    size: "17 m²",
    available: "Available now",
    availableRooms: 0,
    rating: "4.7",
    image: pic("photo-1618773928121-c32242e63f39"),
    removed: true,
  },
  {
    id: "riverside-hostel",
    title: "Riverside student hostel",
    area: "Riverside, Kitwe",
    type: "Hostel",
    price: 950,
    size: "20 m²",
    available: "Available now",
    availableRooms: 24,
    rating: "4.6",
    image: pic("photo-1560184897-ae75f418493e"),
  },
];

export function pickDataset(mode: DataMode, demo: HomeCard[]): HomeCard[] {
  if (mode === "worst") return worstCase;
  if (mode === "empty") return [];
  if (mode === "one") return demo.slice(0, 1);
  return demo;
}

/** Reads ?data= after mount (so server and client render the same first frame). Dev only. */
export function useDataMode(): DataMode {
  const [mode, setMode] = useState<DataMode>("demo");
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const value = new URLSearchParams(window.location.search).get("data") as DataMode | null;
    if (value && modes.includes(value)) setMode(value);
  }, []);
  return mode;
}

/** Keeps the page's other search params (e.g. ?home= or ?university=) when switching modes. */
function hrefFor(mode: DataMode) {
  if (typeof window === "undefined") return "?";
  const params = new URLSearchParams(window.location.search);
  if (mode === "demo") params.delete("data");
  else params.set("data", mode);
  const query = params.toString();
  return query ? `?${query}` : "?";
}

export function DataToggle({ mode }: { mode: DataMode }) {
  if (!import.meta.env.DEV || mode === "demo") return null;
  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-16px)] -translate-x-1/2 gap-0.5 overflow-x-auto rounded-full bg-neutral-200 p-1 font-[system-ui] text-xs shadow">
      {modes.map((m) => (
        <a
          key={m}
          href={hrefFor(m)}
          className={`whitespace-nowrap rounded-full px-3 py-1.5 ${m === mode ? "bg-white text-black shadow-sm" : "text-neutral-600"}`}
        >
          {labels[m]}
        </a>
      ))}
    </div>
  );
}
