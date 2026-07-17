import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from '../../common/database/base.repository';
import { Expense, ExpenseDocument } from '../../models/expense/expense.model';

interface ExpenseCategoryTotal {
  _id: string;
  total: number;
}

@Injectable()
export class ExpenseRepository extends BaseRepository<Expense> {
  constructor(
    @InjectModel('Expense')
    private readonly expenseModel: Model<ExpenseDocument>,
  ) {
    super(expenseModel);
  }

  findAllByTrip(tripId: string) {
    return this.expenseModel
      .find({
        tripId,
        isDeleted: false,
      })
      .sort({
        expenseDate: -1,
      })
      .exec();
  }

  findByIdAndTrip(id: string, tripId: string) {
    return this.expenseModel
      .findOne({
        _id: id,
        tripId,
        isDeleted: false,
      })
      .exec();
  }

  async getTotalSpentByTrip(tripId: string): Promise<number> {
    const result = await this.expenseModel.aggregate<{
      total: number;
    }>([
      {
        $match: {
          tripId: new Types.ObjectId(tripId),
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: '$amount.amount',
          },
        },
      },
    ]);

    return result[0]?.total ?? 0;
  }

  async getCategoryTotalsByTrip(
    tripId: string,
  ): Promise<ExpenseCategoryTotal[]> {
    return this.expenseModel.aggregate<ExpenseCategoryTotal>([
      {
        $match: {
          tripId: new Types.ObjectId(tripId),
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: '$category',
          total: {
            $sum: '$amount.amount',
          },
        },
      },
    ]);
  }
}
