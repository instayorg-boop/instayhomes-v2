// Mapbox address search (Geocoding v6) for the admin listing form. Browser-safe: it uses a PUBLIC
// Mapbox token (pk.…) from VITE_MAPBOX_TOKEN, restricted to the site's URLs in the Mapbox dashboard.
export type Place = {
  /** Short line: "Kabulonga Road, Lusaka, Zambia". */
  label: string;
  /** Neighbourhood / locality, for the listing's Area. */
  area: string;
  city: string;
  lat: number;
  lng: number;
};

export const mapboxToken = (): string => import.meta.env["VITE_MAPBOX_TOKEN"] ?? "";

type Ctx = { name?: string };
type Feature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    place_formatted?: string;
    context?: {
      neighborhood?: Ctx;
      locality?: Ctx;
      district?: Ctx;
      place?: Ctx;
    };
  };
};

/** Pure: Mapbox features to our short places. Features without coordinates are dropped. */
export function toPlaces(features: Feature[]): Place[] {
  const out: Place[] = [];
  for (const f of features) {
    const [lng, lat] = f.geometry?.coordinates ?? [];
    const p = f.properties;
    if (typeof lng !== "number" || typeof lat !== "number" || !p?.name) continue;
    const c = p.context ?? {};
    const city = c.place?.name ?? c.district?.name ?? "";
    const area = c.neighborhood?.name ?? c.locality?.name ?? p.name;
    out.push({
      label: [p.name, p.place_formatted].filter(Boolean).join(", "),
      area,
      city,
      lat,
      lng,
    });
  }
  return out;
}

export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const token = mapboxToken();
  if (!token || q.trim().length < 3) return [];
  const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
  url.searchParams.set("q", q.trim());
  url.searchParams.set("autocomplete", "true");
  url.searchParams.set("limit", "5");
  url.searchParams.set("language", "en");
  url.searchParams.set("types", "address,street,neighborhood,locality,place,poi");
  url.searchParams.set("access_token", token);
  const res = await fetch(url, signal ? { signal } : {});
  if (!res.ok) throw new Error("Address search failed");
  const body = (await res.json()) as { features?: Feature[] };
  return toPlaces(body.features ?? []);
}
