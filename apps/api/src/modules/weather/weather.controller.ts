import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { WeatherService } from './weather.service';

@ApiTags('Weather')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('weather')
export class WeatherController {
  constructor(private readonly weatherService: WeatherService) {}

  @Post('current')
  @ApiOperation({
    summary: 'Get current weather',
  })
  getCurrentWeather(
    @Body()
    body: {
      placeId?: string;
      placeName: string;
      latitude: number;
      longitude: number;
      formattedAddress?: string;
      country?: string;
      state?: string;
      city?: string;
      timezone?: string;
      tripId?: string;
      tripDayId?: string;
    },
  ) {
    return this.weatherService.getCurrentWeather(
      {
        placeId: body.placeId,
        placeName: body.placeName,
        latitude: body.latitude,
        longitude: body.longitude,
        formattedAddress: body.formattedAddress,
        country: body.country,
        state: body.state,
        city: body.city,
        timezone: body.timezone,
      },
      body.tripId,
      body.tripDayId,
    );
  }

  @Post('forecast')
  @ApiOperation({
    summary: 'Get weather forecast',
  })
  getForecast(
    @Body()
    body: {
      placeId?: string;
      placeName: string;
      latitude: number;
      longitude: number;
      formattedAddress?: string;
      country?: string;
      state?: string;
      city?: string;
      timezone?: string;
      date: Date;
      tripId?: string;
      tripDayId?: string;
    },
  ) {
    return this.weatherService.getForecast(
      {
        placeId: body.placeId,
        placeName: body.placeName,
        latitude: body.latitude,
        longitude: body.longitude,
        formattedAddress: body.formattedAddress,
        country: body.country,
        state: body.state,
        city: body.city,
        timezone: body.timezone,
      },
      new Date(body.date),
      body.tripId,
      body.tripDayId,
    );
  }

  @Get('trip/:tripId')
  @ApiOperation({
    summary: 'Get trip weather history',
  })
  getTripWeather(
    @Param('tripId')
    tripId: string,
  ) {
    return this.weatherService.getTripWeather(tripId);
  }

  @Get('trip-day/:tripDayId')
  @ApiOperation({
    summary: 'Get trip day weather history',
  })
  getTripDayWeather(
    @Param('tripDayId')
    tripDayId: string,
  ) {
    return this.weatherService.getTripDayWeather(tripDayId);
  }

  @Get('latest')
  @ApiOperation({
    summary: 'Get latest weather snapshot',
  })
  getLatestForecast(
    @Query('placeId')
    placeId: string,

    @Query('forecastFor')
    forecastFor: string,
  ) {
    return this.weatherService.getLatestForecast(
      placeId,
      new Date(forecastFor),
    );
  }

  @Post('refresh')
  @ApiOperation({
    summary: 'Refresh weather forecast',
  })
  refreshForecast(
    @Body()
    body: {
      placeId?: string;
      placeName: string;
      latitude: number;
      longitude: number;
      formattedAddress?: string;
      country?: string;
      state?: string;
      city?: string;
      timezone?: string;
      date: Date;
    },
  ) {
    return this.weatherService.refreshForecast(
      {
        placeId: body.placeId,
        placeName: body.placeName,
        latitude: body.latitude,
        longitude: body.longitude,
        formattedAddress: body.formattedAddress,
        country: body.country,
        state: body.state,
        city: body.city,
        timezone: body.timezone,
      },
      new Date(body.date),
    );
  }
}
