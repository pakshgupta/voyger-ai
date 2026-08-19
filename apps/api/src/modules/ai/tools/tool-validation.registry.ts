import { Injectable } from '@nestjs/common';
import { ZodType } from 'zod';
import {
  HotelToolInputSchema,
  RestaurantToolInputSchema,
  RoutesToolInputSchema,
} from './tool.schemas';

@Injectable()
export class ToolValidationRegistry {
  private readonly schemas = new Map<string, ZodType>();

  constructor() {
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
