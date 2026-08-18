import { Injectable } from '@nestjs/common';
import { CompanionDto } from '../../dto/companion.dto';
import { CompanionAgent } from './companion.agent';

@Injectable()
export class CompanionService {
  constructor(private readonly companionAgent: CompanionAgent) {}

  async chat(userId: string, dto: CompanionDto) {
    return this.companionAgent.execute(userId, dto);
  }
}
