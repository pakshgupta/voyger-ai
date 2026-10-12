import { Body, Controller, Post, UseGuards } from '@nestjs/common';

import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import {
  RecommendationRequestSchema,
  type RecommendationRequest,
} from './agents/recommendation/recommendation.schema';
import { RecommendationAgent } from './agents/recommendation/recommendation.agent';
import { ReflectionAgent } from './agents/reflection/reflection.agent';
import {
  ReflectionRequestSchema,
  type ReflectionRequest,
} from './agents/reflection/reflection.schema';
import { TravelDNAAgent } from './agents/travelDna/travelDna.agent';
import { CompanionService } from './agents/companion/companion.service';
import { AIService } from './ai.service';
import type { ChatDto } from './dto/chat.dto';
import { CompanionSchema, type CompanionDto } from './dto/companion.dto';
import type { PlannerDto } from './dto/planner.dto';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AIController {
  constructor(
    private readonly aiService: AIService,
    private readonly companionService: CompanionService,
    private readonly reflectionAgent: ReflectionAgent,
    private readonly travelDNAAgent: TravelDNAAgent,
    private readonly recommendationAgent: RecommendationAgent,
  ) {}

  @Post('chat')
  async chat(@Body() dto: ChatDto) {
    return this.aiService.chat(dto);
  }

  @Post('planner')
  async planner(@CurrentUser() user: AuthUser, @Body() dto: PlannerDto) {
    return this.aiService.plan(user.id, dto);
  }

  @Post('companion')
  async companion(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CompanionSchema)) dto: CompanionDto,
  ) {
    return this.companionService.chat(user.id, dto);
  }

  /** Drafts a reflection for the traveler to review; does not save it. */
  @Post('reflection')
  async reflection(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(ReflectionRequestSchema))
    dto: ReflectionRequest,
  ) {
    return this.reflectionAgent.execute(user.id, dto);
  }

  /** Proposes Travel DNA traits from the traveler's history; does not save. */
  @Post('travel-dna')
  async travelDNA(@CurrentUser() user: AuthUser) {
    return this.travelDNAAgent.execute(user.id);
  }

  @Post('recommendation')
  async recommendation(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(RecommendationRequestSchema))
    dto: RecommendationRequest,
  ) {
    return this.recommendationAgent.execute(user.id, dto);
  }
}
