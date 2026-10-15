import { Module } from '@nestjs/common';

import { GoogleRoutesProvider } from 'src/config/providers/routes/google-routes.provider';
import { ActivityModule } from '../activity/activity.module';
import { ConversationModule } from '../conversation/conversation.module';
import { BudgetModule } from '../budget/budget.module';
import { MemoryModule } from '../memory/memory.module';
import { TripModule } from '../trip/trip.module';
import { WeatherModule } from '../weather/weather.module';
import { LangChainChatModelFactory } from './langchain/chat-model/langchain-chat-model.factory';
import { LangChainToolAdapter } from './langchain/tools/langchain-tool.adapter';
import { CompanionAgent } from './agents/companion/companion.agent';
import { CompanionService } from './agents/companion/companion.service';
import { PlannerAgent } from './agents/planner/planner.agent';
import { DiscoverAgent } from './agents/discover/discover.agent';
import { RethinkDayAgent } from './agents/rethink/rethink.agent';
import { DiscoverController } from './discover.controller';
import { RecommendationAgent } from './agents/recommendation/recommendation.agent';
import { ReflectionAgent } from './agents/reflection/reflection.agent';
import { TravelDNAAgent } from './agents/travelDna/travelDna.agent';
import { AIController } from './ai.controller';
import { AIService } from './ai.service';
import { AIMemoryModule } from './memory/memory.module';
import { PromptBuilder } from './prompts/prompt.builder';
import { AIModelRouter } from './providers/ai-model.router';
import { AIProviderRouter } from './providers/ai-provider.router';
import { AIRequestBuilder } from './providers/ai-request.builder';
import { AnthropicProvider } from './providers/anthropic.provider';
import { CurrencyProviderRouter } from './providers/currency/currency-provider.routes';
import { FrankfurterProvider } from './providers/currency/frankfurter.provider';
import { FreeCurrencyProvider } from './providers/currency/freecurrency.provider';
import { AmadeusProvider } from './providers/flights/adadeus.provider';
import { AviationstackProvider } from './providers/flights/aviationstack.provider';
import { FlightProviderRouter } from './providers/flights/flight-provider.routes';
import { AmadeusHotelProvider } from './providers/hotels/amadeus.provider';
import { HotelProviderRouter } from './providers/hotels/hotel-provider.routes';
import { OpenAIProvider } from './providers/openai.provider';
import { FoursquareProvider } from './providers/places/foursquare.provider';
import { GooglePlacesProvider } from './providers/places/google-places.provider';
import { PlacesProviderRouter } from './providers/places/places-provider.routes';
import { TripadvisorClient } from './providers/tripadvisor/tripadvisor.client';
import {
  TripadvisorAirportResolver,
  TripadvisorHotelProvider,
  TripadvisorPlacesProvider,
  TripadvisorRestaurantProvider,
} from './providers/tripadvisor/tripadvisor.providers';
import {
  AI_PROVIDER_TOKEN,
  AIRPORT_RESOLVER,
  AMADEUS_FLIGHT_PROVIDER,
  AMADEUS_HOTEL_PROVIDER,
  ANTHROPIC_AI_PROVIDER,
  AVIATIONSTACK_FLIGHT_PROVIDER,
  CURRENCY_PROVIDER,
  FLIGHT_PROVIDER,
  FOURSQUARE_PROVIDER,
  FOURSQUARE_RESTAURANT_PROVIDER,
  FRANKFURTER_PROVIDER,
  FREECURRENCY_PROVIDER,
  GOOGLE_PLACES_PROVIDER,
  GOOGLE_RESTAURANT_PROVIDER,
  HOTEL_PROVIDER,
  OPENAI_AI_PROVIDER,
  PLACES_PROVIDER,
  RESTAURANT_PROVIDER,
  ROUTES_PROVIDER,
  TRIPADVISOR_HOTEL_PROVIDER,
  TRIPADVISOR_PLACES_PROVIDER,
  TRIPADVISOR_RESTAURANT_PROVIDER,
} from './providers/provider.tokens';
import { FoursquareRestaurantProvider } from './providers/restaurants/foursquare-restaurant.provider';
import { GoogleRestaurantProvider } from './providers/restaurants/google-restaurant.provider';
import { RestaurantProviderRouter } from './providers/restaurants/restaurant-provider.routes';
import { AgentRegistry } from './registory/agent.registory';
import { ToolRegistry } from './registory/tool.registory';
import { AICacheKeyService } from './services/ai-cache-key.service';
import { AICachePolicyService } from './services/ai-cache-policy.service';
import { AICacheService } from './services/ai-cache.service';
import { AIContextBudgetService } from './services/ai-context-budget.service';
import { AICostService } from './services/ai-cost.service';
import { AIFailureClassifierService } from './services/ai-failure-classifier.service';
import { AIFailurePolicyService } from './services/ai-failure-policy.service';
import { AIRateLimitService } from './services/ai-rate-limit.service';
import { AIRetryService } from './services/ai-retry.service';
import { AIToolResultLimiter } from './services/ai-tool-result-limiter.service';
import { AIUsageService } from './services/ai-usage.service';
import { ActivityTool } from './tools/activity.tool';
import { BudgetTool } from './tools/budget.tool';
import { CurrencyTool } from './tools/currency.tool';
import { FlightTool } from './tools/flight.tool';
import { HotelTool } from './tools/hotel.tool';
import { MemoryTool } from './tools/memory.tool';
import { MultiToolExecutionService } from './tools/multi-tool-execution/multi-tool-execution.service';
import { PlacesTool } from './tools/places.tool';
import { PlannerTool } from './tools/planner.tool';
import { RestaurantTool } from './tools/restaurant.tool';
import { RoutesTool } from './tools/routes.tool';
import { ToolExecutionService } from './tools/tool-execution.service';
import { ToolValidationRegistry } from './tools/tool-validation.registry';
import { TripTool } from './tools/trip.tool';
import { WeatherTool } from './tools/weather.tool';

