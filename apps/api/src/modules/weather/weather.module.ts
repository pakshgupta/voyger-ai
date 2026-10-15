import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SharedHttpModule } from '../../common/http';

import { WeatherSchema } from 'src/models/weather/weather.model';
import { OpenMeteoProvider } from './providers/open-meteo.provider';
import { OpenWeatherProvider } from './providers/open-weather.provider';
import { WeatherProviderFactory } from './providers/weather-provider.factory';

import { ApplicationConfigModule } from 'src/config/config.module';
import { WeatherRepository } from './weather.repository';
import { WeatherService } from './weather.service';

@Module({
  imports: [
    ApplicationConfigModule,
    SharedHttpModule,
    MongooseModule.forFeature([
      {
        name: 'Weather',
        schema: WeatherSchema,
      },
    ]),
  ],

  // No HTTP routes: the app reads weather through /trips/:id/weather, and
  // these let anyone attach weather records to any trip.

  providers: [
    WeatherRepository,
    WeatherService,
    WeatherProviderFactory,
    OpenWeatherProvider,
    OpenMeteoProvider,
  ],

  exports: [WeatherService, WeatherRepository],
})
export class WeatherModule {}
