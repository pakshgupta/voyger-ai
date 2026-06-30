import { CalendarDays, MapPin, Ticket } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

import type { Reservation } from "../types";

interface ReservationCardProps {
  reservation: Reservation;
}

export function ReservationCard({ reservation }: ReservationCardProps) {
  return (
    <Card className="overflow-hidden rounded-[28px]">
      <div className="grid md:grid-cols-[180px_1fr]">
        <div className="relative h-52">
          <Image
            src={reservation.image}
            alt={reservation.title}
            fill
            className="object-cover"
          />
        </div>

        <div className="space-y-4 p-6">
          <Badge>{reservation.type}</Badge>

          <h3 className="text-2xl font-bold">{reservation.title}</h3>

          <p className="text-muted-foreground">{reservation.subtitle}</p>

          <div className="flex items-center gap-2 text-sm">
            <CalendarDays className="h-4 w-4" />
            {reservation.date} • {reservation.time}
          </div>

          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4" />

            {reservation.address}
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Ticket className="h-4 w-4" />

            {reservation.confirmationCode}
          </div>
        </div>
      </div>
    </Card>
  );
}
