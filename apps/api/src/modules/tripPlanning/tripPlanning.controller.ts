import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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
  type BudgetAnswer,
  type PlanDecision,
  type StartPlanRunInput,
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

  @Post('runs')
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

  @Post('runs/:runId/budget')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Plan anyway, or stop to change details, when the budget cannot cover the cheapest stay',
  })
  answerBudget(
    @CurrentUser() user: AuthUser,
    @Param('runId', new ZodValidationPipe(PlanRunIdSchema)) runId: string,
    @Body(new ZodValidationPipe(BudgetAnswerSchema)) body: BudgetAnswer,
  ) {
    return this.plannerGraphService.answerBudget(user.id, runId, body);
  }
}
