import { Command, type BaseCheckpointSaver } from '@langchain/langgraph';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  Optional,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PlannerAgent } from 'src/modules/ai/agents/planner/planner.agent';
import type { TripOptions } from '../options/trip-options.types';
import { TripOptionsService } from '../options/trip-options.service';
import { TripPlanningService } from '../tripPlanning.service';
import { AiQuotaService } from 'src/common/ai-quota';
import { reportError } from 'src/common/monitoring/monitoring';
import { validatePlan } from './plan-validation';
import {
  createPlannerGraph,
  type PlannerGraphState,
  type PlanRunStatus,
  type PlanStage,
} from './planner.graph';
import { hasPicks } from './plan-picks';
import type { GroundingReport } from './plan-grounding';
import type {
  BudgetAnswer,
  StayAnswer,
  PlanDecision,
  PlanPicks,
  StartPlanRunInput,
} from './plannerGraph.schema';
import { checkFeasibility, type Feasibility } from '../options/budget';
import {
  stayStep,
  travelStep,
  type StayStep,
  type TravelStep,
} from '../options/steps';
import {
  isAbandoned,
  isRunning,
  PLANNER_RUNS,
  type PlannerRuns,
  type PlanRunError,
  type PlanRunSummary,
} from './planner-run.store';

export const PLANNER_CHECKPOINTER = Symbol('PLANNER_CHECKPOINTER');

const APPROVAL_NODE = 'approval';
const BUDGET_NODE = 'budgetCheck';
const TRAVEL_NODE = 'travelChoice';
const STAY_NODE = 'stayChoice';

/** Which pause a run is waiting at, by the node it will resume. */
const WAITING: Record<string, PlanRunStatus> = {
  [TRAVEL_NODE]: 'awaiting_travel',
  [BUDGET_NODE]: 'awaiting_budget',
  [STAY_NODE]: 'awaiting_stay',
  [APPROVAL_NODE]: 'awaiting_approval',
};

/**
 * How long an instance holds a run it is working on. A heartbeat renews it
 * while the work lasts; if the instance dies, another can take the run over
 * once this runs out.
 */
export const RUN_LEASE_MS = 60_000;
const RUN_HEARTBEAT_MS = 15_000;

export type { PlanRunError, PlanRunSummary };

export interface PlanRunView {
  runId: string;
  /**
   * `drafting` while work is in progress (poll again); `error` when the run
   * could not produce any plan.
   */
  status: PlanRunStatus | 'error';
  stage: PlanStage;
  plan: unknown;
  /** Hotels, restaurants, places and flights found for this trip. */
  options: TripOptions | null;
  /** What the traveler last asked the plan to be rebuilt around. */
  picks: PlanPicks | null;
  /** The way there the plan is built around; null means Voyager's pick. */
  travelId: string | null;
  /** The stay the traveler chose; null lets Voyager choose. */
  stayId: string | null;
  /** Unresolved validation problems (only set when the run failed). */
  issues: string[];
  /**
   * How many activities are at venues from the live lists, checked in code;
   * each verified activity carries its `venueId`. Null before a draft.
   */
  grounding: GroundingReport | null;
  generations: number;
  /** Set once the plan was saved. */
  result: unknown;
  /**
   * Set while the run waits for an answer about a budget that can't work:
   * the least the trip costs, why, and what would make it fit.
   */
  feasibility?: Feasibility;
  /** Step 1, set while status is "awaiting_travel". */
  travelStep?: TravelStep;
  /** Step 2, set while status is "awaiting_stay". */
  stayStep?: StayStep;
  /**
   * The last background step failed. With a draft already on screen this is a
   * failed *revision*: the previous draft is still there to approve.
   */
  error?: PlanRunError;
}

function toFailure(error: unknown): PlanRunError {
  if (error instanceof HttpException) {
    return { statusCode: error.getStatus(), message: error.message };
  }

  return { statusCode: 500, message: 'The plan could not be completed.' };
}

