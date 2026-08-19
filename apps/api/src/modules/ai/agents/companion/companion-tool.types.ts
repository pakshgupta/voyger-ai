export interface CompanionToolRequest {
  toolName: string;
  input: unknown;
}

export interface CompanionToolDecision {
  useTools: boolean;
  requests: CompanionToolRequest[];
}
