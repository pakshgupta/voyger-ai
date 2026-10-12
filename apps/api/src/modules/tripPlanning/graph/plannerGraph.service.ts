import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Command, type BaseCheckpointSaver } from '@langchain/langgraph';
import { randomUUID } from 'node:crypto';
import { PlannerAgent } from 'src/modules/ai/agents/planner/planner.agent';
import { TripPlanningService } from '../tripPlanning.service';
import { validatePlan } from './plan-validation';
import {
  createPlannerGraph,
  type PlanApprovalRequest,
  type PlannerGraphState,
  type PlanRunStatus,
} from './planner.graph';
import type { PlanDecision, StartPlanRunInput } from './plannerGraph.schema';

export const PLANNER_CHECKPOINTER = Symbol('PLANNER_CHECKPOINTER');

const APPROVAL_NODE = 'approval';

export interface PlanRunView {
  runId: string;
  status: PlanRunStatus;
  plan: unknown;
  /** Unresolved validation problems (only set when the run failed). */
  issues: string[];
  generations: number;
  /** Set once the plan was saved. */
  result: unknown;
}

/**
 * Runs the planner graph for a user. The thread id is built server-side from
 * the authenticated user id, so a run can only be addressed by its owner.
 *
 * Runs are only resumable while their checkpoint exists. With the default
 * in-memory checkpointer that means a single process and no restarts; bind
 * PLANNER_CHECKPOINTER to a durable saver before running multiple instances.
 */
@Injectable()
export class PlannerGraphService {
  private readonly logger = new Logger(PlannerGraphService.name);
  private readonly graph: ReturnType<typeof createPlannerGraph>;
  private readonly inFlight = new Set<string>();

  constructor(
    plannerAgent: PlannerAgent,
    tripPlanningService: TripPlanningService,
    @Inject(PLANNER_CHECKPOINTER)
    private readonly checkpointer: BaseCheckpointSaver,
  ) {
    this.graph = createPlannerGraph({
      planner: plannerAgent,
      persist: (userId, input) => tripPlanningService.review(userId, input),
      checkpointer,
    });
  }

  /** Generates and validates a plan, then pauses for human approval. */
  async start(userId: string, input: StartPlanRunInput): Promise<PlanRunView> {
    const runId = randomUUID();
    const config = this.config(userId, runId);

    await this.guarded(userId, runId, () =>
      this.graph.invoke({ userId, input }, config),
    );

    return this.view(userId, runId);
  }

  async get(userId: string, runId: string): Promise<PlanRunView> {
    return this.view(userId, runId, { finish: false });
  }

  /** Applies the human decision to a run that is awaiting approval. */
  async decide(
    userId: string,
    runId: string,
    decision: PlanDecision,
  ): Promise<PlanRunView> {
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

    await this.guarded(userId, runId, () =>
      this.graph.invoke(
        new Command({ resume: decision }),
        this.config(userId, runId),
      ),
    );

    return this.view(userId, runId);
  }

  private async view(
    userId: string,
    runId: string,
    options: { finish: boolean } = { finish: true },
  ): Promise<PlanRunView> {
    const { values, next } = await this.snapshot(userId, runId);
    const awaiting = next.includes(APPROVAL_NODE);
    const status: PlanRunStatus = awaiting
      ? 'awaiting_approval'
      : values.status;

    const view: PlanRunView = {
      runId,
      status,
      plan: values.plan,
      issues: status === 'failed' ? values.issues : [],
      generations: values.generations,
      result: values.result,
    };

    if (!awaiting && options.finish) {
      await this.discard(userId, runId);
    }

    return view;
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

  /** One in-flight operation per run; failed runs release their checkpoint. */
  private async guarded<T>(
    userId: string,
    runId: string,
    work: () => Promise<T>,
  ): Promise<T> {
    const key = this.threadId(userId, runId);

    if (this.inFlight.has(key)) {
      throw new ConflictException('This plan run is already being processed.');
    }

    this.inFlight.add(key);

    try {
      return await work();
    } catch (error) {
      await this.discard(userId, runId);
      throw error;
    } finally {
      this.inFlight.delete(key);
    }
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
      recursionLimit: 25,
    };
  }

  private threadId(userId: string, runId: string) {
    return `planner:${userId}:${runId}`;
  }
}

export type { PlanApprovalRequest };
