"use client";

import "leaflet/dist/leaflet.css";

import type { Map as LeafletMap } from "leaflet";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

import type { Venue } from "../lib/picks";

export interface MapPoint {
  id: string;
  latitude: number;
  longitude: number;
  kind: Venue["kind"];
  name: string;
  /** Shown under the name in the popup (e.g. "10:30 · Lunch"). */
  detail?: string;
  /** A stop number on a day route. */
  order?: number;
  /** Voyager chose it, or the traveler picked it. */
  emphasis?: "voyager" | "picked";
}

const KIND_COLOR: Record<Venue["kind"], string> = {
  hotel: "bg-ocean-700",
  restaurant: "bg-sunset-600",
  place: "bg-lagoon-600",
};

/** Marker markup. Only fixed strings and numbers; names never go in here. */
function markerHtml(point: MapPoint): string {
  const ring =
    point.emphasis === "picked"
      ? "ring-[3px] ring-ocean-300"
      : point.emphasis === "voyager"
        ? "ring-[3px] ring-sunset-200"
        : "ring-2 ring-white";
  const size =
    point.order !== undefined ? "size-8" : point.emphasis ? "size-6" : "size-4";

  return `<span class="${cn(
    "flex items-center justify-center rounded-full text-xs font-bold text-white shadow-card",
    KIND_COLOR[point.kind],
    ring,
    size,
  )}">${point.order !== undefined ? String(point.order) : ""}</span>`;
}

/** Marker size in px, matching the classes above. */
const markerSize = (point: MapPoint) =>
  point.order !== undefined ? 32 : point.emphasis ? 24 : 16;

/**
 * The points to frame: drop far outliers (an airport hotel, a day-trip
 * sight) so the cluster where most of the trip happens stays readable.
 * They are still drawn; zooming out shows them.
 */
export function framePoints(points: [number, number][]): [number, number][] {
  if (points.length < 5) return points;

  const median = (values: number[]) =>
    [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;
  const lat = median(points.map((p) => p[0]));
  const lng = median(points.map((p) => p[1]));
  const distance = (p: [number, number]) =>
    Math.hypot(p[0] - lat, (p[1] - lng) * Math.cos((lat * Math.PI) / 180));
  const typical = median(points.map(distance)) || 0.005;

  return points.filter((p) => distance(p) <= typical * 3);
}

/** Popup content built as DOM text, so provider data can't inject markup. */
function popupContent(point: MapPoint): HTMLElement {
  const root = document.createElement("div");
  const name = document.createElement("p");
  name.className = "font-display text-base font-semibold leading-snug";
  name.textContent = point.name;
  root.append(name);

  if (point.detail) {
    const detail = document.createElement("p");
    detail.className = "text-sm text-ink-soft";
    detail.textContent = point.detail;
    root.append(detail);
  }

  return root;
}

/**
 * An OpenStreetMap map of trip venues (Leaflet; no API key). With `route`, points are joined in order as a day's
 * path. Leaflet needs `window`, so it is loaded only in the browser.
 */
export function TripMap({
  points,
  route = false,
  className,
  label,
}: {
  points: MapPoint[];
  route?: boolean;
  className?: string;
  /** Accessible description of what the map shows. */
  label: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  // Redraw only when what is shown actually changes.
  const signature = JSON.stringify(points) + String(route);

  useEffect(() => {
    let cancelled = false;

    void import("leaflet").then((L) => {
      if (cancelled || !container.current) return;

      mapRef.current?.remove();

      const map = L.map(container.current, {
        scrollWheelZoom: false,
        zoomControl: true,
        attributionControl: true,
      });
      mapRef.current = map;

      // OpenStreetMap's own tiles: free with attribution, fine for light use.
      // Busy production traffic needs a tile provider with a key (see notes).
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      const latLngs = points.map(
        (p) => [p.latitude, p.longitude] as [number, number],
      );

      if (route && latLngs.length > 1) {
        L.polyline(latLngs, {
          color: "#1d5f8a",
          weight: 3,
          opacity: 0.7,
          dashArray: "6 8",
        }).addTo(map);
      }

      for (const point of points) {
        const size = markerSize(point);

        L.marker([point.latitude, point.longitude], {
          title: point.name,
          keyboard: true,
          zIndexOffset: point.emphasis ? 500 : point.order ? 300 : 0,
          icon: L.divIcon({
            html: markerHtml(point),
            className: "",
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
            popupAnchor: [0, -size / 2],
          }),
        })
          .bindPopup(popupContent(point))
          .addTo(map);
      }

      if (latLngs.length === 1) {
        map.setView(latLngs[0]!, 15);
      } else if (latLngs.length > 1) {
        map.fitBounds(L.latLngBounds(route ? latLngs : framePoints(latLngs)), {
          padding: [36, 36],
          maxZoom: 16,
        });
      }
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  if (!points.length) return null;

  return (
    <div
      ref={container}
      role="region"
      aria-label={label}
      className={cn(
        "isolate z-0 overflow-hidden rounded-2xl border border-line bg-paper-deep shadow-soft",
        // Softer basemap colours, so the pins carry the meaning.
        "[&_.leaflet-tile-pane]:saturate-[.7] [&_.leaflet-tile-pane]:brightness-[1.03]",
        className,
      )}
    />
  );
}
