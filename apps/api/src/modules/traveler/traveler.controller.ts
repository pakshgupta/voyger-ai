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
import type { CreateTravelerInput } from './schema/create-traveler.schema';
import { CreateTravelerSchema } from './schema/create-traveler.schema';
import type { UpdateTravelerInput } from './schema/update-traveler.schema';
import { UpdateTravelerSchema } from './schema/update-traveler.schema';
import { TravelerService } from './traveler.service';

@ApiTags('Travelers')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('travelers')
export class TravelerController {
  constructor(private readonly travelerService: TravelerService) {}

  @Post()
  @ApiOperation({
    summary: 'Add traveler',
  })
  @ApiBody({
    schema: {
      example: {
        tripId: '687123456789abcdef123456',
        preferredName: 'John',
        email: 'john@gmail.com',
        phoneNumber: '9999999999',
      },
    },
  })
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateTravelerInput,
  ) {
    const payload = CreateTravelerSchema.parse(body);

    return this.travelerService.create(user.id, payload);
  }

  @Get(':tripId')
  @ApiOperation({
    summary: 'Get trip travelers',
  })
  findAll(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.travelerService.findAll(user.id, tripId);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update traveler',
  })
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateTravelerInput,
  ) {
    const payload = UpdateTravelerSchema.parse(body);

    return this.travelerService.update(user.id, id, payload);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Remove traveler',
  })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.travelerService.delete(user.id, id);
  }
}
