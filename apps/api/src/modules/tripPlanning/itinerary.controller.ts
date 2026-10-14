import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { ItineraryService } from './itinerary.service';

@ApiTags('Trips')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('trips')
export class ItineraryController {
  constructor(private readonly itineraryService: ItineraryService) {}

  @Get(':id/itinerary')
  @ApiOperation({
    summary: 'Get a trip with its stays, days and activities',
  })
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.itineraryService.get(user.id, id);
  }

  @Get(':id/weather')
  @ApiOperation({
    summary:
      "Current weather for a trip's dates (forecast, or last year's as a guide)",
  })
  weather(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.itineraryService.weather(user.id, id);
  }
}
