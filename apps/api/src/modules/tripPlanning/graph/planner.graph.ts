import type { PlanContextInput } from '../tripPlan.types';
import { hasPicks, picksToFeedback } from './plan-picks';
import {
  Annotation,
  type BaseCheckpointSaver,
  END,
  interrupt,
  START,
  StateGraph,
} from '@langchain/langgraph';
import type {
  PlannerGrounding,
  PlannerRevision,
} from 'src/modules/ai/agents/planner/planner.prompt';
import type { PlannerResponse } from 'src/modules/ai/agents/planner/planner.schema';
import type {
  OptionsRequest,
  TripOptions,
} from '../options/trip-options.types';
import type { DraftTripPlanInput } from '../schema/draft-trip-plan.schema';
import { ReviewTripPlanSchema } from '../schema/review-trip-plan.schema';
import {
  budgetAfterTravel,
  checkFeasibility,
  guideBudget,
  type Feasibility,
} from '../options/budget';
import { budgetIssues, validatePlan } from './plan-validation';
import { clearDoubleCounts } from './plan-costs';
import { groundPlan, type GroundingReport } from './plan-grounding';
import { chosenTravel } from '../options/getting-there';
import { stayStep, travelStep } from '../options/steps';
import {
  BudgetAnswerSchema,
  PlanDecisionSchema,
  StayAnswerSchema,
  type PlanPicks,
  type StartPlanRunInput,
} from './plannerGraph.schema';

/** Upper bound on planner generations per run (retries + revisions). */
export const MAX_PLAN_GENERATIONS = 3;

export type PlanRunStatus =
  | 'drafting'
  /** Step 1: choosing how to get there and back. */
  | 'awaiting_travel'
  /** Step 2: choosing where to stay. */
  | 'awaiting_stay'
  | 'awaiting_budget'
  | 'awaiting_approval'
  | 'approved'
  | 'saved'
  | 'rejected'
  | 'failed';

/**
 * What the run is doing right now, for the progress display. Each node sets
 * the stage of the step that comes *next*, because a node's state is only
 * visible once it finishes.
 */
export type PlanStage =
  'finding_options' | 'drafting' | 'checking' | 'review' | 'saving';

export interface PlannerGraphDeps {
  planner: {
    execute(
      userId: string,
      request: DraftTripPlanInput,
      revision?: PlannerRevision,
      grounding?: PlannerGrounding,
    ): Promise<PlannerResponse>;
  };
  options: {
    gather(request: OptionsRequest): Promise<TripOptions>;
    toGrounding(
      options: TripOptions,
      trip?: {
        budget?: number | null;
        startDate: string;
        endDate: string;
        stayType?: 'hotel' | 'budget' | 'none';
        travelId?: string | null;
      },
    ): PlannerGrounding;
  };
  persist(
    userId: string,
    input: ReturnType<typeof ReviewTripPlanSchema.parse>,
    context: PlanContextInput,
  ): Promise<unknown>;
  checkpointer: BaseCheckpointSaver;
  maxGenerations?: number;
}

/**
 * Payload surfaced when the budget can't cover even the leanest version of
 * the trip: why, and what would make it work.
 */
export interface BudgetCheckRequest {
  type: 'budget_check';
  feasibility: Feasibility;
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
  /** Hotels, restaurants, places and flights gathered once per run. */
  options: last<TripOptions | null>(() => null),
  plan: last<PlannerResponse | null>(() => null),
  /** How many of the plan's activities are at venues from the live lists. */
  grounding: last<GroundingReport | null>(() => null),
  /** Problems found by deterministic validation of the current plan. */
  issues: last<string[]>(() => []),
  /** Instructions for the next generation (validation issues or reviewer). */
  feedback: last<string[]>(() => []),
  /** What the traveler last asked the plan to be rebuilt around. */
  picks: last<PlanPicks | null>(() => null),
  /** The way there the plan is built around; null means Voyager's pick. */
  travelId: last<string | null>(() => null),
  /** The stay the traveler chose; null lets Voyager choose. */
  stayId: last<string | null>(() => null),
  generations: last<number>(() => 0),
  stage: last<PlanStage>(() => 'finding_options'),
  status: last<PlanRunStatus>(() => 'drafting'),
  result: last<unknown>(() => null),
});

type State = typeof PlannerState.State;
export type PlannerGraphState = State;