@Module({
  imports: [
    AIMemoryModule,
    ConversationModule,
    MemoryModule,
    TripModule,
    ActivityModule,
    BudgetModule,
    WeatherModule,
  ],
  controllers: [AIController, DiscoverController],
  providers: [
    AIService,
    CompanionService,
    PlannerAgent,
    CompanionAgent,
    ReflectionAgent,
    TravelDNAAgent,
    RecommendationAgent,
    DiscoverAgent,
    RethinkDayAgent,
    OpenAIProvider,
    AIFailureClassifierService,
    AIFailurePolicyService,
    {
      provide: OPENAI_AI_PROVIDER,
      useExisting: OpenAIProvider,
    },
    AIProviderRouter,
    { provide: AI_PROVIDER_TOKEN, useExisting: OpenAIProvider },
    AnthropicProvider,
    {
      provide: ANTHROPIC_AI_PROVIDER,
      useExisting: AnthropicProvider,
    },
    {
      provide: AI_PROVIDER_TOKEN,
      useExisting: AIProviderRouter,
    },
    PromptBuilder,
    PlannerTool,
    MemoryTool,
    TripTool,
    ActivityTool,
    BudgetTool,
    WeatherTool,
    AgentRegistry,
    ToolRegistry,
    GooglePlacesProvider,
    FoursquareProvider,
    AIModelRouter,
    LangChainChatModelFactory,
    LangChainToolAdapter,
    {
      provide: GOOGLE_PLACES_PROVIDER,
      useExisting: GooglePlacesProvider,
    },
    {
      provide: FOURSQUARE_PROVIDER,
      useExisting: FoursquareProvider,
    },
    PlacesProviderRouter,
    {
      provide: PLACES_PROVIDER,
      useExisting: PlacesProviderRouter,
    },
    AmadeusProvider,
    AviationstackProvider,
    {
      provide: AMADEUS_FLIGHT_PROVIDER,
      useExisting: AmadeusProvider,
    },
    {
      provide: AVIATIONSTACK_FLIGHT_PROVIDER,
      useExisting: AviationstackProvider,
    },
    {
      provide: AIRPORT_RESOLVER,
      useExisting: TripadvisorAirportResolver,
    },
    FlightProviderRouter,
    {
      provide: FLIGHT_PROVIDER,
      useExisting: FlightProviderRouter,
    },
    FrankfurterProvider,
    FreeCurrencyProvider,
    {
      provide: FRANKFURTER_PROVIDER,
      useExisting: FrankfurterProvider,
    },
    {
      provide: FREECURRENCY_PROVIDER,
      useExisting: FreeCurrencyProvider,
    },
    CurrencyProviderRouter,
    {
      provide: CURRENCY_PROVIDER,
      useExisting: CurrencyProviderRouter,
    },
    PlacesTool,
    FlightTool,
    CurrencyTool,
    ToolExecutionService,
    GoogleRoutesProvider,
    {
      provide: ROUTES_PROVIDER,
      useExisting: GoogleRoutesProvider,
    },
    RoutesTool,
    AmadeusHotelProvider,
    TripadvisorClient,
    TripadvisorHotelProvider,
    TripadvisorRestaurantProvider,
    TripadvisorPlacesProvider,
    TripadvisorAirportResolver,
    {
      provide: AMADEUS_HOTEL_PROVIDER,
      useExisting: AmadeusHotelProvider,
    },
    {
      provide: TRIPADVISOR_HOTEL_PROVIDER,
      useExisting: TripadvisorHotelProvider,
    },
    {
      provide: TRIPADVISOR_RESTAURANT_PROVIDER,
      useExisting: TripadvisorRestaurantProvider,
    },
    {
      provide: TRIPADVISOR_PLACES_PROVIDER,
      useExisting: TripadvisorPlacesProvider,
    },
    HotelProviderRouter,
    {
      provide: HOTEL_PROVIDER,
      useExisting: HotelProviderRouter,
    },
    HotelTool,
    GoogleRestaurantProvider,
    {
      provide: GOOGLE_RESTAURANT_PROVIDER,
      useExisting: GoogleRestaurantProvider,
    },
    FoursquareRestaurantProvider,
    {
      provide: FOURSQUARE_RESTAURANT_PROVIDER,
      useExisting: FoursquareRestaurantProvider,
    },
    RestaurantProviderRouter,
    {
      provide: RESTAURANT_PROVIDER,
      useExisting: RestaurantProviderRouter,
    },
    RestaurantTool,
    MultiToolExecutionService,
    ToolValidationRegistry,
    AICostService,
    AIUsageService,
    AIRequestBuilder,
    AIContextBudgetService,
    AIToolResultLimiter,
    AIRetryService,
    AIRateLimitService,
    AICacheService,
    AICacheKeyService,
    AICachePolicyService,
  ],
  exports: [
    AIService,
    CompanionService,
    PromptBuilder,
    PlannerAgent,
    RethinkDayAgent,
    ReflectionAgent,
    TravelDNAAgent,
    RecommendationAgent,
    AgentRegistry,
    ToolRegistry,
    MultiToolExecutionService,
    AIProviderRouter,
    // Live travel data, used to ground and complement trip plans.
    HOTEL_PROVIDER,
    RESTAURANT_PROVIDER,
    PLACES_PROVIDER,
    FLIGHT_PROVIDER,
    AIRPORT_RESOLVER,
  ],
})
export class AIModule {}
