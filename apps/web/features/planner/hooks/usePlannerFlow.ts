"use client";

import { useCallback, useEffect, useState } from "react";

import { plannerService } from "@/services/planner";
import { useDecidePlan, useStartPlan } from "@/queries/planner";

import { planErrorMessage, toStartBody } from "../lib/plan";
import type { PlannerFormValues } from "../schema";
import type { PlanRun } from "../types";

/**
 * Only a pending draft is worth keeping across a refresh (each draft is a
 * paid model run). It lives in sessionStorage, so it never outlives the tab.
 */
const STORAGE_KEY = "voyager:planner-run";

interface Stored {
  runId: string;
  form: PlannerFormValues;
}

function readStored(): Stored | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);

    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null;
  }
}

function writeStored(value: Stored | null) {
  try {
    if (value) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked; the flow works fine without it.
  }
}

export type PlannerPhase =
  | "restoring"
  | "form"
  | "planning"
  | "saving"
  | "review"
  | "saved"
  | "failed"
  | "error";

/**
 * form -> planning -> review -> (planning -> review)* -> saving -> saved
 *
 * Nothing is saved until `approve()`. `failed` means the planner could not
 * produce a valid plan after its retries; `error` is a request failure.
 */
export function usePlannerFlow() {
  const start = useStartPlan();
  const decide = useDecidePlan();

  const [form, setForm] = useState<PlannerFormValues | null>(null);
  const [run, setRun] = useState<PlanRun | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(true);

  // Pick up a draft that was awaiting approval before a refresh.
  useEffect(() => {
    const stored = readStored();

    if (!stored) {
      setRestoring(false);
      return;
    }

    let cancelled = false;

    plannerService
      .get(stored.runId)
      .then((restored) => {
        if (cancelled) return;

        if (restored.status === "awaiting_approval") {
          setForm(stored.form);
          setRun(restored);
        } else {
          writeStored(null);
        }
      })
      .catch(() => writeStored(null))
      .finally(() => {
        if (!cancelled) setRestoring(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const accept = useCallback(
    (next: PlanRun, submitted: PlannerFormValues | null) => {
      setErrorMessage(null);

      if (next.status === "awaiting_approval" && submitted) {
        writeStored({ runId: next.runId, form: submitted });
        setRun(next);
        return;
      }

      writeStored(null);
      // A declined plan simply returns to the form, with the details kept.
      setRun(next.status === "rejected" ? null : next);
    },
    [],
  );

  const submit = useCallback(
    (values: PlannerFormValues) => {
      setForm(values);
      setRun(null);
      setErrorMessage(null);
      start.reset();

      start.mutate(toStartBody(values), {
        onSuccess: (next) => accept(next, values),
        onError: (error) => setErrorMessage(planErrorMessage(error)),
      });
    },
    [start, accept],
  );

  const decideRun = useCallback(
    (decision: Parameters<typeof decide.mutate>[0]["decision"]) => {
      if (!run) return;

      setErrorMessage(null);

      decide.mutate(
        { runId: run.runId, decision },
        {
          onSuccess: (next) => accept(next, form),
          onError: (error) => {
            // The server releases a run whose decision failed, so the draft
            // cannot be resumed; drop it and say so.
            writeStored(null);
            setRun(null);
            setErrorMessage(planErrorMessage(error));
          },
        },
      );
    },
    [run, decide, accept, form],
  );

  const reset = useCallback(() => {
    writeStored(null);
    setRun(null);
    setForm(null);
    setErrorMessage(null);
    start.reset();
    decide.reset();
  }, [start, decide]);

  /** Back to the form with the details kept, dropping any run or error. */
  const editDetails = useCallback(() => {
    writeStored(null);
    setRun(null);
    setErrorMessage(null);
    start.reset();
    decide.reset();
  }, [start, decide]);

  const phase: PlannerPhase = (() => {
    if (restoring) return "restoring";
    if (start.isPending) return "planning";
    if (decide.isPending) {
      const { decision } = decide.variables;

      if (decision.approved) return "saving";
      // Asking for changes re-plans; a plain discard just ends the run.
      if (decision.feedback) return "planning";
    }
    if (errorMessage) return "error";
    if (run?.status === "awaiting_approval") return "review";
    if (run?.status === "saved") return "saved";
    if (run?.status === "failed") return "failed";

    return "form";
  })();

  return {
    phase,
    form,
    run,
    errorMessage,
    submit,
    approve: () => decideRun({ approved: true }),
    requestChanges: (feedback: string) =>
      decideRun({ approved: false, feedback }),
    discard: () => decideRun({ approved: false }),
    reset,
    editDetails,
    /** Re-run the last submitted form (after an error or a failed plan). */
    retry: () => form && submit(form),
  };
}
