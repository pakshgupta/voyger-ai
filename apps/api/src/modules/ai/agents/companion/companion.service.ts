import { Injectable } from '@nestjs/common';
import { ConversationService } from '../../../conversation/conversation.service';
import { TripService } from '../../../trip/trip.service';
import { CompanionDto } from '../../dto/companion.dto';
import { CompanionAgent } from './companion.agent';

@Injectable()
export class CompanionService {
  constructor(
    private readonly companionAgent: CompanionAgent,
    private readonly conversationService: ConversationService,
    private readonly tripService: TripService,
  ) {}

  /**
   * One turn of a saved conversation. The exchange is stored only after the
   * model answers, so a failed attempt leaves nothing behind and a retry
   * cannot duplicate the traveler's message.
   */
  async chat(userId: string, dto: CompanionDto) {
    // Ids from the client are checked here, never trusted.
    if (dto.tripId) {
      await this.tripService.ensureTripOwner(dto.tripId, userId);
    }

    const conversation = await this.conversationService.resolve(userId, {
      conversationId: dto.conversationId,
      firstMessage: dto.message,
      tripId: dto.tripId,
    });
    const conversationId = conversation._id.toString();

    const history = dto.conversationId
      ? await this.conversationService.recentTurns(userId, conversationId)
      : [];

    const answer = await this.companionAgent.execute(
      userId,
      // A continuing conversation keeps the trip it started with.
      {
        ...dto,
        conversationId,
        tripId: dto.tripId ?? conversation.tripId?.toString(),
      },
      history,
    );

    const saved = await this.conversationService.appendExchange(
      userId,
      conversationId,
      dto.message,
      answer.message,
    );

    return {
      ...answer,
      conversationId,
      messageId: saved._id.toString(),
      createdAt: saved.createdAt,
    };
  }
}
