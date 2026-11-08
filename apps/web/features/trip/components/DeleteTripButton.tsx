"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ROUTES } from "@/constants/routes";
import { requestErrorMessage } from "@/lib/errors";
import { useDeleteTrip } from "@/queries/trip";

/** Deletes a trip after a confirmation, then goes home. */
export function DeleteTripButton({
  tripId,
  title,
}: {
  tripId: string;
  title: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const remove = useDeleteTrip();

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          remove.reset();
          setOpen(true);
        }}
        aria-label="Delete trip"
        className="text-brick-700 hover:text-brick-700"
      >
        <Trash2 /> <span className="hidden sm:inline">Delete trip</span>
      </Button>

      <Dialog open={open} onOpenChange={(next) => !remove.isPending && setOpen(next)}>
        <DialogContent
          title={`Delete ${title}?`}
          description="Its itinerary, plans and reminders are removed. Your memories and photos from it are kept. This can't be undone."
          className="max-w-md"
        >
          {remove.isError && (
            <Alert variant="danger" className="mb-4">
              {requestErrorMessage(remove.error)}
            </Alert>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              disabled={remove.isPending}
              onClick={() => setOpen(false)}
            >
              Keep it
            </Button>
            <Button
              variant="destructive"
              loading={remove.isPending}
              onClick={() =>
                remove.mutate(tripId, {
                  onSuccess: () => router.replace(ROUTES.DASHBOARD),
                })
              }
            >
              Delete trip
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
