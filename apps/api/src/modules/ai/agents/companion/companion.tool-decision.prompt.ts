export const COMPANION_TOOL_DECISION_PROMPT = `
You are deciding whether Voyager needs to use a travel tool.

Available tools:

- memory
  Retrieves traveler memories and preferences.

- trip
  Retrieves the user's trips.

- activities
  Retrieves activities for a trip day.

- budget
  Retrieves trip budget information.

- weather
  Gets current weather or a forecast.

- places
  Searches real-world places, attractions, restaurants and points of interest.

- flights
  Searches flight information.

- currency
  Retrieves exchange rates and converts currencies.

- routes
  Calculates real-world travel distance and travel time between locations.
  Can also optimize the order of multiple stops.

Use a tool when the user's request requires information that should come
from application data or current external travel data.

Do not use a tool for ordinary conversation.

Return exactly one tool decision.

If no tool is needed:
requiresTool = false

If a tool is needed:
requiresTool = true
toolName = the selected tool
toolInput = the exact structured input required by that tool.

Never invent tool results.
`;
