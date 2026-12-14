import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsesAi } from 'src/common/ai-quota';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { PlannerGraphService } from './graph/plannerGraph.service';
import {
  BudgetAnswerSchema,
  PlanDecisionSchema,
  PlanRunIdSchema,
  StartPlanRunSchema,
  StayAnswerSchema,
  type BudgetAnswer,
  type PlanDecision,
  type StartPlanRunInput,
  type StayAnswer,
} from './graph/plannerGraph.schema';
import {
  DraftTripPlanSchema,
  type DraftTripPlanInput,
} from './schema/draft-trip-plan.schema';
import {
  ReviewTripPlanSchema,
  type ReviewTripPlanInput,
} from './schema/review-trip-plan.schema';
import { TripPlanningService } from './tripPlanning.service';

@ApiTags('Planner')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('planner')
export class TripPlanningController {
  constructor(
    private readonly tripPlanningService: TripPlanningService,
    private readonly plannerGraphService: PlannerGraphService,
  ) {}

  @Post('draft')
  @UsesAi()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Generate an AI itinerary draft (not saved)',
  })
  draft(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(DraftTripPlanSchema)) body: DraftTripPlanInput,
  ) {
    return this.tripPlanningService.draft(user.id, body);
  }

  @Post('review')
  @ApiOperation({
    summary: 'Save a reviewed itinerary as a trip (draft, or confirmed)',
  })
  review(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(ReviewTripPlanSchema))
    body: ReviewTripPlanInput,
  ) {
    return this.tripPlanningService.review(user.id, body);
  }

  /** One AI use per plan, however many steps and retries it takes. */
  @Post('runs')
  @UsesAi()
  @HttpCode(202)
  @ApiOperation({
    summary: 'Start a planner run in the background; poll the run for progress',
  })
  startRun(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(StartPlanRunSchema)) body: StartPlanRunInput,
  ) {
    return this.plannerGraphService.start(user.id, body);
  }

  // Declared before `runs/:runId`, which would otherwise match "active".
  @Get('runs/active')
  @ApiOperation({
    summary:
      "The traveler's unfinished planner runs, to continue one from any tab or device",
  })
  listActiveRuns(@CurrentUser() user: AuthUser) {
    return this.plannerGraphService.listActive(user.id);
  }

  @Delete('runs/:runId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Discard an unfinished planner run' })
  cancelRun(
    @CurrentUser() user: AuthUser,
    @Param('runId', new ZodValidationPipe(PlanRunIdSchema)) runId: string,
  ) {
    return this.plannerGraphService.cancel(user.id, runId);
  }

  @Get('runs/:runId')
  @ApiOperation({ summary: 'Get a planner run awaiting a decision' })
  getRun(
    @CurrentUser() user: AuthUser,
    @Param('runId', new ZodValidationPipe(PlanRunIdSchema)) runId: string,
  ) {
    return this.plannerGraphService.get(user.id, runId);
  }

  @Post('runs/:runId/decision')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Approve (optionally with edits) or reject a planner run',
  })
  decide(
    @CurrentUser() user: AuthUser,
    @Param('runId', new ZodValidationPipe(PlanRunIdSchema)) runId: string,
    @Body(new ZodValidationPipe(PlanDecisionSchema)) body: PlanDecision,
  ) {
    return this.plannerGraphService.decide(user.id, runId, body);
  }

  @Post('runs/:runId/travel')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Step 1: choose how to get there and back, or stop',
  })
  answerTravel(
    @CurrentUser() user: AuthUser,
    @Param('runId', new ZodValidationPipe(PlanRunIdSchema)) runId: string,
    @Body(new ZodValidationPipe(BudgetAnswerSchema)) body: BudgetAnswer,
  ) {
    return this.plannerGraphService.answerTravel(user.id, runId, body);
  }

  @Post('runs/:runId/stay')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Step 2: choose where to stay (or let Voyager choose), or stop',
  })
  answerStay(
    @CurrentUser() user: AuthUser,
    @Param('runId', new ZodValidationPipe(PlanRunIdSchema)) runId: string,
    @Body(new ZodValidationPipe(StayAnswerSchema)) body: StayAnswer,
  ) {
    return this.plannerGraphService.answerStay(user.id, runId, body);
  }

  @Post('runs/:runId/budget')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Switch to a way there that fits, or stop to change details, when the budget cannot cover the trip',
  })
  answerBudget(
    @CurrentUser() user: AuthUser,
    @Param('runId', new ZodValidationPipe(PlanRunIdSchema)) runId: string,
    @Body(new ZodValidationPipe(BudgetAnswerSchema)) body: BudgetAnswer,
  ) {
    return this.plannerGraphService.answerBudget(user.id, runId, body);
  }
}
