"use client";

import { ArrowLeft, Landmark } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { ROUTES } from "@/constants/routes";
import { useTripSafety } from "@/queries/safety";

import { EmergencyNumbers } from "./components/EmergencyNumbers";
import { FamilyShare } from "./components/FamilyShare";
import { Guides, OfficialLinks } from "./components/Guides";
import { HelpNearby } from "./components/HelpNearby";

/**
 * `/safety?id=…`: help for one trip. Numbers first (a person looking here may
 * be in a hurry), then help nearby, family, and what to do.
 */
export default function SafetyPage() {
  const tripId = useSearchParams().get("id");
  const safety = useTripSafety(tripId);
  const data = safety.data;

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-4xl space-y-8 px-6 py-8 md:py-10">
        <div className="space-y-2">
          {tripId && (
            <Link
              href={`${ROUTES.TRIP}?id=${tripId}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ocean-700 hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden /> Back to the trip
            </Link>
          )}
          <h1 className="heading-display">
            Help{data?.destination ? ` in ${data.destination}` : ""}
          </h1>
          <p className="lead">
            Numbers to call, help near where you stay, and what to do if
            something goes wrong. Worth a look before you leave.
          </p>
        </div>

        {safety.isLoading && (
          <div className="space-y-4">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        )}

        {safety.isError && (
          <ErrorState
            title="We couldn't load help for this trip"
            onRetry={() => void safety.refetch()}
          />
        )}

        {data && tripId && (
          <>
            <EmergencyNumbers
              country={data.country.name}
              numbers={data.emergency.numbers}
              notes={data.emergency.notes}
            />

            {data.consular.length > 0 && (
              <section className="space-y-2 rounded-xl border border-line bg-card p-4">
                <h2 className="flex items-center gap-1.5 text-base font-semibold">
                  <Landmark className="size-4 text-ocean-700" aria-hidden />
                  Indian embassy and consular help
                </h2>
                <p className="text-sm text-ink-soft">
                  For a lost passport, an arrest, a hospital stay or any trouble
                  abroad, the embassy helps Indian citizens.
                </p>
                <OfficialLinks links={data.consular} />
              </section>
            )}

            <HelpNearby around={data.around} nearby={data.nearby} />
            <FamilyShare tripId={tripId} safety={data} />
            <Guides guides={data.guides} />
          </>
        )}
      </div>
    </AppShell>
  );
}
