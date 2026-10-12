"use client";

import Image from "next/image";

import type { DestinationOption } from "../types";

interface Props {
  destination: DestinationOption;

  selected: boolean;

  onClick: () => void;
}

export function DestinationCard({ destination, selected, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden rounded-[32px] transition-all ${
        selected ? "ring-4 ring-sunset-500" : ""
      }`}
    >
      <div className="relative h-72">
        <Image
          src={destination.image}
          alt={destination.name}
          fill
          className="object-cover transition duration-700 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />

        <div className="absolute bottom-6 left-6 text-left">
          <div className="text-3xl font-bold text-white">
            {destination.name}
          </div>
        </div>
      </div>
    </button>
  );
}
