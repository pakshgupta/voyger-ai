import { Body, Controller, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { CompanionService } from './agents/companion/companion.service';
import { AIService } from './ai.service';
import type { ChatDto } from './dto/chat.dto';
import type { CompanionDto } from './dto/companion.dto';
import type { PlannerDto } from './dto/planner.dto';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AIController {
  constructor(
    private readonly aiService: AIService,
    private readonly companionService: CompanionService,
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
  async companion(@CurrentUser() user: AuthUser, @Body() dto: CompanionDto) {
    return this.companionService.chat(user.id, dto);
  }
}
