"use client";

import "leaflet/dist/leaflet.css";

import type * as Leaflet from "leaflet";
import { useEffect, useRef } from "react";

import type { Stop } from "../lib/journey";

/** What the camera should do now. */
export type Camera =
  | { kind: "overview" }
  | { kind: "area"; stops: Stop[] }
  | { kind: "stop"; stop: Stop };

/** The trail in the sunset token, read from the theme. */
const trailColor = () =>
  getComputedStyle(document.documentElement)
    .getPropertyValue("--color-sunset-600")
    .trim() || "currentColor";

function pinIcon(L: typeof Leaflet, n: number, active: boolean) {
  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    // Only a number goes in here; place names never do.
    html: `<span class="journey-pin${active ? " is-active" : ""}">${n}</span>`,
  });
}

/**
 * The replay's map. Draws the trail one leg at a time as stops are reached
 * and moves the camera to follow. With reduced motion it cuts instead of
 * flying and draws legs whole.
 */
export function JourneyMap({
  stops,
  reached,
  camera,
  reducedMotion,
}: {
  /** Located stops in journey order. */
  stops: Stop[];
  /** How many of them have been reached so far. */
  reached: number;
  camera: Camera;
  reducedMotion: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const lib = useRef<typeof Leaflet | null>(null);
  const drawn = useRef(0);
  const layers = useRef<Leaflet.Layer[]>([]);
  const markers = useRef<Leaflet.Marker[]>([]);
  const frame = useRef<number | null>(null);
  const ready = useRef<Promise<void> | null>(null);

  // Create the map once.
  useEffect(() => {
    if (!container.current) return;
    let cancelled = false;

    ready.current = import("leaflet").then((L) => {
      if (cancelled || !container.current) return;
      lib.current = L;

      const instance = L.map(container.current, {
        zoomControl: false,
        attributionControl: true,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        touchZoom: false,
        zoomSnap: 0.25,
      });

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(instance);

      const all = stops.map((s) => s.position!);
      if (all.length) instance.fitBounds(L.latLngBounds(all), { padding: [80, 80] });
      else instance.setView([20, 0], 2);

      map.current = instance;
    });

    return () => {
      cancelled = true;
      if (frame.current) cancelAnimationFrame(frame.current);
      map.current?.remove();
      map.current = null;
      drawn.current = 0;
      layers.current = [];
      markers.current = [];
    };
    // The map is built for one journey; `stops` doesn't change while it plays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw (or rewind) the trail to the number of stops reached.
  useEffect(() => {
    void ready.current?.then(() => {
      const L = lib.current;
      const m = map.current;
      if (!L || !m) return;

      // Going back: clear and redraw without animation.
      if (reached < drawn.current) {
        for (const layer of [...layers.current, ...markers.current]) layer.remove();
        layers.current = [];
        markers.current = [];
        drawn.current = 0;
      }

      while (drawn.current < reached) {
        const i = drawn.current;
        const stop = stops[i]!;
        const animate = !reducedMotion && i === reached - 1;

        for (const marker of markers.current) {
          marker.setIcon(pinIcon(L, markers.current.indexOf(marker) + 1, false));
        }
        markers.current.push(
          L.marker(stop.position!, { icon: pinIcon(L, i + 1, true), keyboard: false }).addTo(m),
        );

        if (i > 0) {
          const from = stops[i - 1]!.position!;
          const to = stop.position!;
          // A white casing under the sunset line, like a route on a print.
          const casing = L.polyline([from, from], {
            color: "white",
            weight: 9,
            opacity: 0.9,
            lineCap: "round",
          }).addTo(m);
          const line = L.polyline([from, from], {
            color: trailColor(),
            weight: 5,
            opacity: 0.95,
            lineCap: "round",
          }).addTo(m);
          layers.current.push(casing, line);

          const drawTo = (point: [number, number]) => {
            casing.setLatLngs([from, point]);
            line.setLatLngs([from, point]);
          };

          if (animate) {
            // Fly first, then draw the leg into the new stop: drawing during
            // the flight makes Leaflet place the line in the wrong spot.
            let started = false;
            const begin = () => {
              if (started) return;
              started = true;
              const start = performance.now();
              const length = 1300;
              const step = (now: number) => {
                const t = Math.min(1, (now - start) / length);
                const eased = 1 - Math.pow(1 - t, 3);
                drawTo([
                  from[0] + (to[0] - from[0]) * eased,
                  from[1] + (to[1] - from[1]) * eased,
                ]);
                if (t < 1) frame.current = requestAnimationFrame(step);
              };
              frame.current = requestAnimationFrame(step);
            };
            m.once("moveend", begin);
            // In case the camera doesn't need to move.
            window.setTimeout(begin, 2600);
          } else {
            drawTo(to);
          }
        }

        drawn.current += 1;
      }
    });
  }, [reached, stops, reducedMotion]);

  // Move the camera.
  useEffect(() => {
    void ready.current?.then(() => {
      const L = lib.current;
      const m = map.current;
      if (!L || !m) return;

      const options = reducedMotion
        ? { animate: false }
        : { animate: true, duration: 1.8, easeLinearity: 0.2 };

      if (camera.kind === "stop" && camera.stop.position) {
        // On phones the stop's card fills the lower half, so aim lower and
        // the stop lands in the top third, above it.
        const size = m.getSize();
        const target =
          size.x < 640
            ? m.unproject(
                m.project(camera.stop.position, 15).add([0, size.y * 0.22]),
                15,
              )
            : L.latLng(camera.stop.position);

        if (reducedMotion) m.setView(target, 15, { animate: false });
        else m.flyTo(target, 15, options);
        return;
      }

      const points = (camera.kind === "area" ? camera.stops : stops)
        .filter((s) => s.position)
        .map((s) => s.position!);
      if (!points.length) return;

      const bounds = L.latLngBounds(points);
      if (reducedMotion) m.fitBounds(bounds, { padding: [90, 90], maxZoom: 15, animate: false });
      else m.flyToBounds(bounds, { padding: [90, 90], maxZoom: 15, duration: 2 });
    });
  }, [camera, stops, reducedMotion]);

  // `isolate z-0`: Leaflet's panes use z-indexes up to 1000; contained here,
  // the replay's cards and controls stay above the map.
  return (
    <div
      ref={container}
      className="journey-map absolute inset-0 isolate z-0"
      aria-hidden
    />
  );
}
