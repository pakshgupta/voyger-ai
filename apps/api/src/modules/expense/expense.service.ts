import { Injectable, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { BudgetStatus } from '../../models/budget/budget.enums';
import { BudgetRepository } from '../budget/budget.repository';
import { TripRepository } from '../trip/trip.repository';
import { ExpenseRepository } from './expense.repository';
import type { CreateExpenseInput } from './schema/create-expense.schema';
import type { UpdateExpenseInput } from './schema/update-expense.schema';

@Injectable()
export class ExpenseService {
  constructor(
    private readonly expenseRepository: ExpenseRepository,
    private readonly tripRepository: TripRepository,
    private readonly budgetRepository: BudgetRepository,
  ) {}

  async create(userId: string, payload: CreateExpenseInput) {
    const trip = await this.tripRepository.findByIdAndOwner(
      payload.tripId,
      userId,
    );

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    const { tripId, budgetId, activityId, travelerId, ...rest } = payload;

    const expense = await this.expenseRepository.create({
      tripId: new Types.ObjectId(tripId),

      budgetId: budgetId
        ? new Types.ObjectId(budgetId)
        : (trip.budgetId ?? null),

      activityId: activityId ? new Types.ObjectId(activityId) : null,

      travelerId: travelerId ? new Types.ObjectId(travelerId) : null,

      ...rest,
    });

    await this.recalculateBudget(tripId);

    return expense;
  }

  async findAll(userId: string, tripId: string) {
    const trip = await this.tripRepository.findByIdAndOwner(tripId, userId);

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    return this.expenseRepository.findAllByTrip(tripId);
  }

  async findById(userId: string, id: string) {
    const expense = await this.expenseRepository.findById(id);

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    const trip = await this.tripRepository.findByIdAndOwner(
      expense.tripId.toString(),
      userId,
    );

    if (!trip) {
      throw new NotFoundException('Expense not found');
    }

    return expense;
  }

  async update(userId: string, id: string, payload: UpdateExpenseInput) {
    const expense = await this.findById(userId, id);

    const { activityId, travelerId, ...rest } = payload;

    const updated = await this.expenseRepository.updateById(id, {
      ...rest,

      ...(activityId !== undefined && {
        activityId: activityId ? new Types.ObjectId(activityId) : null,
      }),

      ...(travelerId !== undefined && {
        travelerId: travelerId ? new Types.ObjectId(travelerId) : null,
      }),
    });

    await this.recalculateBudget(expense.tripId.toString());

    return updated;
  }

  async delete(userId: string, id: string) {
    const expense = await this.findById(userId, id);

    const deleted = await this.expenseRepository.softDeleteById(id);

    await this.recalculateBudget(expense.tripId.toString());

    return deleted;
  }

  private async recalculateBudget(tripId: string) {
    const budget = await this.budgetRepository.findByTripId(tripId);

    if (!budget) {
      return;
    }

    const totalSpent = await this.expenseRepository.getTotalSpentByTrip(tripId);

    const categoryTotals =
      await this.expenseRepository.getCategoryTotalsByTrip(tripId);

    const categoryMap = new Map(
      categoryTotals.map((item) => [item._id, item.total]),
    );

    const categories = budget.categories.map((category) => ({
      category: category.category,

      allocatedAmount: {
        amount: category.allocatedAmount.amount,
        currency: category.allocatedAmount.currency,
      },

      spentAmount: {
        amount: categoryMap.get(category.category) ?? 0,

        currency: category.allocatedAmount.currency,
      },
    }));

    const status =
      totalSpent > budget.totalBudget.amount
        ? BudgetStatus.EXCEEDED
        : BudgetStatus.ACTIVE;

    await this.budgetRepository.updateSpending(
      budget._id.toString(),

      {
        amount: totalSpent,
        currency: budget.totalBudget.currency,
      },

      categories,

      status,
    );
  }
}
