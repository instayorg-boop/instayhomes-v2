import type { Room } from "@/lib/homes";
import { planById } from "@/lib/plus";

/** Contacting a listing starts with the advertised entry-level pass; explicit choices win. */
export function contactPlan(id?: string) {
  const plan = planById(id) ?? planById("self-service");
  if (!plan) throw new Error("Self-service plan is missing");
  return plan;
}

/** Approximation only: 4 km/h, not a verified route or transport timetable. */
export function walkingMinutes(distance: string): number | null {
  const match = /^\s*(\d+(?:\.\d+)?)\s*km\s*$/i.exec(distance);
  if (!match?.[1]) return null;
  const km = Number(match[1]);
  return km > 0 ? Math.max(1, Math.round(km * 15)) : null;
}

export function roomPriceBasis(room: Pick<Room, "sharing">) {
  return (room.sharing ?? 1) > 1 ? "per person / month" : "per private room / month";
}

export function cardPriceBasis(rooms: { price: number; sharing: number }[] | undefined, price: number) {
  const cheapest = rooms?.filter((room) => room.price === price);
  if (!cheapest?.length) return "Room prices / month";
  const shared = cheapest.some((room) => room.sharing > 1);
  const privateRoom = cheapest.some((room) => room.sharing <= 1);
  return shared && privateRoom ? "See room options for price details" : shared ? "Per person in a shared room / month" : "Per private room / month";
}