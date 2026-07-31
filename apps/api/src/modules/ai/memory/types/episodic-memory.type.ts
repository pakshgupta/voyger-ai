export interface EpisodicMemoryItem {
  id: string;
  title: string;
  summary: string;
  importance: string;
  tripId?: string;
  createdAt: Date;
}

export interface EpisodicMemory {
  memories: EpisodicMemoryItem[];
  reflections: {
    id: string;
    content: string;
    createdAt: Date;
  }[];
}
