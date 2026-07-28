import { HydratedDocument, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { TravelDNACategory } from './travelDNA.enums';
import { TravelDNA } from './travelDNA.types';

const TravelDNASchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      required: true,
    },

    traits: {
      type: [
        {
          category: {
            type: String,
            enum: Object.values(TravelDNACategory),
            required: true,
          },
          score: {
            type: Number,
            min: 0,
            max: 100,
            required: true,
          },
        },
      ],
      default: [],
    },

    version: {
      type: Number,
      default: 1,
    },

    lastCalculatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'travel_dna',
  },
);

applyBaseSchema(TravelDNASchema);

export type TravelDNADocument = HydratedDocument<TravelDNA>;
export { TravelDNASchema };
