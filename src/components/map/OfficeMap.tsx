"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  clusterProgress,
  getClusterIcon,
  getPinIcon,
} from "@/components/map/pin-icons";
import { clusterPoints } from "@/lib/cluster";
import { MAP_START_CENTER, MAP_START_ZOOM } from "@/lib/constants";
import { hasCoordinates } from "@/lib/office-status";
import { VectorTileLayer } from "@/components/map/VectorTileLayer";
import { resolveTileSource, vectorSource, type TileSource } from "@/lib/map-tiles";
import type { Coordinates, OfficeWithStatus } from "@/types";

interface OfficeMapProps {
  offices: OfficeWithStatus[];
  selectedId: number | null;
  userLocation: Coordinates | null;
  onSelect: (officeId: number) => void;
  /** Called once the map has been built and is on screen. */
  onReady?: () => void;
  /** False while another tab is showing; the map is hidden (display:none), not unmounted. */
  active?: boolean;
  /** True while the office detail sheet is covering most of the map. */
  detailOpen?: boolean;
}

const FOCUS_ZOOM = 12;
const NEAR_ME_ZOOM = 11;

/** The map screen is hidden, not destroyed, between visits; tell Leaflet when it gets its size back. */
function KeepSized({
  active,
  detailOpen,
}: {
  active: boolean;
  detailOpen: boolean;
}) {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);
  // Belt-and-braces: some WebViews don't reliably fire ResizeObserver when an
  // ancestor's `hidden` (display:none) is removed, which left the map blank
  // (stale 0x0 size, tiles pruned for an empty viewport) after switching tabs
  // and back. Re-measure explicitly whenever this screen becomes active again.
  useEffect(() => {
    if (active) map.invalidateSize();
  }, [active, map]);
  // Same belt-and-braces, for closing the office detail sheet instead of a tab
  // switch: some WebViews leave the tile grid stale after the sheet (which
  // covers most of the map) closes, even though the map's own container never
  // actually changes size. Re-measuring is a cheap no-op when it wasn't needed.
  useEffect(() => {
    if (!detailOpen) map.invalidateSize();
  }, [detailOpen, map]);
  return null;
}

