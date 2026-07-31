import { Body, Controller, Post } from '@nestjs/common';
import { AIService } from './ai.service';
import type { ChatDto } from './dto/chat.dto';
import type { PlannerDto } from './dto/planner.dto';

@Controller('ai')
export class AIController {
  constructor(private readonly aiService: AIService) {}

  @Post('chat')
  async chat(@Body() dto: ChatDto) {
    return this.aiService.chat(dto);
  }

  @Post('planner')
  async planner(@Body() dto: PlannerDto) {
    return this.aiService.plan(dto);
  }
}
