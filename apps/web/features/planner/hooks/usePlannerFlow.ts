"use client";

import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useCallback, useEffect, useRef, useState } from "react";

import { useDecidePlan, useStartPlan } from "@/queries/planner";
import { plannerService } from "@/services/planner";

import {
  failureMessage,
  fromRunSummary,
  planErrorMessage,
  toStartBody,
} from "../lib/plan";
import { defaultFormValues, type PlannerFormValues } from "../schema";
import type { PlanPicks, PlanRun, PlanRunSummary } from "../types";

/**
 * A pending draft is worth keeping across a refresh (each one is a paid model
 * run). This tab's run id lives in sessionStorage. A run from a closed tab or
 * another device is found through `GET /planner/runs/active` and offered as
 * "continue planning".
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
  /** Step 1: choosing how to get there. */
  | "travel"
  /** Step 2: choosing where to stay. */
  | "stay"
  | "budget"
  | "saving"
  | "review"
  | "saved"
  | "failed"
  | "error";

/** Statuses where the run is still going and worth keeping across a refresh. */
const ACTIVE: PlanRun["status"][] = [
  "drafting",
  "awaiting_travel",
  "awaiting_stay",
  "awaiting_budget",
  "awaiting_approval",
];

/** The step a run is paused at, for answering it. */
type StepKind = "travel" | "stay" | "budget";

const STEP_OF: Partial<Record<PlanRun["status"], StepKind>> = {
  awaiting_travel: "travel",
  awaiting_stay: "stay",
  awaiting_budget: "budget",
};

/**
 * form -> planning -> travel -> stay -> planning -> review
 *   -> (planning -> review)* -> saving -> saved
 *
 * The traveler decides how to get there and where to stay before anything
 * is drafted; each step shows what fits the budget.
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
  const [answering, setAnswering] = useState(false);
  /** An unfinished run this tab doesn't know about, offered to continue. */
  const [resumable, setResumable] = useState<PlanRunSummary | null>(null);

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

    if (ACTIVE.includes(next.status) && current) {
      writeStored({ runId: next.runId, form: current });
      setRun(next);
      return;
    }

    writeStored(null);
    // A declined plan simply returns to the form, with the details kept.
    setRun(next.status === "rejected" ? null : next);
  }, []);

  // Pick up a run that was in progress before a refresh. With none in this
  // tab, look for one started elsewhere and offer it.
  useEffect(() => {
    const stored = readStored();
    let cancelled = false;

    if (!stored) {
      setRestoring(false);
      plannerService
        .active()
        .then((runs) => {
          if (!cancelled) setResumable(runs[0] ?? null);
        })
        // Only a convenience: the form works without it.
        .catch(() => undefined);

      return () => {
        cancelled = true;
      };
    }

    plannerService
      .get(stored.runId)
      .then((restored) => {
        if (cancelled) return;

        if (ACTIVE.includes(restored.status)) {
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

  /** Continues the run offered in `resumable`, in this tab. */
  const continueRun = useCallback(() => {
    if (!resumable) return;

    const values = fromRunSummary(resumable);
    setResumable(null);
    setForm(values);
    formRef.current = values;

    plannerService
      .get(resumable.runId)
      .then(accept)
      .catch((error) => setErrorMessage(planErrorMessage(error)));
  }, [resumable, accept]);

  /** Drops the offered run, on the server too, and stays on the form. */
  const dismissResumable = useCallback(() => {
    if (!resumable) return;

    // A run that is working right now can't be cancelled (409); it is only
    // hidden here and expires on its own.
    plannerService.cancel(resumable.runId).catch(() => undefined);
    setResumable(null);
  }, [resumable]);

  const submit = useCallback(
    (values: PlannerFormValues) => {
      setForm(values);
      formRef.current = values;
      setRun(null);
      setResumable(null);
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
   * Answers the step the run is paused at. A choice the server refuses (it
   * doesn't fit, say) keeps the traveler on the step with the reason; any
   * other failure ends the run.
   */
  const answerStep = useCallback(
    (
      kind: StepKind,
      body: { proceed: true; travelId?: string; hotelId?: string | null },
    ) => {
      if (!run) return;

      setAnswering(true);
      const call =
        kind === "travel"
          ? plannerService.answerTravel(run.runId, body)
          : kind === "stay"
            ? plannerService.answerStay(run.runId, body)
            : plannerService.answerBudget(run.runId, body);

      call
        .then(accept)
        .catch((error) => {
          if (isAxiosError(error) && error.response?.status === 400) {
            toast.error(planErrorMessage(error));
            return;
          }
          writeStored(null);
          setRun(null);
          setErrorMessage(planErrorMessage(error));
        })
        .finally(() => setAnswering(false));
    },
    [run, accept],
  );

  /** Step 1 (or the budget gate): go this way there. */
  const chooseTravel = useCallback(
    (travelId: string) =>
      answerStep(run?.status === "awaiting_budget" ? "budget" : "travel", {
        proceed: true,
        travelId,
      }),
    [run, answerStep],
  );

  /** Step 2: stay here, or `null` to let Voyager choose. */
  const chooseStay = useCallback(
    (hotelId: string | null) => answerStep("stay", { proceed: true, hotelId }),
    [answerStep],
  );

  /**
   * Ends a run paused at a step, then plans again with `patch` applied, or
   * goes back to the form when there's no patch.
   */
  const leaveStep = useCallback(
    (patch?: Partial<PlannerFormValues>) => {
      const kind = run ? STEP_OF[run.status] : undefined;

      // Nothing to wait for: the old run is only released.
      if (run && kind) {
        const stop = { proceed: false } as const;
        (kind === "travel"
          ? plannerService.answerTravel(run.runId, stop)
          : kind === "stay"
            ? plannerService.answerStay(run.runId, stop)
            : plannerService.answerBudget(run.runId, stop)
        ).catch(() => {});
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
    if (run?.status === "drafting") return "planning";
    if (run?.status === "awaiting_travel") return "travel";
    if (run?.status === "awaiting_stay") return "stay";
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
    chooseTravel,
    chooseStay,
    leaveStep,
    /** A step answer is on its way. */
    answering,
    /** An unfinished run from another tab or device, offered on the form. */
    resumable,
    continueRun,
    dismissResumable,
    reset,
    editDetails,
    /** Re-run the last submitted form (after an error or a failed plan). */
    retry: () => form && submit(form),
  };
}
