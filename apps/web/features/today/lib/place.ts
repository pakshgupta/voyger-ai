/** "Edinburgh, Scotland" -> "Edinburgh" */
export const placeName = (destination: string) =>
  destination.split(",")[0]?.trim() || destination;
