"use client";

import { isAxiosError } from "axios";
import { CalendarDays, LinkIcon, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/core/EmptyState";
import { ErrorState } from "@/components/core/ErrorState";
import { Skeleton } from "@/components/core/Skeleton";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { formatDateRange, plural } from "@/features/home/lib/trips";
import { requestErrorMessage } from "@/lib/errors";
import { useAcceptInvite, useInvitePreview } from "@/queries/group";

/**
 * `/join?t=…`: where an invite link lands. Signed-out visitors are sent to
 * sign in by the app shell and come back here after.
 */
export default function JoinPage() {
  const router = useRouter();
  const token = useSearchParams().get("t");
  const preview = useInvitePreview(token);
  const accept = useAcceptInvite();
  const invite = preview.data;

  const dead =
    !token ||
    (isAxiosError(preview.error) && preview.error.response?.status === 404);

  const join = () =>
    accept.mutate(token!, {
      onSuccess: ({ tripId }) => {
        toast.success("You're on the trip");
        router.replace(`${ROUTES.GROUP}?id=${tripId}`);
      },
      onError: (error) => toast.error(requestErrorMessage(error)),
    });

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-lg px-6 py-10 md:py-16">
        {preview.isLoading && <Skeleton className="h-64 rounded-xl" />}

        {dead ? (
          <EmptyState
            icon={<LinkIcon />}
            title="This invite link doesn't work"
            description="It may have been turned off, replaced with a new one, or the trip is over. Ask whoever sent it for a fresh link."
            action={
              <Button asChild variant="outline">
                <Link href={ROUTES.DASHBOARD}>Go to your trips</Link>
              </Button>
            }
          />
        ) : (
          preview.isError && (
            <ErrorState
              title="We couldn't open this invite"
              onRetry={() => void preview.refetch()}
            />
          )
        )}

        {invite && (
          <div className="space-y-5 rounded-xl border border-line bg-card p-6 shadow-soft">
            <div className="space-y-1">
              <p className="eyebrow text-ocean-700">
                {invite.invitedBy} invited you
              </p>
              <h1 className="text-2xl font-semibold">{invite.title}</h1>
            </div>

            <ul className="space-y-1.5 text-sm text-ink-soft">
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4 text-ocean-700" aria-hidden />
                {invite.destination ? `${invite.destination} · ` : ""}
                {formatDateRange(invite.startDate, invite.endDate)}
              </li>
              <li className="flex items-center gap-2">
                <Users className="size-4 text-ocean-700" aria-hidden />
                {plural(invite.members, "person", "people")} going so far
              </li>
            </ul>

            <p className="text-sm text-ink-soft">
              You&apos;ll see the day-by-day plan, add what you spend so costs
              split fairly, and vote on plans. Only {invite.invitedBy} can
              change the itinerary.
            </p>

            {invite.alreadyIn ? (
              <Button asChild className="w-full">
                <Link href={`${ROUTES.GROUP}?id=${invite.tripId}`}>
                  You&apos;re already on this trip. Open it
                </Link>
              </Button>
            ) : (
              <Button className="w-full" onClick={join} loading={accept.isPending}>
                Join the trip
              </Button>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
