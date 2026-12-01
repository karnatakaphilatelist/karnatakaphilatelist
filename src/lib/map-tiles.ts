/**
 * Map layer configuration.
 *
 * The base map is our own: a Karnataka + Tamil Nadu extract of OpenStreetMap, stored as a single
 * PMTiles file in /public/tiles and drawn in the browser (protomaps-leaflet). No API key, no
 * monthly quota. If that file cannot be read, the map falls back to the free OpenStreetMap tile
 * servers, which are fine for a short outage but not meant for heavy use.
 *
 * The file is cut by the "Build map tiles" GitHub workflow from the open Protomaps build.
 */

export const VECTOR_TILES_URL = "/tiles/south-india.pmtiles";

export const MAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &middot; <a href="https://protomaps.com">Protomaps</a>';

export interface RasterConfig {
  kind: "raster";
  url: string;
  attribution: string;
  maxZoom: number;
}

export type TileSource =
  | { kind: "vector"; url: string; attribution: string; maxZoom: number }
  | RasterConfig;

/** Free OpenStreetMap tile server: fallback only. Rate-limited, no SLA. */
export const osmFallback: RasterConfig = {
  kind: "raster",
  url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
};

export const vectorSource: TileSource = {
  kind: "vector",
  url: VECTOR_TILES_URL,
  attribution: MAP_ATTRIBUTION,
  maxZoom: 20,
};

/**
 * Checks that our tile file can be read (a one-byte range request, which is how the viewer
 * reads it) and otherwise returns the OpenStreetMap fallback. A network failure keeps the
 * vector map: the browser will retry as the person pans.
 */
export async function resolveTileSource(
  fetchFn: typeof fetch = fetch
): Promise<TileSource> {
  try {
    const res = await fetchFn(VECTOR_TILES_URL, {
      headers: { Range: "bytes=0-0" },
    });
    if (res.status >= 400) return osmFallback;
  } catch {
    // Offline or blocked: leave the choice as it is.
  }
  return vectorSource;
}