/**
 * Runs the planner graph for a user.
 *
 * Drafting takes a while (live data lookups plus a model call), so `start`
 * and revisions run in the background and return at once; clients poll `get`
 * until the status leaves `drafting`. Approving or discarding is quick and
 * runs inline.
 *
 * The thread id is built server-side from the authenticated user id, so a run
 * can only be addressed by its owner.
 *
 * Nothing about a run lives only in this process, so any number of API
 * instances can serve it:
 * - its graph state is checkpointed in MongoDB after every step;
 * - who is working on it is a lease in `planner_runs`, taken with one
 *   conditional update, so two instances never work on the same run;
 * - a background failure and the refund flag are kept there too.
 * If the instance working on a run dies, its lease runs out and the next
 * poll, on any instance, takes the run over and resumes from the last
 * checkpoint.
 */
@Injectable()
export class PlannerGraphService implements OnModuleDestroy {
  private readonly logger = new Logger(PlannerGraphService.name);
  private readonly graph: ReturnType<typeof createPlannerGraph>;
  /** This process, as a lease holder. */
  private readonly instanceId = randomUUID();
  /** Heartbeats of the runs this process is working on. */
  private readonly heartbeats = new Set<NodeJS.Timeout>();

  constructor(
    plannerAgent: PlannerAgent,
    tripPlanningService: TripPlanningService,
    tripOptionsService: TripOptionsService,
    @Inject(PLANNER_CHECKPOINTER)
    private readonly checkpointer: BaseCheckpointSaver,
    @Inject(PLANNER_RUNS) private readonly runs: PlannerRuns,
    @Optional() private readonly quota?: AiQuotaService,
  ) {
    this.graph = createPlannerGraph({
      planner: plannerAgent,
      options: tripOptionsService,
      persist: (userId, input, context) =>
        tripPlanningService.review(userId, input, context),
      checkpointer,
    });
  }

  /**
   * Shutting down: stop renewing leases. The work dies with the process, its
   * leases run out, and another instance resumes those runs.
   */
  onModuleDestroy() {
    for (const timer of this.heartbeats) clearInterval(timer);
    this.heartbeats.clear();
  }

  /** Begins drafting in the background; poll `get` for progress. */
  async start(userId: string, input: StartPlanRunInput): Promise<PlanRunView> {
    const runId = randomUUID();

    // Recorded before answering, so a poll on any instance finds it.
    await this.runs.create(
      {
        runId,
        userId,
        destination: input.request.destination,
        startDate: input.request.startDate,
        endDate: input.request.endDate,
        request: input.request,
        currency: input.currency,
      },
      this.instanceId,
      this.leaseEnd(),
    );

    this.runInBackground(userId, runId, () =>
      this.graph.invoke({ userId, input }, this.config(userId, runId)),
    );

    return {
      runId,
      status: 'drafting',
      stage: 'finding_options',
      plan: null,
      options: null,
      picks: null,
      travelId: null,
      stayId: null,
      issues: [],
      grounding: null,
      generations: 0,
      result: null,
    };
  }

  async get(userId: string, runId: string): Promise<PlanRunView> {
    return this.view(userId, runId);
  }

  /**
   * The traveler's unfinished runs, so a run started in a closed tab (or on
   * another device) can be picked up instead of being paid for twice.
   */
  listActive(userId: string): Promise<PlanRunSummary[]> {
    return this.runs.listActive(userId);
  }

  /** Ends a run the traveler no longer wants. Refused while it is working. */
  async cancel(userId: string, runId: string): Promise<void> {
    const known = await this.runs.get(runId, userId);
    const snapshot = await this.graph.getState(this.config(userId, runId));

    if (!known && !(snapshot.values as Partial<PlannerGraphState>)?.input) {
      throw new NotFoundException('Plan run not found.');
    }

    await this.claim(userId, runId);
    await this.discard(userId, runId);
    await this.runs.remove(runId);
  }

