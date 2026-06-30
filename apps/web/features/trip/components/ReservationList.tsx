import { ReservationCard } from "./ReservationCard";

import type { Reservation } from "../types";

interface ReservationListProps {
  reservations: Reservation[];
}

export function ReservationList({ reservations }: ReservationListProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Upcoming Reservations</h2>

        <p className="mt-2 text-muted-foreground">
          Everything you've already booked.
        </p>
      </div>

      <div className="space-y-6">
        {reservations.map((reservation) => (
          <ReservationCard key={reservation.id} reservation={reservation} />
        ))}
      </div>
    </section>
  );
}
