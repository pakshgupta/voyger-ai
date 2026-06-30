"use client";

import { useMemo } from "react";

import type { DNATrait } from "../types";

interface TravelRadarProps {
  traits: DNATrait[];
}

export function TravelRadar({ traits }: TravelRadarProps) {
  const { path, points, labels, levels, spokes } = useMemo(() => {
    const size = 460;

    const cx = size / 2;

    const cy = size / 2;

    const radius = 170;

    const count = traits.length;

    const pts = traits.map((trait, index) => {
      const angle = (index / count) * Math.PI * 2 - Math.PI / 2;

      const value = (trait.percentage / 100) * radius;

      return {
        x: cx + Math.cos(angle) * value,

        y: cy + Math.sin(angle) * value,
      };
    });

    const radarPath =
      pts
        .map(
          (point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`,
        )
        .join(" ") + " Z";

    const radarLabels = traits.map((trait, index) => {
      const angle = (index / count) * Math.PI * 2 - Math.PI / 2;

      return {
        label: trait.title,

        x: cx + Math.cos(angle) * (radius + 42),

        y: cy + Math.sin(angle) * (radius + 42),
      };
    });

    const radarLevels = [0.25, 0.5, 0.75, 1];

    const radarSpokes = Array.from({
      length: count,
    }).map((_, index) => {
      const angle = (index / count) * Math.PI * 2 - Math.PI / 2;

      return {
        x: cx + Math.cos(angle) * radius,

        y: cy + Math.sin(angle) * radius,
      };
    });

    return {
      path: radarPath,

      points: pts,

      labels: radarLabels,

      levels: radarLevels,

      spokes: radarSpokes,
    };
  }, [traits]);

  return (
    <section className="mx-auto max-w-7xl px-6 py-32">
      <div className="grid items-center gap-20 lg:grid-cols-[520px_1fr]">
        <div>
          <svg viewBox="0 0 460 460" className="w-full">
            {levels.map((level) => (
              <polygon
                key={level}
                points={Array.from(
                  {
                    length: traits.length,
                  },
                  (_, index) => {
                    const angle =
                      (index / traits.length) * Math.PI * 2 - Math.PI / 2;

                    return `${230 + Math.cos(angle) * 170 * level},${
                      230 + Math.sin(angle) * 170 * level
                    }`;
                  },
                ).join(" ")}
                fill="none"
                stroke="#E7DDD0"
              />
            ))}

            {spokes.map((spoke, index) => (
              <line
                key={index}
                x1={230}
                y1={230}
                x2={spoke.x}
                y2={spoke.y}
                stroke="#E7DDD0"
              />
            ))}

            <path d={path} fill="#D97A5430" stroke="#D97A54" strokeWidth={3} />

            {points.map((point, index) => (
              <circle
                key={index}
                cx={point.x}
                cy={point.y}
                r="6"
                fill="#D97A54"
              />
            ))}

            {labels.map((label, index) => (
              <text
                key={index}
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-foreground text-[12px] font-semibold"
              >
                {label.label}
              </text>
            ))}
          </svg>
        </div>

        <div>
          <div className="uppercase tracking-[0.35em] text-sm text-muted-foreground">
            Travel Radar
          </div>

          <h2 className="mt-6 text-6xl font-bold">
            This is how you naturally explore.
          </h2>

          <p className="mt-8 text-xl leading-10 text-muted-foreground">
            Voyager continuously learns from every trip, memory, booking,
            favorite place and reflection to build a living model of your travel
            personality.
          </p>

          <div className="mt-14 grid grid-cols-2 gap-8">
            {traits.map((trait) => (
              <div key={trait.id}>
                <div className="text-4xl font-black text-[#D97A54]">
                  {trait.percentage}%
                </div>

                <div className="mt-2 text-lg font-semibold">{trait.title}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
