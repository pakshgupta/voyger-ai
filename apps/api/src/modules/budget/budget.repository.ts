import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from '../../common/database/base.repository';
import { Budget, BudgetDocument } from '../../models/budget/budget.model';

@Injectable()
export class BudgetRepository extends BaseRepository<Budget> {
  constructor(
    @InjectModel('Budget')
    private readonly budgetModel: Model<BudgetDocument>,
  ) {
    super(budgetModel);
  }

  create(data) {
    return this.budgetModel.create(data);
  }

  findByTripId(tripId: string) {
    return this.budgetModel
      .findOne({
        tripId,
        isDeleted: false,
      })
      .exec();
  }
}
