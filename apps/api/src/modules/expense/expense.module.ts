import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExpenseSchema } from '../../models/expense/expense.model';
import { BudgetModule } from '../budget/budget.module';
import { TripModule } from '../trip/trip.module';
import { ExpenseController } from './expense.controller';
import { ExpenseRepository } from './expense.repository';
import { ExpenseService } from './expense.service';

@Module({
  imports: [
    BudgetModule,
    MongooseModule.forFeature([
      {
        name: 'Expense',
        schema: ExpenseSchema,
      },
    ]),

    TripModule,
    BudgetModule,
  ],

  controllers: [ExpenseController],

  providers: [ExpenseService, ExpenseRepository],

  exports: [ExpenseService, ExpenseRepository],
})
export class ExpenseModule {}
