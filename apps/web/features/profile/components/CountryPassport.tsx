import { CountryStamp } from "./CountryStamp";

import type { CountryStamp as CountryStampType } from "../types";

interface CountryPassportProps {
  countries: CountryStampType[];
}

export function CountryPassport({ countries }: CountryPassportProps) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-28">
      <div className="mb-16">
        <div className="text-sm uppercase tracking-[0.35em] text-muted-foreground">
          Passport Stamps
        </div>

        <h2 className="mt-5 text-6xl font-bold">Countries that shaped you.</h2>
      </div>

      <div className="grid gap-10 lg:grid-cols-3">
        {countries.map((country) => (
          <CountryStamp key={country.id} country={country} />
        ))}
      </div>
    </section>
  );
}