/** Moves the camera in response to selection and location changes. */
function MapViewport({
  offices,
  selectedId,
  userLocation,
}: Pick<OfficeMapProps, "offices" | "selectedId" | "userLocation">) {
  const map = useMap();
  const hasFitted = useRef(false);

  // Fit the pins that are showing, whenever the set changes (a filter, a search, another state).
  // The very first fit yields to a linked office, which the next effect flies to.
  const shown = offices.map((office) => office.id).join(",");
  useEffect(() => {
    const points = offices
      .filter(hasCoordinates)
      .map((office): [number, number] => [office.lat, office.lng]);
    if (points.length === 0) return;
    const first = !hasFitted.current;
    hasFitted.current = true;
    if (first && selectedId !== null) return;
    // Leave room for the search bar above and the list sheet below.
    const room = {
      paddingTopLeft: [40, 130] as [number, number],
      paddingBottomRight: [40, 160] as [number, number],
    };
    // On first mount the container can still report a stale/zero size (its height
    // depends on layout that hasn't settled yet), which makes Leaflet compute a far
    // too-zoomed-out fit. Re-measure right before fitting so the first fit always
    // lands on Karnataka, not a whole-India view.
    map.invalidateSize();
    const fit = () => {
      if (points.length > 1) map.fitBounds(points, { ...room, animate: !first });
      else map.flyTo(points[0], FOCUS_ZOOM, { duration: 0.6 });
    };
    if (first) requestAnimationFrame(fit);
    else fit();
    // Only when the set of pins changes, not when a pin's status does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, shown]);

  useEffect(() => {
    if (selectedId === null) return;
    const office = offices.find((candidate) => candidate.id === selectedId);
    if (office && hasCoordinates(office)) {
      map.flyTo([office.lat, office.lng], Math.max(map.getZoom(), FOCUS_ZOOM), {
        duration: 0.6,
      });
    }
    // Only re-centre when the selection changes, not when statuses update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selectedId]);

  useEffect(() => {
    if (userLocation) {
      map.flyTo([userLocation.lat, userLocation.lng], NEAR_ME_ZOOM, {
        duration: 0.8,
      });
    }
  }, [map, userLocation]);

  return null;
}

/** Pins for each post office; nearby ones merge into numbered bubbles until you zoom in. */
function OfficeMarkers({
  offices,
  selectedId,
  onSelect,
}: Pick<OfficeMapProps, "offices" | "selectedId" | "onSelect">) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const located = useMemo(() => offices.filter(hasCoordinates), [offices]);
  const byId = useMemo(
    () => new Map(located.map((office) => [office.id, office])),
    [located]
  );
  const clusters = useMemo(
    () =>
      clusterPoints(
        located.map(({ id, lat, lng }) => ({ id, lat, lng })),
        zoom,
        64,
        new Set(selectedId === null ? [] : [selectedId])
      ),
    [located, zoom, selectedId]
  );

  return (
    <>
      {clusters.map((cluster) => {
        if (cluster.ids.length > 1) {
          return (
            <Marker
              key={`c${cluster.key}-${cluster.ids.length}`}
              position={[cluster.lat, cluster.lng]}
              icon={getClusterIcon(
                cluster.ids.length,
                clusterProgress(
                  cluster.ids.filter((id) => byId.get(id)?.status === "visited")
                    .length,
                  cluster.ids.length
                )
              )}
              title={`${cluster.ids.length} post offices, ${
                cluster.ids.filter((id) => byId.get(id)?.status === "visited")
                  .length
              } stamped`}
              eventHandlers={{
                click: () => {
                  const bounds = cluster.ids
                    .map((id) => byId.get(id))
                    .filter((office) => office !== undefined)
                    .map((office): [number, number] => [
                      office.lat,
                      office.lng,
                    ]);
                  map.flyToBounds(bounds, {
                    padding: [70, 70],
                    maxZoom: 14,
                    duration: 0.6,
                  });
                },
              }}
            />
          );
        }
        const office = byId.get(cluster.ids[0]);
        if (!office) return null;
        const selected = office.id === selectedId;
        return (
          <Marker
            key={office.id}
            position={[office.lat, office.lng]}
            icon={getPinIcon(office.status, selected)}
            zIndexOffset={selected ? 1000 : 0}
            title={office.name}
            eventHandlers={{ click: () => onSelect(office.id) }}
          >
            <Tooltip direction="top" offset={[0, -12]}>
              {office.name}
            </Tooltip>
          </Marker>
        );
      })}
    </>
  );
}

export function OfficeMap({
  offices,
  selectedId,
  userLocation,
  onSelect,
  onReady,
  active = true,
  detailOpen = false,
}: OfficeMapProps) {
  const [tiles, setTiles] = useState<TileSource>(vectorSource);
  // Use the free OpenStreetMap servers if our own tile file cannot be read.
  useEffect(() => {
    let cancelled = false;
    resolveTileSource().then((config) => {
      if (!cancelled) setTiles(config);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <MapContainer
      center={[MAP_START_CENTER.lat, MAP_START_CENTER.lng]}
      zoom={MAP_START_ZOOM}
      // Karnataka's bounding box rarely lands on a whole zoom level: with the
      // default integer-only zoom, fitBounds has to round down to the nearest
      // whole level to keep every pin on screen, which can show nearly double
      // the intended area (most of South India instead of just the state).
      // Fractional zoom lets the initial fit hug the real bounds.
      zoomSnap={0.25}
      className="kp-map size-full"
      zoomControl={false}
      whenReady={onReady}
    >
      {tiles.kind === "vector" ? (
        <VectorTileLayer url={tiles.url} attribution={tiles.attribution} />
      ) : (
        <TileLayer
          attribution={tiles.attribution}
          url={tiles.url}
          maxZoom={tiles.maxZoom}
        />
      )}
      <ZoomControl position="topleft" />
      <KeepSized active={active} detailOpen={detailOpen} />
      <MapViewport
        offices={offices}
        selectedId={selectedId}
        userLocation={userLocation}
      />

      <OfficeMarkers
        offices={offices}
        selectedId={selectedId}
        onSelect={onSelect}
      />

      {userLocation ? (
        <CircleMarker
          center={[userLocation.lat, userLocation.lng]}
          radius={8}
          pathOptions={{
            color: "#ffffff",
            weight: 3,
            fillColor: "#1b73b3",
            fillOpacity: 1,
          }}
        >
          <Tooltip>You are here</Tooltip>
        </CircleMarker>
      ) : null}
    </MapContainer>
  );
}
