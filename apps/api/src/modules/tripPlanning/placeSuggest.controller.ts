import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { suggestPlaces } from './options/trip-weather';

/**
 * Towns and cities as the traveler types, for the planner's destination and
 * starting point. Free (Open-Meteo); a failed lookup is an empty list.
 */
@ApiTags('Places')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('places')
export class PlaceSuggestController {
  @Get('suggest')
  // One request per keystroke pause; plenty for typing, not for scraping.
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: 'Suggest towns and cities matching a query' })
  async suggest(@Query('q') q?: string) {
    const query = (q ?? '').slice(0, 80);

    try {
      return await suggestPlaces(query);
    } catch {
      return [];
    }
  }
}
