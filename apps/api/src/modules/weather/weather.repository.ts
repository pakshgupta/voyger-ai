import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from '../../common/database/base.repository';
import {
  Weather,
  WeatherSnapshotDocument,
} from '../../models/weather/weather.model';

@Injectable()
export class WeatherRepository extends BaseRepository<Weather> {
  constructor(
    @InjectModel('Weather')
    private readonly weatherModel: Model<WeatherSnapshotDocument>,
  ) {
    super(weatherModel);
  }

  findLatestForecast(placeId: string, forecastFor: Date) {
    return this.weatherModel
      .findOne({
        placeId,
        forecastFor,
        isDeleted: false,
      })
      .sort({
        snapshotAt: -1,
      })
      .exec();
  }

  findTripWeather(tripId: string) {
    return this.weatherModel
      .find({
        tripId,
        isDeleted: false,
      })
      .sort({
        forecastFor: 1,
      })
      .exec();
  }

  findTripDayWeather(tripDayId: string) {
    return this.weatherModel
      .find({
        tripDayId,
        isDeleted: false,
      })
      .sort({
        forecastFor: 1,
      })
      .exec();
  }

  findLocationForecast(placeId: string) {
    return this.weatherModel
      .find({
        placeId,
        isDeleted: false,
      })
      .sort({
        forecastFor: 1,
      })
      .exec();
  }

  deleteOlderSnapshots(placeId: string, before: Date) {
    return this.weatherModel.deleteMany({
      placeId,
      forecastFor: {
        $lt: before,
      },
    });
  }
}
