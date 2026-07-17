import { HydratedDocument, InferSchemaType, Schema } from 'mongoose';
import { applyBaseSchema } from '../../common/database';
import { MoneySchema } from '../../common/database/valueObject';
import { BudgetStatus } from './budget.enums';

const BudgetCategorySchema = new Schema(
  {
    category: {
      type: String,
      required: true,
      trim: true,
    },

    allocatedAmount: {
      type: MoneySchema,
      required: true,
    },

    spentAmount: {
      type: MoneySchema,
      required: true,
      default: {
        amount: 0,
        currency: 'USD',
      },
    },
  },
  {
    _id: false,
  },
);

const BudgetSchema = new Schema(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      unique: true,
      index: true,
    },

    totalBudget: {
      type: MoneySchema,
      required: true,
    },

    totalSpent: {
      type: MoneySchema,
      required: true,
      default: {
        amount: 0,
        currency: 'USD',
      },
    },

    categories: {
      type: [BudgetCategorySchema],
      default: [],
    },

    status: {
      type: String,
      enum: Object.values(BudgetStatus),
      default: BudgetStatus.ACTIVE,
      index: true,
    },

    notes: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    collection: 'budgets',
  },
);

applyBaseSchema(BudgetSchema);

BudgetSchema.index({
  tripId: 1,
  status: 1,
});

export type Budget = InferSchemaType<typeof BudgetSchema>;
export type BudgetDocument = HydratedDocument<Budget>;
export { BudgetSchema };
