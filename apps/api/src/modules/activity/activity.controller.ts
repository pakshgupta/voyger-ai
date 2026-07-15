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
import { ActivityService } from './activity.service';
import type { CreateActivityInput } from './schema/create-activity.schema';
import { CreateActivitySchema } from './schema/create-activity.schema';
import type { UpdateActivityInput } from './schema/update-activity.schema';
import { UpdateActivitySchema } from './schema/update-activity.schema';

@ApiTags('Activities')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('activities')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Post()
  @ApiOperation({
    summary: 'Create Activity',
  })
  @ApiBody({
    schema: {
      example: {
        tripDayId: '6a5739c6e26565644f3c3c99',
        googlePlaceId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
        title: 'Tokyo Skytree',
        category: 'culture',
        type: 'museum',
        startTime: '2027-03-13T10:00:00Z',
        endTime: '2027-03-13T12:00:00Z',
        estimatedDuration: 120,
        estimatedCost: {
          amount: 20,
          currency: 'USD',
        },
        sortOrder: 1,
      },
    },
  })
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateActivityInput,
  ) {
    const payload = CreateActivitySchema.parse(body);

    return this.activityService.create(user.id, payload);
  }

  @Get(':tripDayId')
  @ApiOperation({
    summary: 'Get Activities',
  })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('tripDayId') tripDayId: string,
  ) {
    return this.activityService.findAll(user.id, tripDayId);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateActivityInput,
  ) {
    const payload = UpdateActivitySchema.parse(body);

    return this.activityService.update(user.id, id, payload);
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.activityService.delete(user.id, id);
  }
}
