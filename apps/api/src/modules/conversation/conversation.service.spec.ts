import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  ConversationService,
  HISTORY_CHARS,
  TITLE_MAX,
  titleFrom,
} from './conversation.service';

/** Chainable stand-in for a Mongoose query resolving to `result`. */
function query(result: unknown) {
  return {
    sort: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(result),
  };
}

const oid = () => new Types.ObjectId();

function setup() {
  const conversations = {
    create: jest.fn((doc: Record<string, unknown>) =>
      Promise.resolve({ _id: oid(), ...doc }),
    ),
    findOne: jest.fn(),
    find: jest.fn(),
    updateOne: jest.fn().mockResolvedValue({}),
  };
  const messages = {
    find: jest.fn(),
    insertMany: jest.fn(),
    deleteMany: jest.fn().mockResolvedValue({}),
  };
  const service = new ConversationService(
    conversations as never,
    messages as never,
  );

  return { service, conversations, messages };
}

describe('titleFrom', () => {
  it('collapses whitespace and truncates with an ellipsis', () => {
    expect(titleFrom('  Where   should\nI eat? ')).toBe('Where should I eat?');
    const long = titleFrom('x'.repeat(200));
    expect(long).toHaveLength(TITLE_MAX);
    expect(long.endsWith('…')).toBe(true);
  });
});

describe('ConversationService', () => {
  const me = oid().toString();

  describe('resolve', () => {
    it('starts a conversation titled from the first message', async () => {
      const { service, conversations } = setup();
      const tripId = oid().toString();

      await service.resolve(me, { firstMessage: 'Plan Kyoto', tripId });

      expect(conversations.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: new Types.ObjectId(me),
          title: 'Plan Kyoto',
          tripId: new Types.ObjectId(tripId),
        }),
      );
    });

    it('continues only a conversation the caller owns', async () => {
      const { service, conversations } = setup();
      const id = oid().toString();
      conversations.findOne.mockResolvedValue({ _id: id });

      await service.resolve(me, { conversationId: id, firstMessage: 'hi' });

      expect(conversations.findOne).toHaveBeenCalledWith({
        _id: id,
        userId: new Types.ObjectId(me),
        isDeleted: false,
      });
      expect(conversations.create).not.toHaveBeenCalled();
    });

    it("reports someone else's or a malformed id as not found", async () => {
      const { service, conversations } = setup();
      conversations.findOne.mockResolvedValue(null);

      await expect(
        service.resolve(me, {
          conversationId: oid().toString(),
          firstMessage: 'hi',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      await expect(
        service.resolve(me, { conversationId: 'nope', firstMessage: 'hi' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('recentTurns', () => {
    it('returns the latest turns oldest-first, trimmed, scoped to the user', async () => {
      const { service, messages } = setup();
      const conversationId = oid().toString();
      // Query returns newest first.
      const q = query([
        { role: 'assistant', content: 'b'.repeat(HISTORY_CHARS + 500) },
        { role: 'user', content: 'a' },
      ]);
      messages.find.mockReturnValue(q);

      const turns = await service.recentTurns(me, conversationId, 2);

      expect(turns.map((t) => t.role)).toEqual(['user', 'assistant']);
      expect(turns[1].content).toHaveLength(HISTORY_CHARS);
      expect(messages.find).toHaveBeenCalledWith(
        expect.objectContaining({ userId: new Types.ObjectId(me) }),
      );
      expect(q.limit).toHaveBeenCalledWith(2);
    });
  });

  describe('appendExchange', () => {
    it('stores both messages in order and bumps the count', async () => {
      const { service, conversations, messages } = setup();
      const conversationId = oid().toString();
      messages.insertMany.mockResolvedValue([{}, { _id: oid() }]);

      await service.appendExchange(me, conversationId, 'question', 'answer');

      const docs = (messages.insertMany.mock.calls[0] as unknown[])[0] as {
        role: string;
        content: string;
        createdAt: Date;
      }[];
      expect(docs.map((d) => [d.role, d.content])).toEqual([
        ['user', 'question'],
        ['assistant', 'answer'],
      ]);
      expect(+docs[1].createdAt).toBeGreaterThan(+docs[0].createdAt);
      expect(conversations.updateOne).toHaveBeenCalledWith(
        expect.objectContaining({ userId: new Types.ObjectId(me) }),
        expect.objectContaining({ $inc: { messageCount: 2 } }),
      );
    });
  });

  describe('remove', () => {
    it('erases the messages and soft-deletes an owned conversation', async () => {
      const { service, conversations, messages } = setup();
      const _id = oid();
      conversations.findOne.mockResolvedValue({ _id });

      await service.remove(me, _id.toString());

      expect(messages.deleteMany).toHaveBeenCalledWith({
        conversationId: _id,
        userId: new Types.ObjectId(me),
      });
      expect(conversations.updateOne).toHaveBeenCalledWith(
        { _id },
        {
          $set: expect.objectContaining({ isDeleted: true }) as unknown,
        },
      );
    });

    it("never touches another user's conversation", async () => {
      const { service, conversations, messages } = setup();
      conversations.findOne.mockResolvedValue(null);

      await expect(service.remove(me, oid().toString())).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(messages.deleteMany).not.toHaveBeenCalled();
      expect(conversations.updateOne).not.toHaveBeenCalled();
    });
  });
});
