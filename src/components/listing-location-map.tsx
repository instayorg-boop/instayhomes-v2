import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMap, Marker as MapboxMarker } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { mapboxToken } from "@/lib/mapbox";

type Coordinates = { lat: number; lng: number };

export function ListingLocationMap({
  lat,
  lng,
  onChange,
}: Coordinates & { onChange: (point: Coordinates) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const markerRef = useRef<MapboxMarker | null>(null);
  const coordinatesRef = useRef({ lat, lng });
  const onChangeRef = useRef(onChange);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const token = mapboxToken();

  useEffect(() => {
    coordinatesRef.current = { lat, lng };
    const map = mapRef.current;
    if (!map || !Number.isFinite(lat) || !Number.isFinite(lng)) return;

    markerRef.current?.setLngLat([lng, lat]);
    const center = map.getCenter();
    if (Math.abs(center.lat - lat) > 0.00001 || Math.abs(center.lng - lng) > 0.00001) {
      map.easeTo({ center: [lng, lat], duration: 250 });
    }
  }, [lat, lng]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!token) {
      setMapError("Map preview is off. Set a public Mapbox pk token in VITE_MAPBOX_TOKEN.");
      return;
    }

    let cancelled = false;
    let map: MapboxMap | null = null;
    setMapReady(false);
    setMapError(null);

    void import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (cancelled || !containerRef.current) return;

        mapboxgl.accessToken = token;
        const { lat: initialLat, lng: initialLng } = coordinatesRef.current;
        map = new mapboxgl.Map({
          container: containerRef.current,
          style: "mapbox://styles/mapbox/streets-v12",
          center: [initialLng, initialLat],
          zoom: 15,
          attributionControl: true,
        });
        mapRef.current = map;

        const marker = new mapboxgl.Marker({ color: "#84cc16", draggable: true })
          .setLngLat([initialLng, initialLat])
          .addTo(map);
        markerRef.current = marker;

        marker.on("dragend", () => {
          const point = marker.getLngLat();
          onChangeRef.current({ lat: point.lat, lng: point.lng });
        });
        map.on("click", (event) => {
          marker.setLngLat(event.lngLat);
          onChangeRef.current({ lat: event.lngLat.lat, lng: event.lngLat.lng });
        });
        map.on("load", () => setMapReady(true));
        map.on("error", () => {
          setMapError(
            "Mapbox couldn't load the map. Check that the public token has Maps access and allows this website URL.",
          );
        });
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
      })
      .catch(() => {
        if (!cancelled)
          setMapError("The Mapbox map couldn't start. Refresh the page and try again.");
      });

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [token]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        role="application"
        aria-label="Mapbox map. Click to set the listing location or drag the marker."
        className="h-64 w-full overflow-hidden rounded-2xl border bg-muted"
      />
      {!mapReady && !mapError && (
        <p className="pointer-events-none absolute inset-x-3 bottom-3 rounded-lg bg-background/90 px-3 py-2 text-xs text-muted-foreground">
          Loading Mapbox map…
        </p>
      )}
      {mapError && (
        <p
          role="alert"
          className="absolute inset-x-3 bottom-3 rounded-lg bg-background/95 px-3 py-2 text-xs text-destructive shadow-sm"
        >
          {mapError}
        </p>
      )}
    </div>
  );
}
