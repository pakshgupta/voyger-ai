import { PlannerDto } from '../../dto/planner.dto';

export function buildPlannerPrompt(dto: PlannerDto) {
  return `
Generate a complete travel itinerary.

Destination:
${dto.destination}

Start Date:
${dto.startDate}

End Date:
${dto.endDate}

Budget:
${dto.budget ?? 'Unknown'}

Travelers:
${dto.travelers}

Interests:
${dto.interests.join(', ')}

Return information matching the provided response schema.
Do not invent unavailable information.
`;
}
