import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';

const ConversationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    /** Trip the conversation is about, if the traveler started it from one. */
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      default: null,
    },

    messageCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'conversations',
  },
);

applyBaseSchema(ConversationSchema);

ConversationSchema.index({ userId: 1, isDeleted: 1, lastMessageAt: -1 });

export type Conversation = InferSchemaType<typeof ConversationSchema>;
export type ConversationDocument = HydratedDocument<Conversation>;
export { ConversationSchema };