  /** Applies the human decision to a run that is awaiting approval. */
  async decide(
    userId: string,
    runId: string,
    decision: PlanDecision,
  ): Promise<PlanRunView> {
    // 404 before anything is written for a run that doesn't exist.
    await this.snapshot(userId, runId);
    await this.claim(userId, runId);

    try {
      // Read again under the lease: another instance may have answered first.
      const snapshot = await this.snapshot(userId, runId);

      if (!snapshot.next.includes(APPROVAL_NODE)) {
        throw new ConflictException('This plan run is not awaiting approval.');
      }

      if (decision.approved && decision.plan) {
        const input = snapshot.values.input as StartPlanRunInput;
        const issues = validatePlan(decision.plan, input.request);

        if (issues.length > 0) {
          throw new BadRequestException({
            message: 'The edited plan is not valid.',
            issues,
          });
        }
      }
    } catch (error) {
      await this.runs.release(runId, this.instanceId);
      throw error;
    }

    const resume = () =>
      this.graph.invoke(
        new Command({ resume: decision }),
        this.config(userId, runId),
      );

    if (!decision.approved && (decision.feedback || hasPicks(decision.picks))) {
      // A revision calls the model again: run it in the background, and if it
      // fails put the run back at the approval step with the old draft.
      this.runInBackground(userId, runId, resume, { restoreOnError: true });

      return this.view(userId, runId);
    }

    // Saving or discarding is quick; do it now so the answer is final.
    try {
      await resume();
    } catch (error) {
      await this.discard(userId, runId);
      await this.runs.remove(runId);
      throw error;
    }
    await this.runs.release(runId, this.instanceId);

    return this.view(userId, runId);
  }

  /**
   * Step 1: how to get there and back. Only a way that fits the budget can be
   * chosen; `proceed: false` ends the run to change the details.
   */
  answerTravel(userId: string, runId: string, answer: BudgetAnswer) {
    return this.answerStep(userId, runId, TRAVEL_NODE, answer, (values) => {
      const step = travelStep(values.input!.request, values.options);
      const choice = step?.choices.find((c) => c.option.id === answer.travelId);

      if (!choice) {
        throw new BadRequestException('Choose one of the ways shown.');
      }
      if (choice.fits === false) {
        throw new BadRequestException(
          'That way there costs more than the budget allows. Pick one that fits, or change the trip details.',
        );
      }
    });
  }

  /**
   * Step 2: where to stay, or `hotelId: null` to let Voyager choose. A stay
   * that leaves too little for the days is refused.
   */
  answerStay(userId: string, runId: string, answer: StayAnswer) {
    return this.answerStep(userId, runId, STAY_NODE, answer, (values) => {
      if (!answer.hotelId) return;

      const step = stayStep(
        values.input!.request,
        values.options,
        values.travelId,
      );
      const choice = step?.choices.find((c) => c.id === answer.hotelId);

      if (!choice) {
        throw new BadRequestException('Choose one of the stays shown.');
      }
      if (choice.fits === false) {
        throw new BadRequestException(
          'That stay leaves too little of the budget for the days. Pick one that fits, or change the trip details.',
        );
      }
    });
  }

  /**
   * Answers a run paused because the budget can't cover the trip: go on with
   * a way there that fits, or end it to change the details. A way there that
   * still doesn't fit is refused: Voyager doesn't draft plans it knows are
   * over budget.
   */
  answerBudget(userId: string, runId: string, answer: BudgetAnswer) {
    return this.answerStep(userId, runId, BUDGET_NODE, answer, (values) => {
      const check = answer.travelId
        ? checkFeasibility(
            values.input!.request,
            values.options,
            answer.travelId,
          )
        : null;

      if (!check?.fits || check.travelId !== answer.travelId) {
        throw new BadRequestException(
          'That choice still costs more than the budget. Pick a way there that fits, or change the trip details.',
        );
      }
    });
  }

  /**
   * Resumes a run paused at `node`. Going on runs in the background (the next
   * step may draft the plan); ending is immediate. `check` validates a
   * "proceed" answer against the run's own options before anything resumes.
   */
  private async answerStep(
    userId: string,
    runId: string,
    node: string,
    answer: { proceed: boolean },
    check: (values: PlannerGraphState) => void,
  ): Promise<PlanRunView> {
    await this.snapshot(userId, runId);
    await this.claim(userId, runId);

    try {
      // Read again under the lease: another instance may have answered first.
      const snapshot = await this.snapshot(userId, runId);

      if (!snapshot.next.includes(node)) {
        throw new ConflictException(
          'This plan run is not waiting on that step.',
        );
      }

      if (answer.proceed) check(snapshot.values);
    } catch (error) {
      await this.runs.release(runId, this.instanceId);
      throw error;
    }

    const resume = () =>
      this.graph.invoke(
        new Command({ resume: answer }),
        this.config(userId, runId),
      );

    if (answer.proceed) {
      this.runInBackground(userId, runId, resume);
      return this.view(userId, runId);
    }

    try {
      await resume();
    } finally {
      await this.runs.release(runId, this.instanceId);
    }
    return this.view(userId, runId);
  }

