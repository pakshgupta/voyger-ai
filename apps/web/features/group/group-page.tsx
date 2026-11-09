"use client";

import { isAxiosError } from "axios";
import { ArrowLeft, Users } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { formatDateRange } from "@/features/home/lib/trips";
import { useGroup } from "@/queries/group";

import { Expenses } from "./components/Expenses";
import { Members } from "./components/Members";
import { Polls } from "./components/Polls";

/**
 * `/group?id=…`: travelling together. Money is the main column (it's what
 * groups argue about); people and polls sit beside it.
 */
export default function GroupPage() {
  const tripId = useSearchParams().get("id");
  const group = useGroup(tripId);
  const data = group.data;

  const notFound =
    !tripId ||
    (isAxiosError(group.error) && group.error.response?.status === 404);

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-5xl space-y-8 px-6 py-8 md:py-10">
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
            {data ? data.trip.title : "Travelling together"}
          </h1>
          {data && (
            <p className="lead">
              {data.trip.destination ? `${data.trip.destination} · ` : ""}
              {formatDateRange(data.trip.startDate, data.trip.endDate)}
            </p>
          )}
        </div>

        {group.isLoading && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        )}

        {notFound ? (
          <EmptyState
            icon={<Users />}
            title="We couldn't find that trip"
            description="It may have been deleted, or you're no longer on it."
            action={
              <Button asChild variant="outline">
                <Link href={ROUTES.DASHBOARD}>Back to home</Link>
              </Button>
            }
          />
        ) : (
          group.isError && (
            <ErrorState
              title="We couldn't load this group"
              onRetry={() => void group.refetch()}
            />
          )
        )}

        {data && (
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <Expenses group={data} />
            <div className="space-y-8">
              <Members group={data} />
              <Polls group={data} />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
