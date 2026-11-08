import { Command, type BaseCheckpointSaver } from '@langchain/langgraph';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PlannerAgent } from 'src/modules/ai/agents/planner/planner.agent';
import type { TripOptions } from '../options/trip-options.types';
import { TripOptionsService } from '../options/trip-options.service';
import { TripPlanningService } from '../tripPlanning.service';
import { validatePlan } from './plan-validation';
import {
  createPlannerGraph,
  type PlannerGraphState,
  type PlanRunStatus,
  type PlanStage,
} from './planner.graph';
import { hasPicks } from './plan-picks';
import type {
  BudgetAnswer,
  PlanDecision,
  PlanPicks,
  StartPlanRunInput,
} from './plannerGraph.schema';
import { checkFeasibility, type Feasibility } from '../options/budget';

export const PLANNER_CHECKPOINTER = Symbol('PLANNER_CHECKPOINTER');

const APPROVAL_NODE = 'approval';
const BUDGET_NODE = 'budgetCheck';

/** A failure to show the traveler (never raw provider output). */
export interface PlanRunError {
  /** HTTP-style status, e.g. 503 when the AI service is unavailable. */
  statusCode: number;
  message: string;
}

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
  /** Unresolved validation problems (only set when the run failed). */
  issues: string[];
  generations: number;
  /** Set once the plan was saved. */
  result: unknown;
  /**
   * Set while the run waits for an answer about a budget that can't work:
   * the least the trip costs, why, and what would make it fit.
   */
  feasibility?: Feasibility;
  /**
   * The last background step failed. With a draft already on screen this is a
   * failed *revision*: the previous draft is still there to approve.
   */
  error?: PlanRunError;
}

interface RunMeta {
  running: boolean;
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
 * can only be addressed by its owner. Runs are only resumable while their
 * checkpoint exists: with the default in-memory checkpointer that means a
 * single process and no restarts; bind PLANNER_CHECKPOINTER to a durable saver
 * before running multiple instances.
 */
@Injectable()
export class PlannerGraphService {
  private readonly logger = new Logger(PlannerGraphService.name);
  private readonly graph: ReturnType<typeof createPlannerGraph>;
  private readonly runs = new Map<string, RunMeta>();

  constructor(
    plannerAgent: PlannerAgent,
    tripPlanningService: TripPlanningService,
    tripOptionsService: TripOptionsService,
    @Inject(PLANNER_CHECKPOINTER)
    private readonly checkpointer: BaseCheckpointSaver,
  ) {
    this.graph = createPlannerGraph({
      planner: plannerAgent,
      options: tripOptionsService,
      persist: (userId, input, context) =>
        tripPlanningService.review(userId, input, context),
      checkpointer,
    });
  }

  /** Begins drafting in the background; poll `get` for progress. */
  start(userId: string, input: StartPlanRunInput): PlanRunView {
    const runId = randomUUID();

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
      issues: [],
      generations: 0,
      result: null,
    };
  }

  async get(userId: string, runId: string): Promise<PlanRunView> {
    return this.view(userId, runId);
  }

  /** Applies the human decision to a run that is awaiting approval. */
  async decide(
    userId: string,
    runId: string,
    decision: PlanDecision,
  ): Promise<PlanRunView> {
    const key = this.threadId(userId, runId);

    if (this.runs.get(key)?.running) {
      throw new ConflictException('This plan run is already being processed.');
    }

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
    this.runs.set(key, { running: true });
    try {
      await resume();
    } catch (error) {
      await this.discard(userId, runId);
      this.runs.delete(key);
      throw error;
    }
    this.runs.set(key, { running: false });

    return this.view(userId, runId);
  }

  /**
   * Answers a run paused because the budget can't cover the trip: go on with
   * a way there that fits (drafts in the background), or end it to change
   * the details. A way there that still doesn't fit is refused: Voyager
   * doesn't draft plans it knows are over budget.
   */
  async answerBudget(
    userId: string,
    runId: string,
    answer: BudgetAnswer,
  ): Promise<PlanRunView> {
    const key = this.threadId(userId, runId);

    if (this.runs.get(key)?.running) {
      throw new ConflictException('This plan run is already being processed.');
    }

    const snapshot = await this.snapshot(userId, runId);

    if (!snapshot.next.includes(BUDGET_NODE)) {
      throw new ConflictException(
        'This plan run is not waiting on its budget.',
      );
    }

    if (answer.proceed) {
      const { input, options } = snapshot.values;
      const check =
        answer.travelId && input
          ? checkFeasibility(input.request, options, answer.travelId)
          : null;

      if (!check?.fits || check.travelId !== answer.travelId) {
        throw new BadRequestException(
          'That choice still costs more than the budget. Pick a way there that fits, or change the trip details.',
        );
      }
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

    await resume();
    return this.view(userId, runId);
  }

  private runInBackground(
    userId: string,
    runId: string,
    work: () => Promise<unknown>,
    options: { restoreOnError?: boolean } = {},
  ) {
    const meta: RunMeta = { running: true };

    this.runs.set(this.threadId(userId, runId), meta);

    void work()
      .catch(async (error: unknown) => {
        meta.error = toFailure(error);
        this.logger.error(
          `Plan run ${runId} failed: ${error instanceof Error ? error.message : String(error)}`,
        );

        if (options.restoreOnError) await this.restoreDraft(userId, runId);
      })
      .finally(() => {
        meta.running = false;
      });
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
    const key = this.threadId(userId, runId);
    const meta = this.runs.get(key);
    const snapshot = await this.graph.getState(this.config(userId, runId));
    const values = snapshot.values as Partial<PlannerGraphState> | undefined;
    const started = Boolean(values?.input);

    if (!meta && !started) {
      throw new NotFoundException('Plan run not found.');
    }

    // Just kicked off: the first checkpoint isn't written yet.
    if (!started) {
      return this.snapshotView(runId, {}, 'drafting', meta?.error);
    }

    const state = values as PlannerGraphState;
    const hasDraft = Boolean(state.plan);
    const awaitingBudget =
      snapshot.next.includes(BUDGET_NODE) && !meta?.running;
    const awaiting =
      (snapshot.next.includes(APPROVAL_NODE) || awaitingBudget) &&
      !meta?.running;

    // A failure is reported once. Without any draft the run is over; with a
    // draft (a failed revision) the draft stays available to approve.
    const error = meta?.error;

    if (error && !meta?.running) {
      meta.error = undefined;

      if (!hasDraft) {
        await this.discard(userId, runId);
        this.runs.delete(key);

        return this.snapshotView(runId, state, 'error', error);
      }
    }

    const status: PlanRunStatus | 'error' = awaitingBudget
      ? 'awaiting_budget'
      : awaiting
        ? 'awaiting_approval'
        : meta?.running
          ? 'drafting'
          : state.status;

    const view = this.snapshotView(runId, state, status, error);

    if (awaitingBudget) {
      const feasibility = checkFeasibility(
        state.input!.request,
        state.options,
        state.travelId,
      );
      if (feasibility && !feasibility.fits) view.feasibility = feasibility;
    }

    if (!awaiting && !meta?.running) {
      await this.discard(userId, runId);
      this.runs.delete(key);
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
      issues: status === 'failed' ? (state.issues ?? []) : [],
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
    };
  }

  private threadId(userId: string, runId: string) {
    return `planner:${userId}:${runId}`;
  }
}