  private leaseEnd(now = Date.now()) {
    return new Date(now + RUN_LEASE_MS);
  }

  /** Takes the run's lease for this instance, or 409 if someone holds it. */
  private async claim(userId: string, runId: string) {
    const won = await this.runs.acquire(
      runId,
      userId,
      this.instanceId,
      new Date(),
      this.leaseEnd(),
    );

    if (!won) {
      throw new ConflictException('This plan run is already being processed.');
    }
  }

  /**
   * Runs `work` on a run this instance holds the lease for, renewing the
   * lease until it ends, then gives the run back with any failure recorded.
   */
  private runInBackground(
    userId: string,
    runId: string,
    work: () => Promise<unknown>,
    options: { restoreOnError?: boolean } = {},
  ) {
    const heartbeat = setInterval(() => {
      void this.runs
        .renew(runId, this.instanceId, this.leaseEnd())
        .then((held) => {
          if (!held) {
            this.logger.warn(`Lost the lease on plan run ${runId}.`);
          }
        })
        .catch(() => undefined);
    }, RUN_HEARTBEAT_MS);
    heartbeat.unref();
    this.heartbeats.add(heartbeat);

    let failure: PlanRunError | undefined;

    void work()
      .catch(async (error: unknown) => {
        failure = toFailure(error);
        // Background work has no request to fail: report server faults here.
        if (failure.statusCode >= 500) {
          reportError(error, { where: 'planner-run', runId });
          await this.refundRun(userId, runId);
        }
        this.logger.error(
          `Plan run ${runId} failed: ${error instanceof Error ? error.message : String(error)}`,
        );

        if (options.restoreOnError) await this.restoreDraft(userId, runId);
      })
      .finally(async () => {
        clearInterval(heartbeat);
        this.heartbeats.delete(heartbeat);
        try {
          await this.runs.release(runId, this.instanceId, failure);
        } catch (error) {
          // The lease runs out on its own; the run is then resumed.
          this.logger.warn(
            `Could not release plan run ${runId}: ${String(error)}`,
          );
        }
      });
  }

  /**
   * The run's AI use (taken when it started) comes back when our side fails
   * it: the traveler shouldn't pay for an outage. Once per run, across
   * instances.
   */
  private async refundRun(userId: string, runId: string) {
    if (!this.quota) return;
    if (await this.runs.markRefunded(runId)) {
      await this.quota.refundUse(userId);
    }
  }

