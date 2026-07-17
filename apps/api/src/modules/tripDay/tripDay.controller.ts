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

import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import type { CreateTripDayInput } from './schema/create-trip-day.schema';
import { CreateTripDaySchema } from './schema/create-trip-day.schema';
import type { UpdateTripDayInput } from './schema/update-trip-day.schema';
import { UpdateTripDaySchema } from './schema/update-trip-day.schema';
import { TripDayService } from './tripDay.service';

@ApiTags('Trip Days')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('trip-days')
export class TripDayController {
  constructor(private readonly tripDayService: TripDayService) {}

  @Post()
  @ApiOperation({
    summary: 'Create Trip Day',
  })
  @ApiBody({
    schema: {
      example: {
        stayId: '6a5737e564709e190afc30ed',
        date: '2027-03-012',
        dayNumber: 1,
        title: 'Arrival',
        summary: 'Reach hotel and explore nearby',
        sortOrder: 1,
      },
    },
  })
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateTripDayInput,
  ) {
    const payload = CreateTripDaySchema.parse(body);

    return this.tripDayService.create(user.id, payload);
  }

  @Get(':stayId')
  @ApiOperation({
    summary: 'Get Stay Days',
  })
  findAll(@CurrentUser() user: AuthUser, @Param('stayId') stayId: string) {
    return this.tripDayService.findAll(user.id, stayId);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateTripDayInput,
  ) {
    const payload = UpdateTripDaySchema.parse(body);

    return this.tripDayService.update(user.id, id, payload);
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.tripDayService.delete(user.id, id);
  }
}
