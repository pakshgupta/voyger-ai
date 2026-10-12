import { Injectable } from '@nestjs/common';
import { ZodType } from 'zod';
import { PlannerSchema } from '../dto/planner.dto';
import {
  ActivityToolInputSchema,
  BudgetToolInputSchema,
  CurrencyToolInputSchema,
  FlightToolInputSchema,
  HotelToolInputSchema,
  MemoryToolInputSchema,
  PlacesToolInputSchema,
  RestaurantToolInputSchema,
  RoutesToolInputSchema,
  TripToolInputSchema,
  WeatherToolInputSchema,
} from './tool.schemas';

@Injectable()
export class ToolValidationRegistry {
  private readonly schemas = new Map<string, ZodType>();

  constructor() {
    this.register('planner', PlannerSchema);
    this.register('memory', MemoryToolInputSchema);
    this.register('trip', TripToolInputSchema);
    this.register('activities', ActivityToolInputSchema);
    this.register('budget', BudgetToolInputSchema);
    this.register('weather', WeatherToolInputSchema);
    this.register('places', PlacesToolInputSchema);
    this.register('flights', FlightToolInputSchema);
    this.register('currency', CurrencyToolInputSchema);
    this.register('routes', RoutesToolInputSchema);
    this.register('hotels', HotelToolInputSchema);
    this.register('restaurants', RestaurantToolInputSchema);
  }

  register(toolName: string, schema: ZodType): void {
    this.schemas.set(toolName, schema);
  }

  get(toolName: string): ZodType | undefined {
    return this.schemas.get(toolName);
  }

  has(toolName: string): boolean {
    return this.schemas.has(toolName);
  }
}
