// Browser-safe Mapbox Search Box helpers. Only a URL-restricted public token (pk.) belongs here.
export type Place = {
  /** Short line: "Kabulonga Road, Lusaka, Zambia". */
  label: string;
  /** Neighbourhood / locality, for the listing's Area. */
  area: string;
  city: string;
  lat: number;
  lng: number;
};

export type PlaceSuggestion = {
  id: string;
  label: string;
  featureType: string;
  place?: Place;
};

export type LocalPlaceOption = {
  place: Place;
  searchText?: string;
};

export const isPublicMapboxToken = (value: string): boolean => value.trim().startsWith("pk.");

export const mapboxToken = (): string => {
  const token = import.meta.env["VITE_MAPBOX_TOKEN"] ?? "";
  return isPublicMapboxToken(token) ? token.trim() : "";
};

export class MapboxSearchError extends Error {
  constructor(status: number, message?: string) {
    super(
      message ??
        (status === 401 || status === 403
          ? "Mapbox rejected the public token. Check its Search Box access and allowed website URLs."
          : status === 429
            ? "Mapbox address search is rate-limited right now. Try again shortly."
            : status === 422
              ? "Mapbox rejected this search. Try an address, street, neighborhood or place name."
              : `Mapbox address search failed (HTTP ${status}). Try again shortly.`),
    );
    this.name = "MapboxSearchError";
  }
}

type Ctx = { name?: string };
type Feature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    name_preferred?: string;
    full_address?: string;
    place_formatted?: string;
    context?: {
      neighborhood?: Ctx;
      locality?: Ctx;
      district?: Ctx;
      place?: Ctx;
    };
  };
};

type SearchBoxSuggestion = {
  mapbox_id?: string;
  name?: string;
  name_preferred?: string;
  full_address?: string;
  place_formatted?: string;
  feature_type?: string;
};

function placeLabel(name: string, formatted?: string): string {
  const seen = new Set<string>();
  return [name, ...(formatted?.split(",") ?? [])]
    .map((part) => part.trim())
    .filter((part) => {
      const normalized = part.toLocaleLowerCase();
      if (!part || seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    })
    .join(", ");
}

/** Pure: Search Box suggestions to display rows. */
export function toPlaceSuggestions(suggestions: SearchBoxSuggestion[]): PlaceSuggestion[] {
  return suggestions.flatMap((suggestion) => {
    const name = suggestion.name_preferred ?? suggestion.name;
    if (!suggestion.mapbox_id || !name) return [];
    return [
      {
        id: suggestion.mapbox_id,
        label: placeLabel(name, suggestion.full_address ?? suggestion.place_formatted),
        featureType: suggestion.feature_type ?? "place",
      },
    ];
  });
}

export function matchLocalPlaces(query: string, places: readonly LocalPlaceOption[]): Place[] {
  const term = query.trim().toLocaleLowerCase();
  if (term.length < 3) return [];
  return places
    .filter(({ place, searchText }) =>
      [place.label, place.area, place.city, searchText ?? ""].some((value) =>
        value.toLocaleLowerCase().includes(term),
      ),
    )
    .map(({ place }) => place)
    .slice(0, 5);
}

/** Pure: retrieved Mapbox features to places. Features without coordinates are dropped. */
export function toPlaces(features: Feature[]): Place[] {
  const out: Place[] = [];
  for (const feature of features) {
    const [lng, lat] = feature.geometry?.coordinates ?? [];
    const properties = feature.properties;
    if (
      typeof lng !== "number" ||
      typeof lat !== "number" ||
      !Number.isFinite(lng) ||
      !Number.isFinite(lat) ||
      !properties
    )
      continue;
    const name = properties.name_preferred ?? properties.name;
    if (!name) continue;

    const context = properties.context ?? {};
    out.push({
      label: placeLabel(name, properties.full_address ?? properties.place_formatted),
      area: context.neighborhood?.name ?? context.locality?.name ?? name,
      city: context.place?.name ?? context.district?.name ?? "",
      lat,
      lng,
    });
  }
  return out;
}

export function buildSuggestionsUrl(q: string, token: string, sessionToken: string): URL {
  const url = new URL("https://api.mapbox.com/search/searchbox/v1/suggest");
  url.searchParams.set("q", q.trim());
  url.searchParams.set("access_token", token);
  url.searchParams.set("session_token", sessionToken);
  url.searchParams.set("country", "ZM");
  url.searchParams.set("language", "en");
  url.searchParams.set("limit", "5");
  url.searchParams.set("types", "poi,address,street,neighborhood,locality,place,city");
  return url;
}

export function buildRetrieveUrl(mapboxId: string, token: string, sessionToken: string): URL {
  const url = new URL(
    `https://api.mapbox.com/search/searchbox/v1/retrieve/${encodeURIComponent(mapboxId)}`,
  );
  url.searchParams.set("access_token", token);
  url.searchParams.set("session_token", sessionToken);
  return url;
}

export async function searchPlaces(
  q: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  const token = mapboxToken();
  if (!token || q.trim().length < 3) return [];
  const response = await fetch(
    buildSuggestionsUrl(q, token, sessionToken),
    signal ? { signal } : {},
  );
  if (!response.ok) throw new MapboxSearchError(response.status);
  const body = (await response.json()) as { suggestions?: SearchBoxSuggestion[] };
  return toPlaceSuggestions(body.suggestions ?? []);
}

export async function retrievePlace(
  mapboxId: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<Place> {
  const token = mapboxToken();
  if (!token) throw new MapboxSearchError(401);
  const response = await fetch(
    buildRetrieveUrl(mapboxId, token, sessionToken),
    signal ? { signal } : {},
  );
  if (!response.ok) throw new MapboxSearchError(response.status);
  const body = (await response.json()) as { features?: Feature[] };
  const place = toPlaces(body.features ?? [])[0];
  if (!place) {
    throw new MapboxSearchError(
      200,
      "Mapbox returned no coordinates for that result. Try another place.",
    );
  }
  return place;
}
