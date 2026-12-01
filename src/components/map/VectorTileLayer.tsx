"use client";

import { useEffect } from "react";
import type { Layer } from "leaflet";
import { useMap } from "react-leaflet";

/** Draws the self-hosted PMTiles base map (protomaps-leaflet) onto the Leaflet map. */
export function VectorTileLayer({
  url,
  attribution,
}: {
  url: string;
  attribution: string;
}) {
  const map = useMap();
  useEffect(() => {
    let layer: Layer | null = null;
    let cancelled = false;
    import("protomaps-leaflet").then(({ leafletLayer }) => {
      if (cancelled) return;
      const created = leafletLayer({
        url,
        attribution,
        flavor: "light",
        lang: "en",
        // The file stores tiles up to zoom 11; deeper zooms enlarge them.
        maxDataZoom: 11,
        maxZoom: 20,
      });
      layer = created as unknown as Layer;
      layer.addTo(map);
    });
    return () => {
      cancelled = true;
      layer?.remove();
    };
  }, [map, url, attribution]);
  return null;
}
