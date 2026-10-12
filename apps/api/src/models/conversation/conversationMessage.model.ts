import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';

export enum ConversationRole {
  USER = 'user',
  ASSISTANT = 'assistant',
}

const ConversationMessageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },

    /** Denormalised so a message can never be read without an owner check. */
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    role: {
      type: String,
      enum: Object.values(ConversationRole),
      required: true,
    },

    content: {
      type: String,
      required: true,
      maxlength: 12_000,
    },
  },
  {
    collection: 'conversation_messages',
  },
);

applyBaseSchema(ConversationMessageSchema);

ConversationMessageSchema.index({ conversationId: 1, createdAt: 1 });

export type ConversationMessage = InferSchemaType<
  typeof ConversationMessageSchema
>;
export type ConversationMessageDocument = HydratedDocument<ConversationMessage>;
export { ConversationMessageSchema };
