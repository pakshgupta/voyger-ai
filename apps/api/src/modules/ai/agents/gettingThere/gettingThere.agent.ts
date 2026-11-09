import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Injectable } from '@nestjs/common';
import { LangChainChatModelFactory } from '../../langchain/chat-model/langchain-chat-model.factory';
import { AITask } from '../../types/ai-task.types';
import {
  GettingThereSchema,
  type GettingThereResponse,
} from './gettingThere.schema';

export interface GettingThereRequest {
  origin: string;
  destination: string;
  /** Straight-line km between them, when both were found. */
  straightKm: number | null;
  startDate: string;
  endDate: string;
  /** Days from today to departure: fares rise as it nears. */
  daysAhead: number;
  travelers: number;
  currency: string;
  /** What the traveler said they'd prefer; "unsure" when they didn't. */
  preferredMode: string;
  /** Real airports (IATA, name, km from the place), best first. */
  originAirports: { code: string; name: string; km: number }[];
  destinationAirports: { code: string; name: string; km: number }[];
  /** Real railway stations near the destination (code, name, km). */
  destinationStations: { code?: string; name: string; km: number }[];
  /**
   * Live return fares on sale now for the whole group (trip currency), by
   * arrival airport, when they could be searched.
   */
  liveFares?: { to: string; low: number; high: number; stops: number }[];
  /** Non-stop flights found between the best airports, when any. */
  flights: {
    from: string;
    to: string;
    airline?: string;
    flightNumber?: string;
    departs?: string;
    arrives?: string;
  }[];
}

const SYSTEM = [
  'You are a meticulous travel desk for Indian travellers. You know Indian Railways, state and private (Volvo) buses, domestic airlines, hill roads and last-mile cabs well, and you know international routes too.',
  'You give honest, conservative estimates. You never invent airports or stations: only the ones listed may be used as hubs.',
].join(' ');

const list = (lines: string[]) =>
  lines.length ? lines.map((l) => `- ${l}`).join('\n') : '- (none found)';

/**
 * Works out the practical ways to reach a destination, through the real
 * nearest airports and stations, with fare estimates. Estimates only: no
 * fares API exists for these routes, and the app labels them as estimates.
 */
@Injectable()
export class GettingThereAgent {
  constructor(private readonly chatModelFactory: LangChainChatModelFactory) {}

  async plan(
    userId: string,
    request: GettingThereRequest,
  ): Promise<GettingThereResponse> {
    return this.chatModelFactory
      .create({ task: AITask.PLANNING, userId })
      .structured(GettingThereSchema)
      .invoke([
        new SystemMessage(SYSTEM),
        new HumanMessage(buildGettingTherePrompt(request)),
      ]);
  }
}

export function buildGettingTherePrompt(request: GettingThereRequest): string {
  const r = request;
  const km = (n: number) => `${n} km`;

  return [
    `How should ${r.travelers} traveler(s) get from ${r.origin} to ${r.destination} and back?`,
    '',
    '## Trip',
    `- Out on ${r.startDate}, back on ${r.endDate}; departure is ${r.daysAhead} days from today.`,
    `- Straight-line distance: ${r.straightKm !== null ? km(r.straightKm) : 'unknown'} (roads are longer, much longer in hills).`,
    `- Preferred way: ${r.preferredMode === 'unsure' ? 'not decided' : r.preferredMode.replace('_', ' ')}.`,
    `- Every fare in ${r.currency}, for the WHOLE GROUP, ROUND TRIP.`,
    '',
    `## Airports near ${r.origin}`,
    list(r.originAirports.map((a) => `${a.code}: ${a.name}, ${km(a.km)} away`)),
    '',
    `## Airports near ${r.destination}`,
    list(
      r.destinationAirports.map(
        (a) => `${a.code}: ${a.name}, ${km(a.km)} away`,
      ),
    ),
    '',
    `## Railway stations near ${r.destination} (the nearest, and the junctions within 150 km)`,
    list(
      r.destinationStations.map(
        (s) => `${s.code ? `${s.code}: ` : ''}${s.name}, ${km(s.km)} away`,
      ),
    ),
    '',
    '## Non-stop flights found (schedules, no fares)',
    list(
      r.flights.map(
        (f) =>
          `${f.from} to ${f.to}: ${[f.airline, f.flightNumber].filter(Boolean).join(' ')}${f.departs ? `, departs ${f.departs}` : ''}${f.arrives ? `, arrives ${f.arrives}` : ''}`,
      ),
    ),
    '',
    ...(r.liveFares?.length
      ? [
          '## Live flight fares on sale now (whole group, there and back)',
          list(
            r.liveFares.map(
              (f) =>
                `To ${f.to}: from ${Math.round(f.low)} to about ${Math.round(f.high)} ${r.currency}${f.stops > 0 ? ' (cheapest has a connection)' : ''}`,
            ),
          ),
          'Use these for flight legs; they are real prices, not estimates.',
          '',
        ]
      : []),
    '## Rules',
    '- If the destination has no airport or station of its own, say so in the headline and name the real gateway (e.g. Dehradun for Mussoorie, Kathgodam for Nainital, New Jalpaiguri or Bagdogra for Darjeeling).',
    '- Use only the airports listed above as arrival hubs. For trains, prefer the stations listed; another real station within 150 km of the destination is allowed only if you are sure of its code. Put the arrival hub code in hubCode for flight and train legs. If no station is practical (only tiny halts), do not offer a train.',
    '- For a train, pick the station real long-distance trains from the origin actually serve, which may be a junction further out rather than the nearest halt. Name a specific train ONLY if you are certain it runs between these two stations; otherwise describe it ("direct overnight trains run daily"). A wrong train name is worse than none.',
    '- Always include the last-mile leg to the destination itself (cab, shared taxi or bus) with its cost.',
    '- Offer 2 to 4 genuinely different options (e.g. flight, train, bus, own vehicle when driving is reasonable). Skip options that make no sense for the distance.',
    '- Flights only via airports with a non-stop route, or say "one stop" in the note.',
    `- Fares must be realistic for travel ${r.daysAhead} days from now: Indian domestic economy fares are higher when booked late; trains use common classes (Sleeper, 3AC, 2AC); state the class in the note.`,
    '- Price every leg (fareLow, fareHigh) for the whole group, both directions; the option fareLow and fareHigh are the sums of its legs. Be conservative: fareHigh should be what a careful traveler could actually end up paying.',
    '- For train legs set railClass. Voyager recalculates train fares from the official Indian Railways fare table, so pick the class that suits the budget and the journey length (Sleeper or 3A for long journeys on a small budget).',
    '- recommendedIndex: the best value for money that is still comfortable; respect the preferred way unless it is clearly impractical (then explain in why).',
  ].join('\n');
}
