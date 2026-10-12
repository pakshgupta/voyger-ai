import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CompanionService } from './companion.service';

const oid = () => new Types.ObjectId();

function setup() {
  const conversationId = oid();
  const agent = {
    execute: jest.fn().mockResolvedValue({ message: 'Here you go' }),
  };
  const conversations = {
    resolve: jest.fn().mockResolvedValue({ _id: conversationId, tripId: null }),
    recentTurns: jest.fn().mockResolvedValue([]),
    appendExchange: jest
      .fn()
      .mockResolvedValue({ _id: oid(), createdAt: new Date() }),
  };
  const trips = { ensureTripOwner: jest.fn().mockResolvedValue({}) };
  const service = new CompanionService(
    agent as never,
    conversations as never,
    trips as never,
  );

  return { service, agent, conversations, trips, conversationId };
}

describe('CompanionService', () => {
  const userId = oid().toString();

  it('starts a conversation, answers, then saves the exchange', async () => {
    const { service, agent, conversations, conversationId } = setup();

    const result = await service.chat(userId, { message: 'Plan my day' });

    expect(conversations.recentTurns).not.toHaveBeenCalled();
    expect(agent.execute).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({ conversationId: conversationId.toString() }),
      [],
    );
    expect(conversations.appendExchange).toHaveBeenCalledWith(
      userId,
      conversationId.toString(),
      'Plan my day',
      'Here you go',
    );
    expect(result).toMatchObject({
      message: 'Here you go',
      conversationId: conversationId.toString(),
    });
  });

  it('replays saved history when continuing a conversation', async () => {
    const { service, agent, conversations, conversationId } = setup();
    const history = [
      { role: 'user', content: 'Where is good for ramen?' },
      { role: 'assistant', content: 'Try Ichiran.' },
    ];
    conversations.recentTurns.mockResolvedValue(history);

    await service.chat(userId, {
      message: 'and sushi?',
      conversationId: conversationId.toString(),
    });

    expect(conversations.recentTurns).toHaveBeenCalledWith(
      userId,
      conversationId.toString(),
    );
    expect(agent.execute).toHaveBeenCalledWith(
      userId,
      expect.anything(),
      history,
    );
  });

  it('keeps the trip a conversation started with', async () => {
    const { service, agent, conversations, conversationId } = setup();
    const tripId = oid();
    conversations.resolve.mockResolvedValue({ _id: conversationId, tripId });

    await service.chat(userId, {
      message: 'hi',
      conversationId: conversationId.toString(),
    });

    expect(agent.execute).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({ tripId: tripId.toString() }),
      [],
    );
  });

  it('saves nothing when the model fails, so a retry cannot duplicate', async () => {
    const { service, agent, conversations } = setup();
    agent.execute.mockRejectedValue(new Error('provider down'));

    await expect(service.chat(userId, { message: 'hello' })).rejects.toThrow(
      'provider down',
    );
    expect(conversations.appendExchange).not.toHaveBeenCalled();
  });

  it("rejects a trip the caller doesn't own before doing anything else", async () => {
    const { service, agent, conversations, trips } = setup();
    trips.ensureTripOwner.mockRejectedValue(new NotFoundException());

    await expect(
      service.chat(userId, { message: 'hi', tripId: oid().toString() }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(conversations.resolve).not.toHaveBeenCalled();
    expect(agent.execute).not.toHaveBeenCalled();
  });
});
