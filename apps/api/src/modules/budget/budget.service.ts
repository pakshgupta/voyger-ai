import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { BudgetStatus } from '../../models/budget/budget.enums';
import { TripRepository } from '../trip/trip.repository';
import { BudgetRepository } from './budget.repository';
import type { CreateBudgetInput } from './schema/create-budget.schema';
import type { UpdateBudgetInput } from './schema/update-budget.schema';

@Injectable()
export class BudgetService {
  constructor(
    private readonly budgetRepository: BudgetRepository,
    private readonly tripRepository: TripRepository,
  ) {}

  async create(userId: string, payload: CreateBudgetInput) {
    const trip = await this.tripRepository.findByIdAndOwner(
      payload.tripId,
      userId,
    );

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    const existingBudget = await this.budgetRepository.findByTripId(
      payload.tripId,
    );

    if (existingBudget) {
      throw new BadRequestException('Budget already exists for this trip');
    }

    const { tripId, categories, ...rest } = payload;

    const budget = await this.budgetRepository.create({
      tripId: new Types.ObjectId(tripId),
      ...rest,
      totalSpent: {
        amount: 0,
        currency: payload.totalBudget.currency,
      },
      categories: categories.map((category) => ({
        ...category,
        spentAmount: {
          amount: 0,
          currency: category.allocatedAmount.currency,
        },
      })),

      status: BudgetStatus.ACTIVE,
    });

    await this.tripRepository.updateById(tripId, {
      budgetId: budget._id,
    });

    return budget;
  }

  async findByTrip(userId: string, tripId: string) {
    const trip = await this.tripRepository.findByIdAndOwner(tripId, userId);

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    const budget = await this.budgetRepository.findByTripId(tripId);

    if (!budget) {
      throw new NotFoundException('Budget not found');
    }

    return budget;
  }

  async update(userId: string, id: string, payload: UpdateBudgetInput) {
    const budget = await this.budgetRepository.findById(id);

    if (!budget) {
      throw new NotFoundException('Budget not found');
    }

    const trip = await this.tripRepository.findByIdAndOwner(
      budget.tripId.toString(),
      userId,
    );

    if (!trip) {
      throw new NotFoundException('Budget not found');
    }

    const updateData = {
      ...payload,

      ...(payload.categories && {
        categories: payload.categories.map((category) => ({
          ...category,

          spentAmount: {
            amount: 0,
            currency: category.allocatedAmount.currency,
          },
        })),
      }),
    };

    return this.budgetRepository.updateById(id, updateData);
  }

  async delete(userId: string, id: string) {
    const budget = await this.budgetRepository.findById(id);

    if (!budget) {
      throw new NotFoundException('Budget not found');
    }

    const tripId = budget.tripId.toString();

    const trip = await this.tripRepository.findByIdAndOwner(tripId, userId);

    if (!trip) {
      throw new NotFoundException('Budget not found');
    }

    const deletedBudget = await this.budgetRepository.softDeleteById(id);

    await this.tripRepository.updateById(tripId, {
      budgetId: null,
    });

    return deletedBudget;
  }
}