/**
 *   START -> gather -> travelChoice -> budgetCheck -> stayChoice -> generate -> validate --ok--> approval --approved--> persist -> END
 *
 *   The traveler decides step by step before anything is drafted:
 *   travelChoice: how to get there and back (pauses when there are options);
 *   only a way that fits the budget can be chosen.
 *   stayChoice: where to stay (pauses when there are stays to pick from), or
 *   let Voyager choose; a stay that leaves too little is refused.
 *   Either step can end the run so the traveler can change their details.
 *
 *   budgetCheck: pauses only when the budget can't cover even the leanest
 *   version of the trip (travel there and back, the cheapest stay, frugal
 *   days). The traveler can switch to a way there that fits; otherwise the
 *   run ends so they can change the details. There is no "plan anyway": a
 *   plan that can't fit would only pretend to.
 *
 *                         ^           |                 |
 *                         |   issues, budget left       +--rejected + feedback, budget left
 *                         +-----------+-----------------+
 *
 *   validate: issues and budget exhausted -> fail -> END
 *   approval: rejected without feedback / budget exhausted -> END
 *
 * `gather` fetches real options once; the planner builds the itinerary from
 * them, and the same options are shown to the traveler. Nothing is persisted
 * until a human approves, and generations are capped, so the loop terminates.
 */
