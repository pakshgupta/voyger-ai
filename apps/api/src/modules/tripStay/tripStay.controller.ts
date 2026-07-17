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
import type { CreateTripStayInput } from './schema/create-trip-stay.schema';
import { CreateTripStaySchema } from './schema/create-trip-stay.schema';
import type { UpdateTripStayInput } from './schema/update-trip-stay.schema';
import { UpdateTripStaySchema } from './schema/update-trip-stay.schema';
import { TripStayService } from './tripStay.service';

@ApiTags('Trip Stay')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('trip-stays')
export class TripStayController {
  constructor(private readonly tripStayService: TripStayService) {}

  @Post()
  @ApiOperation({
    summary: 'Create trip stay',
  })
  @ApiBody({
    schema: {
      example: {
        tripId: '6a572f0392e95ca59898ad54',
        googlePlaceId: '687123456789abcdef123457',
        title: 'Tokyo',
        arrivalDate: '2027-03-11',
        departureDate: '2027-03-18',
        sortOrder: 1,
      },
    },
  })
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateTripStayInput,
  ) {
    const payload = CreateTripStaySchema.parse(body);

    return this.tripStayService.create(user.id, payload);
  }

  @Get(':tripId')
  @ApiOperation({
    summary: 'Get trip stays',
  })
  findAll(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.tripStayService.findAll(user.id, tripId);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateTripStayInput,
  ) {
    const payload = UpdateTripStaySchema.parse(body);

    return this.tripStayService.update(user.id, id, payload);
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.tripStayService.delete(user.id, id);
  }
}
