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
import type { CreateStayLocationInput } from './schema/create-stay-location.schema';
import { CreateStayLocationSchema } from './schema/create-stay-location.schema';
import type { UpdateStayLocationInput } from './schema/update-stay-location.schema';
import { UpdateStayLocationSchema } from './schema/update-stay-location.schema';
import { StayLocationService } from './stayLocation.service';

@ApiTags('Stay Locations')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('stay-locations')
export class StayLocationController {
  constructor(private readonly stayLocationService: StayLocationService) {}

  @Post()
  @ApiOperation({
    summary: 'Create Stay Location',
  })
  @ApiBody({
    schema: {
      example: {
        tripStayId: '687123456789abcdef123456',
        name: 'Shinjuku Prince Hotel',
        type: 'hotel',
        address: '1-30-1 Kabukicho, Tokyo',
        latitude: 35.694,
        longitude: 139.703,
      },
    },
  })
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateStayLocationInput,
  ) {
    const payload = CreateStayLocationSchema.parse(body);

    return this.stayLocationService.create(user.id, payload);
  }

  @Get(':tripStayId')
  findByTripStay(
    @CurrentUser() user: AuthUser,
    @Param('tripStayId') tripStayId: string,
  ) {
    return this.stayLocationService.findByTripStay(user.id, tripStayId);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateStayLocationInput,
  ) {
    const payload = UpdateStayLocationSchema.parse(body);

    return this.stayLocationService.update(user.id, id, payload);
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.stayLocationService.delete(user.id, id);
  }
}
