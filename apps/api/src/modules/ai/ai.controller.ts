import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';

import { AiQuotaService, UsesAi } from 'src/common/ai-quota';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { ReflectionAgent } from './agents/reflection/reflection.agent';
import {
  ReflectionRequestSchema,
  type ReflectionRequest,
} from './agents/reflection/reflection.schema';
import { TravelDNAAgent } from './agents/travelDna/travelDna.agent';
import { CompanionService } from './agents/companion/companion.service';
import { CompanionSchema, type CompanionDto } from './dto/companion.dto';

/**
 * The AI features people use directly. Each POST takes one of the account's
 * free AI uses (@UsesAi). There is deliberately no free-form "chat" route:
 * every prompt goes through an agent with its own scope and limits.
 */
@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AIController {
  constructor(
    private readonly companionService: CompanionService,
    private readonly reflectionAgent: ReflectionAgent,
    private readonly travelDNAAgent: TravelDNAAgent,
    private readonly quota: AiQuotaService,
  ) {}

  /** How many free AI uses the account has left. */
  @Get('usage')
  usage(@CurrentUser() user: AuthUser) {
    return this.quota.usage(user.id);
  }

  @Post('companion')
  @UsesAi()
  async companion(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CompanionSchema)) dto: CompanionDto,
  ) {
    return this.companionService.chat(user.id, dto);
  }

  /** Drafts a reflection for the traveler to review; does not save it. */
  @Post('reflection')
  @UsesAi()
  async reflection(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(ReflectionRequestSchema))
    dto: ReflectionRequest,
  ) {
    return this.reflectionAgent.execute(user.id, dto);
  }

  /** Proposes Travel DNA traits from the traveler's history; does not save. */
  @Post('travel-dna')
  @UsesAi()
  async travelDNA(@CurrentUser() user: AuthUser) {
    return this.travelDNAAgent.execute(user.id);
  }
}