export function createPlannerGraph(deps: PlannerGraphDeps) {
  const maxGenerations = deps.maxGenerations ?? MAX_PLAN_GENERATIONS;

  const gather = async (state: State) => {
    const { request, currency } = requireInput(state);

    const options = await deps.options.gather({
      destination: request.destination,
      startDate: request.startDate,
      endDate: request.endDate,
      travelers: request.travelers,
      currency,
      origin: request.origin,
      travelMode: request.travelMode,
      stayType: request.stayType,
      budget: request.budget,
      userId: state.userId,
    });

    return { options, stage: 'drafting' as const };
  };

  const travelChoice = (state: State) => {
    // Step 1. Side-effect free: everything before interrupt() re-runs on resume.
    const { request } = requireInput(state);
    const step = travelStep(request, state.options);
    if (!step) return {};

    const answer = BudgetAnswerSchema.parse(interrupt(step));

    // The service checks the choice exists and fits before resuming.
    return answer.proceed && answer.travelId
      ? { travelId: answer.travelId }
      : { status: 'rejected' as const };
  };

  const stayChoice = (state: State) => {
    // Step 2. Side-effect free, as above.
    const { request } = requireInput(state);
    const step = stayStep(request, state.options, state.travelId);
    if (!step) return {};

    const answer = StayAnswerSchema.parse(interrupt(step));

    return answer.proceed
      ? { stayId: answer.hotelId ?? null, stage: 'drafting' as const }
      : { status: 'rejected' as const };
  };

  const budgetCheck = (state: State) => {
    // Pauses the run when the budget can't cover the trip, before a paid
    // model call. Side-effect free: it re-runs on resume.
    const { request } = requireInput(state);
    const feasibility = checkFeasibility(
      request,
      state.options,
      state.travelId,
    );

    if (!feasibility || feasibility.fits) return {};

    const payload: BudgetCheckRequest = { type: 'budget_check', feasibility };
    const answer = BudgetAnswerSchema.parse(interrupt(payload));

    // The service only lets a run go on with a way there that fits.
    return answer.proceed && answer.travelId
      ? { travelId: answer.travelId, stage: 'drafting' as const }
      : { status: 'rejected' as const };
  };

  const generate = async (state: State) => {
    const input = requireInput(state);
    const revision: PlannerRevision | undefined = state.feedback.length
      ? {
          feedback: state.feedback,
          previousPlan: state.plan ?? undefined,
        }
      : undefined;

    const grounding = state.options
      ? deps.options.toGrounding(state.options, {
          ...input.request,
          travelId: state.travelId,
        })
      : undefined;
    // The traveler chose the stay: it's the only one the planner may use.
    const chosenStay = state.stayId
      ? state.options?.hotels.items.find((h) => h.id === state.stayId)
      : undefined;
    if (grounding && chosenStay) {
      grounding.hotels = grounding.hotels.filter(
        (h) => h.name === chosenStay.name,
      );
    }

    const drafted = await deps.planner.execute(
      state.userId,
      { ...input.request, currency: input.currency },
      revision,
      grounding,
    );
    // Travel and the stay are costed apart: clear them from the activities
    // so they aren't counted twice.
    const costed = clearDoubleCounts(
      drafted,
      chosenTravel(state.options?.travel, state.travelId),
      input.request.destination,
    );
    // A name the traveler chose wins over the one the model made up.
    const named = input.request.tripName
      ? { ...costed, tripTitle: input.request.tripName }
      : costed;
    // Venue ids checked against this run's lists; made-up ones dropped.
    const { plan, report } = groundPlan(named, state.options);

    return {
      plan,
      grounding: report,
      feedback: [],
      issues: [],
      generations: state.generations + 1,
      stage: 'checking' as const,
      status: 'drafting' as const,
    };
  };

  const validate = (state: State) => {
    const { request, currency } = requireInput(state);
    const plan = state.plan as PlannerResponse;
    // Travel is paid first; the stay and the days share what's left.
    const afterTravel = request.budget
      ? budgetAfterTravel(request.budget, state.options, state.travelId)
      : null;
    const guide =
      afterTravel && state.options
        ? guideBudget({
            budget: afterTravel.remaining,
            startDate: request.startDate,
            endDate: request.endDate,
            hotels: state.options.hotels.items,
          })
        : null;
    // Meals at unlisted restaurants go back for another draft while drafts
    // remain; on the last one they are kept and shown as not verified, so a
    // thin venue list can't fail a run that is otherwise fine.
    const draftsLeft = state.generations < maxGenerations;
    const issues = [
      ...validatePlan(plan, request),
      ...budgetIssues(
        plan,
        { ...request, currency },
        guide,
        afterTravel?.travel,
      ),
      ...(draftsLeft ? groundPlan(plan, state.options).issues : []),
    ];

    return {
      issues,
      feedback: issues,
      // Another attempt follows only if there are issues and budget left.
      stage:
        issues.length > 0 && state.generations < maxGenerations
          ? ('drafting' as const)
          : ('review' as const),
    };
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
      // An edited plan comes from the client: its venue ids are re-checked,
      // so only a venue from this run's lists is saved as verified.
      const edited = decision.plan
        ? groundPlan(decision.plan, state.options)
        : null;

      return {
        status: 'approved' as const,
        stage: 'saving' as const,
        plan: edited?.plan ?? state.plan,
        ...(edited && { grounding: edited.report }),
      };
    }

    return {
      status: 'rejected' as const,
      // A revision starts from drafting; a plain discard ends the run.
      stage: 'drafting' as const,
      feedback: [
        ...picksToFeedback(decision.picks, state.options),
        ...(decision.feedback ? [decision.feedback] : []),
      ],
      picks: hasPicks(decision.picks) ? decision.picks : state.picks,
      // A hotel picked at review replaces the one chosen at step 2.
      stayId: decision.picks?.hotelId ?? state.stayId,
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
      // Kept with the trip so it shows what the review showed, including the
      // way there the plan was built around.
      {
        options:
          state.options?.travel && state.travelId
            ? {
                ...state.options,
                travel: { ...state.options.travel, chosenId: state.travelId },
              }
            : state.options,
        picks: state.picks,
      },
    );

    return { status: 'saved' as const, result };
  };

  return (
    new StateGraph(PlannerState)
      .addNode('gather', gather)
      .addNode('travelChoice', travelChoice)
      .addNode('budgetCheck', budgetCheck)
      .addNode('stayChoice', stayChoice)
      .addNode('generate', generate)
      .addNode('validate', validate)
      .addNode('fail', fail)
      .addNode('approval', approval)
      .addNode('persist', persist)
      .addEdge(START, 'gather')
      .addEdge('gather', 'travelChoice')
      // At any step the traveler may choose to change their details: end there.
      .addConditionalEdges(
        'travelChoice',
        (state) => (state.status === 'rejected' ? END : 'budgetCheck'),
        ['budgetCheck', END],
      )
      .addConditionalEdges(
        'budgetCheck',
        (state) => (state.status === 'rejected' ? END : 'stayChoice'),
        ['stayChoice', END],
      )
      .addConditionalEdges(
        'stayChoice',
        (state) => (state.status === 'rejected' ? END : 'generate'),
        ['generate', END],
      )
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
      .compile({ checkpointer: deps.checkpointer })
  );
}

function requireInput(state: State): StartPlanRunInput {
  if (!state.input) {
    throw new Error('Planner run started without input.');
  }

  return state.input;
}
