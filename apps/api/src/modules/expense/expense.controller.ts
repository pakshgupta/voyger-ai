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
import { ExpenseService } from './expense.service';
import type { CreateExpenseInput } from './schema/create-expense.schema';
import { CreateExpenseSchema } from './schema/create-expense.schema';
import type { UpdateExpenseInput } from './schema/update-expense.schema';
import { UpdateExpenseSchema } from './schema/update-expense.schema';

@ApiTags('Expenses')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('expenses')
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  @Post()
  @ApiOperation({
    summary: 'Create expense',
  })
  create(@CurrentUser() user: AuthUser, @Body() body: CreateExpenseInput) {
    const payload = CreateExpenseSchema.parse(body);

    return this.expenseService.create(user.id, payload);
  }

  @Get('trip/:tripId')
  @ApiOperation({
    summary: 'Get trip expenses',
  })
  findAll(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.expenseService.findAll(user.id, tripId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get expense',
  })
  findById(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.expenseService.findById(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update expense',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateExpenseInput,
  ) {
    const payload = UpdateExpenseSchema.parse(body);

    return this.expenseService.update(user.id, id, payload);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete expense',
  })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.expenseService.delete(user.id, id);
  }
}
