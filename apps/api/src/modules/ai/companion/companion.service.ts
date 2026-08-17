import { Injectable } from '@nestjs/common';
import { CompanionAgent } from '../agents/companion/companion.agent';
import { CompanionDto } from '../dto/companion.dto';

@Injectable()
export class CompanionService {
  constructor(private readonly companionAgent: CompanionAgent) {}

  async chat(userId: string, dto: CompanionDto) {
    return this.companionAgent.execute(userId, dto);
  }
}
