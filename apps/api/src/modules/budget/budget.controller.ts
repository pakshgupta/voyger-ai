import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { BudgetService } from './budget.service';
import type { CreateBudgetInput } from './schema/create-budget.schema';
import { CreateBudgetSchema } from './schema/create-budget.schema';
import type { UpdateBudgetInput } from './schema/update-budget.schema';
import { UpdateBudgetSchema } from './schema/update-budget.schema';

@ApiTags('Budgets')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('budgets')
export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  @Post()
  @ApiOperation({
    summary: 'Create budget for a trip',
  })
  create(@CurrentUser() user: AuthUser, @Body() body: CreateBudgetInput) {
    const payload = CreateBudgetSchema.parse(body);

    return this.budgetService.create(user.id, payload);
  }

  @Get('trip/:tripId')
  @ApiOperation({
    summary: 'Get budget for a trip',
  })
  findByTrip(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.budgetService.findByTrip(user.id, tripId);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update budget',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateBudgetInput,
  ) {
    const payload = UpdateBudgetSchema.parse(body);

    return this.budgetService.update(user.id, id, payload);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete budget',
  })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.budgetService.delete(user.id, id);
  }
}
