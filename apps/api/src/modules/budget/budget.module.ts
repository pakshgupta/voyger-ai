import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { BudgetSchema } from '../../models/budget/budget.model';

import { TripModule } from '../trip/trip.module';

import { BudgetController } from './budget.controller';
import { BudgetRepository } from './budget.repository';
import { BudgetService } from './budget.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: 'Budget',
        schema: BudgetSchema,
      },
    ]),
    TripModule,
  ],
  controllers: [BudgetController],
  providers: [BudgetService, BudgetRepository],
  exports: [BudgetService, BudgetRepository],
})
export class BudgetModule {}
