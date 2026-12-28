import type { Room } from "@/lib/homes";
import { planById } from "@/lib/plus";

/** Contacting a listing starts with the advertised entry-level pass; explicit choices win. */
export function contactPlan(id?: string) {
  const plan = planById(id) ?? planById("self-service");
  if (!plan) throw new Error("Self-service plan is missing");
  return plan;
}

/** Approximation only: 5 km/h, not a verified route or transport timetable. */
export function walkingMinutes(distance: string): number | null {
  const match = /^\s*(\d+(?:\.\d+)?)\s*km\s*$/i.exec(distance);
  if (!match?.[1]) return null;
  const km = Number(match[1]);
  return km > 0 ? Math.max(1, Math.round(km * 12)) : null;
}

export function roomPriceBasis(room: Pick<Room, "sharing">) {
  return "per bed / month";
}

/** The longest walk worth suggesting; anything further is shown as a drive. */
export const MAX_WALK_MINUTES = 20;

/**
 * Travel time to show beside a campus distance, or "" when the distance is not plain kilometres.
 * Driving is a rough guide at about 30 km/h door to door, rounded to 5 minutes, not a live route.
 */
export function travelTimeLabel(distance: string): string {
  const walk = walkingMinutes(distance);
  if (walk === null) return "";
  if (walk <= MAX_WALK_MINUTES) return `~${walk} min walk`;
  const drive = Math.max(5, Math.round((parseFloat(distance) * 2) / 5) * 5);
  return `~${drive} min by car`;
}

/** The security deposit to show for a room; "" when neither the room nor the home says. */
export function roomDeposit(room: Pick<Room, "deposit">, homeDeposit: string) {
  if (room.deposit === undefined) return homeDeposit.trim();
  if (room.deposit === "month") return "1 month's rent";
  return room.deposit > 0 ? `K${room.deposit.toLocaleString("en")}` : "None";
}

/** Reads a plain kwacha amount such as "K500" from legacy home-level deposit text. */
export function parseKwachaAmount(value: string): number | null {
  const match = /^\s*K\s*([\d,]+(?:\.\d{1,2})?)\s*$/i.exec(value);
  if (!match?.[1]) return null;
  const amount = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(amount) ? amount : null;
}

/** Numeric deposit for currency conversion, or null when the deposit is descriptive or zero. */
export function roomDepositAmount(room: Pick<Room, "deposit">, homeDeposit: string) {
  if (typeof room.deposit === "number") return room.deposit > 0 ? room.deposit : null;
  if (room.deposit === "month") return null;
  return parseKwachaAmount(homeDeposit);
}

/** One line for the whole home, so it never contradicts the room cards. */
export function homeDepositSummary(rooms: Pick<Room, "deposit">[], homeDeposit: string) {
  const all = new Set(rooms.map((room) => roomDeposit(room, homeDeposit)));
  if (all.size > 1) return "Varies by room";
  return [...all][0] ?? homeDeposit.trim();
}

export function cardPriceBasis() {
  return "Per bed / month";
}
