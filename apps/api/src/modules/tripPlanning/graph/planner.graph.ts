import {
  Annotation,
  type BaseCheckpointSaver,
  END,
  interrupt,
  START,
  StateGraph,
} from '@langchain/langgraph';
import type { PlannerRevision } from 'src/modules/ai/agents/planner/planner.agent';
import type { PlannerResponse } from 'src/modules/ai/agents/planner/planner.schema';
import type { DraftTripPlanInput } from '../schema/draft-trip-plan.schema';
import { ReviewTripPlanSchema } from '../schema/review-trip-plan.schema';
import { validatePlan } from './plan-validation';
import {
  PlanDecisionSchema,
  type StartPlanRunInput,
} from './plannerGraph.schema';

/** Upper bound on planner generations per run (retries + revisions). */
export const MAX_PLAN_GENERATIONS = 3;

export type PlanRunStatus =
  | 'drafting'
  | 'awaiting_approval'
  | 'approved'
  | 'saved'
  | 'rejected'
  | 'failed';

export interface PlannerGraphDeps {
  planner: {
    execute(
      userId: string,
      request: DraftTripPlanInput,
      revision?: PlannerRevision,
    ): Promise<PlannerResponse>;
  };
  persist(
    userId: string,
    input: ReturnType<typeof ReviewTripPlanSchema.parse>,
  ): Promise<unknown>;
  checkpointer: BaseCheckpointSaver;
  maxGenerations?: number;
}

/** Payload surfaced to the human when the run pauses for approval. */
export interface PlanApprovalRequest {
  type: 'plan_approval';
  plan: PlannerResponse;
  generation: number;
}

const last = <T>(initial: () => T) =>
  Annotation<T>({ reducer: (_current, next) => next, default: initial });

const PlannerState = Annotation.Root({
  userId: last<string>(() => ''),
  input: last<StartPlanRunInput | null>(() => null),
  plan: last<PlannerResponse | null>(() => null),
  /** Problems found by deterministic validation of the current plan. */
  issues: last<string[]>(() => []),
  /** Instructions for the next generation (validation issues or reviewer). */
  feedback: last<string[]>(() => []),
  generations: last<number>(() => 0),
  status: last<PlanRunStatus>(() => 'drafting'),
  result: last<unknown>(() => null),
});

type State = typeof PlannerState.State;
export type PlannerGraphState = State;

/**
 *   START -> generate -> validate --ok--> approval --approved--> persist -> END
 *               ^           |                 |
 *               |   issues, budget left       +--rejected + feedback, budget left
 *               +-----------+-----------------+
 *
 *   validate: issues and budget exhausted -> fail -> END
 *   approval: rejected without feedback / budget exhausted -> END
 *
 * Nothing is persisted until a human approves; generations are capped by
 * `maxGenerations`, so the loop always terminates.
 */
export function createPlannerGraph(deps: PlannerGraphDeps) {
  const maxGenerations = deps.maxGenerations ?? MAX_PLAN_GENERATIONS;

  const generate = async (state: State) => {
    const input = requireInput(state);
    const revision: PlannerRevision | undefined = state.feedback.length
      ? {
          feedback: state.feedback,
          previousPlan: state.plan ?? undefined,
        }
      : undefined;

    const plan = await deps.planner.execute(
      state.userId,
      input.request,
      revision,
    );

    return {
      plan,
      feedback: [],
      issues: [],
      generations: state.generations + 1,
      status: 'drafting' as const,
    };
  };

  const validate = (state: State) => {
    const issues = validatePlan(
      state.plan as PlannerResponse,
      requireInput(state).request,
    );

    return { issues, feedback: issues };
  };

  const fail = () => ({ status: 'failed' as const });

  const approval = (state: State) => {
    // Pauses the run. Everything before interrupt() re-runs on resume, so
    // this node must stay side-effect free.
    const payload: PlanApprovalRequest = {
      type: 'plan_approval',
      plan: state.plan as PlannerResponse,
      generation: state.generations,
    };
    const decision = PlanDecisionSchema.parse(interrupt(payload));

    if (decision.approved) {
      return {
        status: 'approved' as const,
        plan: decision.plan ?? state.plan,
      };
    }

    return {
      status: 'rejected' as const,
      feedback: decision.feedback ? [decision.feedback] : [],
    };
  };

  const persist = async (state: State) => {
    const { request, primaryPlaceId, googlePlaceId, currency, visibility } =
      requireInput(state);

    const result = await deps.persist(
      state.userId,
      ReviewTripPlanSchema.parse({
        primaryPlaceId,
        googlePlaceId,
        currency,
        visibility,
        startDate: request.startDate,
        endDate: request.endDate,
        travelers: request.travelers,
        plan: state.plan,
      }),
    );

    return { status: 'saved' as const, result };
  };

  return new StateGraph(PlannerState)
    .addNode('generate', generate)
    .addNode('validate', validate)
    .addNode('fail', fail)
    .addNode('approval', approval)
    .addNode('persist', persist)
    .addEdge(START, 'generate')
    .addEdge('generate', 'validate')
    .addConditionalEdges(
      'validate',
      (state) => {
        if (state.issues.length === 0) return 'approval';

        return state.generations < maxGenerations ? 'generate' : 'fail';
      },
      ['approval', 'generate', 'fail'],
    )
    .addConditionalEdges(
      'approval',
      (state) => {
        if (state.status === 'approved') return 'persist';

        // Rejected: revise only when the reviewer said what to change.
        return state.feedback.length > 0 && state.generations < maxGenerations
          ? 'generate'
          : END;
      },
      ['persist', 'generate', END],
    )
    .addEdge('fail', END)
    .addEdge('persist', END)
    .compile({ checkpointer: deps.checkpointer });
}

function requireInput(state: State): StartPlanRunInput {
  if (!state.input) {
    throw new Error('Planner run started without input.');
  }

  return state.input;
}
