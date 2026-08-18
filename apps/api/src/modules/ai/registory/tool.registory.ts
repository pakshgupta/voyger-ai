import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';

import { ActivityTool } from '../tools/activity.tool';
import { BudgetTool } from '../tools/budget.tool';
import { CurrencyTool } from '../tools/currency.tool';
import { FlightTool } from '../tools/flight.tool';
import { HotelTool } from '../tools/hotel.tool';
import { MemoryTool } from '../tools/memory.tool';
import { PlacesTool } from '../tools/places.tool';
import { PlannerTool } from '../tools/planner.tool';
import { RestaurantTool } from '../tools/restaurant.tool';
import { RoutesTool } from '../tools/routes.tool';
import { AITool } from '../tools/tool.interface';
import { TripTool } from '../tools/trip.tool';
import { WeatherTool } from '../tools/weather.tool';

@Injectable()
export class ToolRegistry implements OnModuleInit {
  private readonly tools = new Map<string, AITool>();

  constructor(
    private readonly plannerTool: PlannerTool,
    private readonly memoryTool: MemoryTool,
    private readonly tripTool: TripTool,
    private readonly activityTool: ActivityTool,
    private readonly budgetTool: BudgetTool,
    private readonly weatherTool: WeatherTool,
    private readonly placesTool: PlacesTool,
    private readonly flightTool: FlightTool,
    private readonly currencyTool: CurrencyTool,
    private readonly routesTool: RoutesTool,
    private readonly hotelTool: HotelTool,
    private readonly restaurantTool: RestaurantTool,
  ) {}

  onModuleInit(): void {
    this.register(this.plannerTool);
    this.register(this.memoryTool);
    this.register(this.tripTool);
    this.register(this.activityTool);
    this.register(this.budgetTool);
    this.register(this.weatherTool);
    this.register(this.placesTool);
    this.register(this.flightTool);
    this.register(this.currencyTool);
    this.register(this.routesTool);
    this.register(this.hotelTool);
    this.register(this.restaurantTool);
  }

  register(tool: AITool): void {
    this.tools.set(tool.definition.name, tool);
  }

  get<TInput = unknown, TOutput = unknown>(
    name: string,
  ): AITool<TInput, TOutput> {
    const tool = this.tools.get(name);

    if (!tool) {
      throw new NotFoundException(`AI tool "${name}" is not registered.`);
    }

    return tool as AITool<TInput, TOutput>;
  }

  has(name: string): boolean {
    return this.tools.has(name);
  }

  list(): AITool[] {
    return Array.from(this.tools.values());
  }

  execute<TInput, TOutput>(
    name: string,
    userId: string,
    input: TInput,
  ): Promise<TOutput> {
    return this.get<TInput, TOutput>(name).execute(userId, input);
  }
}
