import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { MoneySchema } from '../../common/database/valueObject';
import { ExpenseCategory, ExpenseSource } from './expense.enums';

const ExpenseSchema = new Schema(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },

    budgetId: {
      type: Schema.Types.ObjectId,
      ref: 'Budget',
      default: null,
      index: true,
    },

    activityId: {
      type: Schema.Types.ObjectId,
      ref: 'Activity',
      default: null,
      index: true,
    },

    travelerId: {
      type: Schema.Types.ObjectId,
      ref: 'Traveler',
      default: null,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },

    category: {
      type: String,
      enum: Object.values(ExpenseCategory),
      required: true,
      index: true,
    },

    amount: {
      type: MoneySchema,
      required: true,
    },

    source: {
      type: String,
      enum: Object.values(ExpenseSource),
      default: ExpenseSource.USER,
      required: true,
    },

    expenseDate: {
      type: Date,
      required: true,
      index: true,
    },

    /** Group expenses: who shares it (Traveler ids). Empty = just the payer. */
    splitTravelerIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Traveler' }],
      default: [],
    },
    /**
     * A settlement: `travelerId` paid `settledToTravelerId` back. Not spending,
     * so it's left out of totals and only moves balances.
     */
    settledToTravelerId: {
      type: Schema.Types.ObjectId,
      ref: 'Traveler',
      default: null,
    },
    /** Who wrote it down (may differ from who paid). */
    createdByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    collection: 'expenses',
  },
);

applyBaseSchema(ExpenseSchema);

ExpenseSchema.index({
  tripId: 1,
  expenseDate: -1,
});

ExpenseSchema.index({
  tripId: 1,
  category: 1,
});

ExpenseSchema.index({
  budgetId: 1,
  category: 1,
});

export type Expense = InferSchemaType<typeof ExpenseSchema>;
export type ExpenseDocument = HydratedDocument<Expense>;

export { ExpenseSchema };
