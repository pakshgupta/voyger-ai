"use client";

import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef, useState } from "react";

import { useDecidePlan, useStartPlan } from "@/queries/planner";
import { plannerService } from "@/services/planner";

import { failureMessage, planErrorMessage, toStartBody } from "../lib/plan";
import { defaultFormValues, type PlannerFormValues } from "../schema";
import type { PlanPicks, PlanRun } from "../types";

/**
 * A pending draft is worth keeping across a refresh (each one is a paid model
 * run). It lives in sessionStorage, so it never outlives the tab.
 */
const STORAGE_KEY = "voyager:planner-run";

const POLL_MS = 2_000;
/** Give up polling after this many network failures in a row. */
const MAX_POLL_FAILURES = 5;

interface Stored {
  runId: string;
  form: PlannerFormValues;
}

function readStored(): Stored | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const stored = raw ? (JSON.parse(raw) as Stored) : null;

    // Older saves predate newer form fields; fill them in.
    return (
      stored && { ...stored, form: { ...defaultFormValues, ...stored.form } }
    );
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
  | "budget"
  | "saving"
  | "review"
  | "saved"
  | "failed"
  | "error";

/**
 * form -> planning -> review -> (planning -> review)* -> saving -> saved
 *
 * Drafting runs on the server in the background; this hook polls it, so the
 * page can show real progress and a refresh doesn't lose the run. Nothing is
 * saved until `approve()`. `failed` means no valid plan came out after the
 * planner's retries; `error` is a request or service failure.
 */
export function usePlannerFlow() {
  const start = useStartPlan();
  const decide = useDecidePlan();

  const [form, setForm] = useState<PlannerFormValues | null>(null);
  const [run, setRun] = useState<PlanRun | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [answeringBudget, setAnsweringBudget] = useState(false);

  // Remember the form behind the current run, for storage and "edit details".
  const formRef = useRef<PlannerFormValues | null>(null);
  formRef.current = form;

  /** Applies a run update from the server. */
  const accept = useCallback((next: PlanRun) => {
    const current = formRef.current;

    if (next.status === "error") {
      writeStored(null);
      setRun(null);
      setErrorMessage(failureMessage(next.error?.statusCode ?? 500));
      return;
    }

    setErrorMessage(null);

    if (
      (next.status === "drafting" ||
        next.status === "awaiting_budget" ||
        next.status === "awaiting_approval") &&
      current
    ) {
      writeStored({ runId: next.runId, form: current });
      setRun(next);
      return;
    }

    writeStored(null);
    // A declined plan simply returns to the form, with the details kept.
    setRun(next.status === "rejected" ? null : next);
  }, []);

  // Pick up a run that was in progress before a refresh.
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

        if (
          restored.status === "awaiting_approval" ||
          restored.status === "awaiting_budget" ||
          restored.status === "drafting"
        ) {
          setForm(stored.form);
          formRef.current = stored.form;
          accept(restored);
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
  }, [accept]);

  // While Voyager is working, ask for progress until it stops.
  const polling = run?.status === "drafting" ? run.runId : null;

  useEffect(() => {
    if (!polling) return;

    let cancelled = false;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      try {
        const next = await plannerService.get(polling);

        if (cancelled) return;

        failures = 0;
        accept(next);

        if (next.status !== "drafting") return;
      } catch (error) {
        if (cancelled) return;

        // A missing run is final (it expired); a flaky network is retried.
        const gone = isAxiosError(error) && error.response?.status === 404;

        if (gone || ++failures >= MAX_POLL_FAILURES) {
          writeStored(null);
          setRun(null);
          setErrorMessage(planErrorMessage(error));
          return;
        }
      }

      timer = setTimeout(tick, POLL_MS);
    };

    timer = setTimeout(tick, POLL_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [polling, accept]);

  const submit = useCallback(
    (values: PlannerFormValues) => {
      setForm(values);
      formRef.current = values;
      setRun(null);
      setErrorMessage(null);
      start.reset();

      start.mutate(toStartBody(values), {
        onSuccess: (next) => accept(next),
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
          onSuccess: (next) => accept(next),
          onError: (error) => {
            // A 409/404 means the run is gone or busy; either way the traveler
            // starts again from their details.
            writeStored(null);
            setRun(null);
            setErrorMessage(planErrorMessage(error));
          },
        },
      );
    },
    [run, decide, accept],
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

  /**
   * The budget can't cover the trip as asked, and the traveler goes another
   * way there that fits.
   */
  const switchTravel = useCallback((travelId: string) => {
    if (!run) return;

    setAnsweringBudget(true);
    plannerService
      .answerBudget(run.runId, { proceed: true, travelId })
      .then(accept)
      .catch((error) => {
        writeStored(null);
        setRun(null);
        setErrorMessage(planErrorMessage(error));
      })
      .finally(() => setAnsweringBudget(false));
  }, [run, accept]);

  /**
   * Ends a run paused on its budget, then plans again with `patch` applied,
   * or goes back to the form when there's no patch.
   */
  const changeAfterBudget = useCallback(
    (patch?: Partial<PlannerFormValues>) => {
      // Nothing to wait for: the old run is only released.
      if (run) {
        plannerService
          .answerBudget(run.runId, { proceed: false })
          .catch(() => {});
      }

      if (patch && form) submit({ ...form, ...patch });
      else {
        writeStored(null);
        setRun(null);
        setErrorMessage(null);
      }
    },
    [run, form, submit],
  );

  const phase: PlannerPhase = (() => {
    if (restoring) return "restoring";
    if (start.isPending) return "planning";
    if (decide.isPending) {
      const { decision } = decide.variables;

      if (decision.approved) return "saving";
      // A plain discard just ends the run; keep showing the draft meanwhile.
      if (!decision.feedback && !decision.picks) return "review";
    }
    if (errorMessage) return "error";
    if (answeringBudget) return "planning";
    if (run?.status === "drafting") return "planning";
    if (run?.status === "awaiting_budget") return "budget";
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
    /** Re-plan the days around the venues the traveler picked. */
    rebuild: (picks: PlanPicks) => decideRun({ approved: false, picks }),
    discard: () => decideRun({ approved: false }),
    switchTravel,
    changeAfterBudget,
    reset,
    editDetails,
    /** Re-run the last submitted form (after an error or a failed plan). */
    retry: () => form && submit(form),
  };
}
