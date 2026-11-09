import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';

import { applyBaseSchema } from '../../common/database';

/**
 * A question for the group ("Which stay?", "Day trip to Dhanaulti or
 * Kempty?"). One vote per member, which they can change until it closes.
 */
const TripPollSchema = new Schema(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },

    createdByTravelerId: {
      type: Schema.Types.ObjectId,
      ref: 'Traveler',
      required: true,
    },

    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    options: {
      type: [
        {
          _id: false,
          id: { type: String, required: true },
          label: { type: String, required: true, trim: true, maxlength: 120 },
        },
      ],
      default: [],
    },

    votes: {
      type: [
        {
          _id: false,
          travelerId: {
            type: Schema.Types.ObjectId,
            ref: 'Traveler',
            required: true,
          },
          optionId: { type: String, required: true },
        },
      ],
      default: [],
    },

    closedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'trip_polls',
  },
);

applyBaseSchema(TripPollSchema);

export type TripPoll = InferSchemaType<typeof TripPollSchema>;
export type TripPollDocument = HydratedDocument<TripPoll>;
export { TripPollSchema };