  /**
   * After a failed revision the graph has already left the approval step.
   * Re-enter it with the existing draft, so the traveler can still save it
   * (or try another revision) instead of losing it.
   */
  private async restoreDraft(userId: string, runId: string) {
    const config = this.config(userId, runId);

    try {
      await this.graph.updateState(
        config,
        { issues: [], feedback: [], status: 'drafting', stage: 'review' },
        'validate',
      );
      // Runs the approval step, which pauses again right away.
      await this.graph.invoke(null, config);
    } catch (error) {
      this.logger.error(
        `Could not restore the draft for run ${runId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private async view(userId: string, runId: string): Promise<PlanRunView> {
    const now = new Date();
    // Read before the snapshot: a quick step can finish while it loads, and a
    // mid-run snapshot taken as "not running" looked like a finished run (and
    // was discarded). If it was running when we looked, report it as such.
    const run = await this.runs.get(runId, userId);
    const running = isRunning(run, now);
    const snapshot = await this.graph.getState(this.config(userId, runId));
    const values = snapshot.values as Partial<PlannerGraphState> | undefined;
    const started = Boolean(values?.input);

    if (!run && !started) {
      throw new NotFoundException('Plan run not found.');
    }

    if (!started) {
      // Just kicked off: the first checkpoint isn't written yet.
      if (running) return this.snapshotView(runId, {}, 'drafting');

      // It ended before its first checkpoint (failed, or its instance died):
      // there is nothing to resume.
      const error = (await this.runs.takeError(runId)) ?? {
        statusCode: 500,
        message: 'The plan could not be completed.',
      };
      await this.runs.remove(runId);
      return this.snapshotView(runId, {}, 'error', error);
    }

    // Stopped mid-way (not paused for the traveler) because the instance
    // working on it died: its lease ran out. Carry on from the last
    // checkpoint; the lease makes sure only one instance does. A run that
    // failed normally gave its lease back, and is not retried.
    const pausedForTraveler = snapshot.tasks.some(
      (task) => task.interrupts.length > 0,
    );
    const abandoned = !run || isAbandoned(run, now);

    if (abandoned && snapshot.next.length > 0 && !pausedForTraveler) {
      const won = await this.runs.acquire(
        runId,
        userId,
        this.instanceId,
        now,
        this.leaseEnd(now.getTime()),
      );
      if (won) {
        this.logger.log(`Resuming plan run ${runId} after its worker stopped.`);
        this.runInBackground(userId, runId, () =>
          this.graph.invoke(null, this.config(userId, runId)),
        );
      }
      return this.snapshotView(
        runId,
        snapshot.values as PlannerGraphState,
        'drafting',
      );
    }

    const state = values as PlannerGraphState;
    const hasDraft = Boolean(state.plan);
    const waitingAt = running
      ? undefined
      : snapshot.next.find((node) => WAITING[node]);
    const awaiting = Boolean(waitingAt);

    // A failure is reported once. Without any draft the run is over; with a
    // draft (a failed revision) the draft stays available to approve.
    const error =
      !running && run?.error
        ? ((await this.runs.takeError(runId)) ?? undefined)
        : undefined;

    if (error && !hasDraft) {
      await this.discard(userId, runId);
      await this.runs.remove(runId);

      return this.snapshotView(runId, state, 'error', error);
    }

    const status: PlanRunStatus | 'error' = waitingAt
      ? WAITING[waitingAt]
      : running
        ? 'drafting'
        : state.status;

    const view = this.snapshotView(runId, state, status, error);
    const request = state.input!.request;

    if (waitingAt === BUDGET_NODE) {
      const feasibility = checkFeasibility(
        request,
        state.options,
        state.travelId,
      );
      if (feasibility && !feasibility.fits) view.feasibility = feasibility;
    }
    if (waitingAt === TRAVEL_NODE) {
      view.travelStep = travelStep(request, state.options) ?? undefined;
    }
    if (waitingAt === STAY_NODE) {
      view.stayStep =
        stayStep(request, state.options, state.travelId) ?? undefined;
    }

    if (!awaiting && !running) {
      await this.discard(userId, runId);
      await this.runs.remove(runId);
    }

    return view;
  }

  private snapshotView(
    runId: string,
    state: Partial<PlannerGraphState>,
    status: PlanRunView['status'],
    error?: PlanRunError,
  ): PlanRunView {
    return {
      runId,
      status,
      stage: state.stage ?? 'finding_options',
      plan: state.plan ?? null,
      options: state.options ?? null,
      picks: state.picks ?? null,
      travelId: state.travelId ?? null,
      stayId: state.stayId ?? null,
      issues: status === 'failed' ? (state.issues ?? []) : [],
      grounding: state.grounding ?? null,
      generations: state.generations ?? 0,
      result: state.result ?? null,
      ...(error && { error }),
    };
  }

  private async snapshot(userId: string, runId: string) {
    const snapshot = await this.graph.getState(this.config(userId, runId));

    if (!(snapshot.values as Partial<PlannerGraphState> | undefined)?.input) {
      throw new NotFoundException('Plan run not found.');
    }

    return {
      next: snapshot.next,
      values: snapshot.values as PlannerGraphState,
    };
  }

  private async discard(userId: string, runId: string) {
    try {
      await this.checkpointer.deleteThread(this.threadId(userId, runId));
    } catch (error) {
      this.logger.warn(
        `Could not release plan run ${runId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private config(userId: string, runId: string) {
    return {
      configurable: { thread_id: this.threadId(userId, runId) },
      // Safety net only: generation counts already bound the loops.
      recursionLimit: 30,
      // Save each checkpoint before going on. With the default ("async")
      // invoke() can resolve before a pause is saved, so a poll in between
      // saw a finished run and discarded it.
      durability: 'sync' as const,
    };
  }

  private threadId(userId: string, runId: string) {
    return `planner:${userId}:${runId}`;
  }
}
