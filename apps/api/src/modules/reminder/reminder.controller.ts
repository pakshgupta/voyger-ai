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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { ReminderService } from './reminder.service';

import {
  type CreateReminderInput,
  CreateReminderSchema,
} from './schema/create-reminder.schema';

import {
  type UpdateReminderInput,
  UpdateReminderSchema,
} from './schema/update-reminder.schema';

@ApiTags('Reminders')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('reminders')
export class ReminderController {
  constructor(private readonly reminderService: ReminderService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateReminderInput) {
    return this.reminderService.create(
      user.id,
      CreateReminderSchema.parse(body),
    );
  }

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.reminderService.findAll(user.id);
  }

  @Get('upcoming')
  findUpcoming(@CurrentUser() user: AuthUser) {
    return this.reminderService.findUpcoming(user.id);
  }

  @Get('trip/:tripId')
  findForTrip(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.reminderService.findForTrip(user.id, tripId);
  }

  @Get(':id')
  findById(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.reminderService.findById(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateReminderInput,
  ) {
    return this.reminderService.update(
      user.id,
      id,
      UpdateReminderSchema.parse(body),
    );
  }

  @Patch(':id/complete')
  complete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.reminderService.complete(user.id, id);
  }

  @Patch(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.reminderService.cancel(user.id, id);
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.reminderService.delete(user.id, id);
  }
}
