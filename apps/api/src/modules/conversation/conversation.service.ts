import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { Conversation } from 'src/models/conversation/conversation.model';
import {
  ConversationRole,
  type ConversationMessage,
} from 'src/models/conversation/conversationMessage.model';

export const TITLE_MAX = 60;
export const HISTORY_LIMIT = 10;
/** Per-message cap when replaying history to the model. */
export const HISTORY_CHARS = 2_000;
const LIST_LIMIT = 30;

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export function titleFrom(message: string): string {
  const oneLine = message.trim().replace(/\s+/g, ' ');

  return oneLine.length > TITLE_MAX
    ? `${oneLine.slice(0, TITLE_MAX - 1)}…`
    : oneLine;
}

/**
 * The traveler's saved conversations with the companion. Every method is
 * scoped to the calling user; another user's conversation is "not found".
 */
@Injectable()
export class ConversationService {
  constructor(
    @InjectModel('Conversation')
    private readonly conversationModel: Model<Conversation>,
    @InjectModel('ConversationMessage')
    private readonly messageModel: Model<ConversationMessage>,
  ) {}

  /** Existing conversation (ownership checked) or a new one titled from `firstMessage`. */
  async resolve(
    userId: string,
    options: { conversationId?: string; firstMessage: string; tripId?: string },
  ) {
    if (options.conversationId) {
      return this.findOwned(userId, options.conversationId);
    }

    return this.conversationModel.create({
      userId: new Types.ObjectId(userId),
      title: titleFrom(options.firstMessage),
      tripId: options.tripId ? new Types.ObjectId(options.tripId) : null,
    });
  }

  /** The latest turns, oldest first, trimmed for replay to the model. */
  async recentTurns(
    userId: string,
    conversationId: string,
    limit = HISTORY_LIMIT,
  ): Promise<ChatTurn[]> {
    const latest = await this.messageModel
      .find({
        conversationId: new Types.ObjectId(conversationId),
        userId: new Types.ObjectId(userId),
        isDeleted: false,
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('role content')
      .lean<Pick<ConversationMessage, 'role' | 'content'>[]>();

    return latest.reverse().map((m) => ({
      role: m.role,
      content: m.content.slice(0, HISTORY_CHARS),
    }));
  }

  /** Saves a finished exchange (the user's message and the reply). */
  async appendExchange(
    userId: string,
    conversationId: string,
    userMessage: string,
    reply: string,
  ) {
    const owner = new Types.ObjectId(userId);
    const conversation = new Types.ObjectId(conversationId);
    const now = Date.now();

    const [, assistant] = await this.messageModel.insertMany([
      {
        conversationId: conversation,
        userId: owner,
        role: ConversationRole.USER,
        content: userMessage,
        createdAt: new Date(now),
      },
      {
        conversationId: conversation,
        userId: owner,
        role: ConversationRole.ASSISTANT,
        content: reply,
        // A millisecond later so ordering is stable.
        createdAt: new Date(now + 1),
      },
    ]);

    await this.conversationModel.updateOne(
      { _id: conversation, userId: owner },
      { $inc: { messageCount: 2 }, $set: { lastMessageAt: new Date(now + 1) } },
    );

    return assistant;
  }

  list(userId: string) {
    return this.conversationModel
      .find({ userId: new Types.ObjectId(userId), isDeleted: false })
      .sort({ lastMessageAt: -1 })
      .limit(LIST_LIMIT)
      .select('title tripId messageCount lastMessageAt createdAt')
      .lean();
  }

  async getWithMessages(userId: string, id: string) {
    const conversation = await this.findOwned(userId, id);

    const messages = await this.messageModel
      .find({
        conversationId: conversation._id,
        userId: new Types.ObjectId(userId),
        isDeleted: false,
      })
      .sort({ createdAt: 1 })
      .select('role content createdAt')
      .lean();

    return {
      conversation: {
        _id: conversation._id,
        title: conversation.title,
        tripId: conversation.tripId,
        lastMessageAt: conversation.lastMessageAt,
      },
      messages,
    };
  }

  /** Removes the conversation and its messages (the traveler's data to erase). */
  async remove(userId: string, id: string) {
    const conversation = await this.findOwned(userId, id);

    await this.messageModel.deleteMany({
      conversationId: conversation._id,
      userId: new Types.ObjectId(userId),
    });
    await this.conversationModel.updateOne(
      { _id: conversation._id },
      { $set: { isDeleted: true, deletedAt: new Date() } },
    );

    return { deleted: true };
  }

  async findOwned(userId: string, id: string) {
    const conversation = Types.ObjectId.isValid(id)
      ? await this.conversationModel.findOne({
          _id: id,
          userId: new Types.ObjectId(userId),
          isDeleted: false,
        })
      : null;

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }
}
