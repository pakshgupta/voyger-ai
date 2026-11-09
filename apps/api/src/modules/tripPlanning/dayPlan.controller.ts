import { Body, Controller, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { UsesAi } from 'src/common/ai-quota';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { DayPlanService } from './dayPlan.service';
import {
  AddActivitySchema,
  DayLayoutSchema,
  RethinkDaySchema,
  ShiftDaySchema,
  type AddActivityInput,
  type DayLayoutInput,
  type RethinkDayInput,
  type ShiftDayInput,
} from './schema/day-plan.schema';

@ApiTags('Trips')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('trips/:tripId/days/:dayId')
export class DayPlanController {
  constructor(private readonly dayPlanService: DayPlanService) {}

  @Put('layout')
  @ApiOperation({
    summary:
      "Save a day's plans in order: part of the day, pinned time and duration (loose times are worked out)",
  })
  layout(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Param('dayId') dayId: string,
    @Body() body: DayLayoutInput,
  ) {
    return this.dayPlanService.layout(
      user.id,
      tripId,
      dayId,
      DayLayoutSchema.parse(body),
    );
  }

  @Post('activities')
  @ApiOperation({ summary: 'Add your own plan to a day' })
  add(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Param('dayId') dayId: string,
    @Body() body: AddActivityInput,
  ) {
    return this.dayPlanService.add(
      user.id,
      tripId,
      dayId,
      AddActivitySchema.parse(body),
    );
  }

  @Post('shift')
  @ApiOperation({
    summary: "Running late: move the day's unstarted loose plans later",
  })
  shift(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Param('dayId') dayId: string,
    @Body() body: ShiftDayInput,
  ) {
    return this.dayPlanService.shift(
      user.id,
      tripId,
      dayId,
      ShiftDaySchema.parse(body),
    );
  }

  /** An AI call: a few per minute is plenty. */
  @Post('rethink')
  @UsesAi()
  @Throttle({ default: { limit: 4, ttl: 60_000 } })
  @ApiOperation({
    summary:
      'Ask Voyager to propose a reshaped rest of the day (nothing changes)',
  })
  rethink(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Param('dayId') dayId: string,
    @Body() body: RethinkDayInput,
  ) {
    return this.dayPlanService.rethink(
      user.id,
      tripId,
      dayId,
      RethinkDaySchema.parse(body),
    );
  }

  @Post('rethink/:proposalId/accept')
  @ApiOperation({ summary: "Apply a proposal from Voyager you've accepted" })
  accept(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Param('dayId') dayId: string,
    @Param('proposalId') proposalId: string,
  ) {
    return this.dayPlanService.acceptRethink(
      user.id,
      tripId,
      dayId,
      proposalId,
    );
  }
}
