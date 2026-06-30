import Image from "next/image";

import type { CountryStamp } from "../types";

interface CountryStampProps {
  country: CountryStamp;
}

export function CountryStamp({ country }: CountryStampProps) {
  return (
    <div className="group">
      <div className="relative h-[460px] overflow-hidden rounded-[40px]">
        <Image
          src={country.image}
          alt={country.country}
          fill
          className="object-cover transition duration-700 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />

        <div className="absolute bottom-8 left-8 text-white">
          <h3 className="text-4xl font-black">{country.country}</h3>

          <p className="mt-2 text-white/90">{country.trips} Trips</p>
        </div>
      </div>
    </div>
  );
}
