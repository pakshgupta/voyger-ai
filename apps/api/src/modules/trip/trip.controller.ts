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
import type { CreateTripInput } from './schema/create-trip.schema';
import { CreateTripSchema } from './schema/create-trip.schema';
import type { UpdateTripInput } from './schema/update-trip.schema';
import { UpdateTripSchema } from './schema/update-trip.schema';
import { TripService } from './trip.service';

@ApiTags('Trips')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('trips')
export class TripController {
  constructor(private readonly tripService: TripService) {}
  @Post()
  @ApiOperation({
    summary: 'Create Trip',
  })
  @ApiBody({
    schema: {
      example: {
        title: 'Japan 2027',
        description: 'Cherry Blossom Trip',
        primaryPlaceId: '687123456789abcdef123456',
        startDate: '2027-03-10',
        endDate: '2027-03-18',
        visibility: 'private',
      },
    },
  })
  async create(@CurrentUser() user: AuthUser, @Body() body: CreateTripInput) {
    const payload = CreateTripSchema.parse(body);

    return this.tripService.create(user.id, payload);
  }

  @Get()
  @ApiOperation({
    summary: 'Get My Trips',
  })
  findAll(@CurrentUser() user: AuthUser) {
    return this.tripService.findAll(user.id);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get Trip',
  })
  findById(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.tripService.ensureTripOwner(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update Trip',
  })
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateTripInput,
  ) {
    const payload = UpdateTripSchema.parse(body);
    return this.tripService.update(id, user.id, payload);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete Trip',
  })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.tripService.delete(id, user.id);
  }
}
