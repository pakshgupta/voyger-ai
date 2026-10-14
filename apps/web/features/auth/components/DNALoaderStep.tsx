"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ROUTES } from "@/constants/routes";
import { requestErrorMessage } from "@/lib/errors";
import { memoryService } from "@/services/memory";
import { profileService } from "@/services/profile";
import { travelDNAService } from "@/services/travel-dna";

import { destinationsMock } from "../data/destinations.mock";
import { traitsFromAnswers } from "../lib/onboarding";
import { useOnboardingStore } from "../store/onboarding";

/**
 * Saves the onboarding answers for real: the name on the profile, interests
 * as Travel DNA traits, dream destinations as a memory. Then on to Home.
 */
export function DNALoaderStep() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const answers = useOnboardingStore();
  const started = useRef(false);

  const save = useMutation({
    retry: false,
    mutationFn: async () => {
      const name = answers.name.trim();

      if (name) await profileService.update({ preferredName: name });

      const existing = (await travelDNAService.get())?.traits ?? [];
      const traits = traitsFromAnswers(answers, existing);

      if (traits.length) await travelDNAService.save(traits);

      const places = destinationsMock
        .filter((d) => answers.destinations.includes(d.id))
        .map((d) => d.name);

      if (places.length) {
        await memoryService.create({
          type: "semantic",
          source: "user",
          observation: `I'd love to travel to ${places.join(", ")}.`,
          tags: ["wishlist"],
        });
      }
    },
    onSuccess: async () => {
      // Everything just saved shows up straight away (name, DNA, memory).
      await queryClient.invalidateQueries();
      answers.reset();
      router.replace(ROUTES.DASHBOARD);
    },
  });

  useEffect(() => {
    if (started.current) return;

    started.current = true;
    save.mutate();
  }, [save]);

  if (save.isError) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-24">
        <Alert variant="danger" title="We couldn't save your answers">
          {requestErrorMessage(save.error)}
        </Alert>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => save.mutate()} loading={save.isPending}>
            Try again
          </Button>
          <Button
            variant="ghost"
            onClick={() => router.replace(ROUTES.DASHBOARD)}
          >
            Skip for now
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-32 text-center" role="status" aria-live="polite">
      <Spinner className="mx-auto size-10 text-sunset-700" />
      <h2 className="heading-1 mt-8">Saving your travel style</h2>
      <p className="lead mx-auto mt-4 max-w-md">
        Voyager will use it for your first plans and suggestions. You can change
        it any time in Travel DNA.
      </p>
    </div>
  );
}
