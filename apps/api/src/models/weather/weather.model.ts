import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { WeatherCondition, WeatherProvider } from './weather.enums';

const WeatherSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },

    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      default: null,
      index: true,
    },

    tripDayId: {
      type: Schema.Types.ObjectId,
      ref: 'TripDay',
      default: null,
      index: true,
    },

    placeId: {
      type: Schema.Types.ObjectId,
      ref: 'Place',
      default: null,
      index: true,
    },

    location: {
      placeName: {
        type: String,
        required: true,
        trim: true,
      },
      formattedAddress: {
        type: String,
        default: null,
      },
      latitude: {
        type: Number,
        required: true,
      },

      longitude: {
        type: Number,
        required: true,
      },
      country: {
        type: String,
        default: null,
      },
      state: {
        type: String,
        default: null,
      },
      city: {
        type: String,
        default: null,
      },
      timezone: {
        type: String,
        default: null,
      },
    },

    snapshotAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },

    forecastFor: {
      type: Date,
      required: true,
      index: true,
    },

    temperature: {
      type: Number,
      required: true,
    },

    feelsLike: {
      type: Number,
      required: true,
    },

    minTemperature: {
      type: Number,
      default: null,
    },

    maxTemperature: {
      type: Number,
      default: null,
    },

    condition: {
      type: String,
      enum: Object.values(WeatherCondition),
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    icon: {
      type: String,
      default: null,
    },

    humidity: {
      type: Number,
      required: true,
    },

    windSpeed: {
      type: Number,
      required: true,
    },

    windDirection: {
      type: Number,
      default: null,
    },

    visibility: {
      type: Number,
      default: null,
    },

    pressure: {
      type: Number,
      default: null,
    },

    uvIndex: {
      type: Number,
      default: null,
    },

    precipitationProbability: {
      type: Number,
      default: null,
    },

    sunrise: {
      type: Date,
      default: null,
    },

    sunset: {
      type: Date,
      default: null,
    },

    provider: {
      type: String,
      enum: Object.values(WeatherProvider),
      required: true,
      index: true,
    },

    rawResponse: {
      type: Schema.Types.Mixed,
      default: null,
    },
  },
  {
    collection: 'weather_snapshots',
  },
);

applyBaseSchema(WeatherSchema);

WeatherSchema.index({
  tripId: 1,
  forecastFor: 1,
});

WeatherSchema.index({
  tripDayId: 1,
});

WeatherSchema.index({
  placeId: 1,
  forecastFor: 1,
});

export type Weather = InferSchemaType<typeof WeatherSchema>;
export type WeatherSnapshotDocument = HydratedDocument<Weather>;
export { WeatherSchema };
