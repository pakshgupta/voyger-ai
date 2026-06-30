import type { FlightPreview } from "../types";

interface Props {
  flight: FlightPreview;
}

export function FlightTicket({ flight }: Props) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-24">
      <div className="rounded-[40px] bg-[#F4EFE7] overflow-hidden">
        <div className="grid lg:grid-cols-3">
          <div className="p-12">
            <div className="text-sm uppercase">Departure</div>

            <div className="mt-5 text-6xl font-black">{flight.from}</div>

            <div className="mt-4">{flight.departure}</div>
          </div>

          <div className="flex items-center justify-center text-7xl">→</div>

          <div className="p-12">
            <div className="text-sm uppercase">Arrival</div>

            <div className="mt-5 text-6xl font-black">{flight.to}</div>

            <div className="mt-4">{flight.arrival}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
