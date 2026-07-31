export interface WorkingMemory {
  currentConversation: string[];
  activeTripId?: string;
  activeTripDayId?: string;
  planningContext?: Record<string, unknown>;
}
