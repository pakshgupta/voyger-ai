export interface CompanionResponse {
  message: string;
  conversationId?: string;
  suggestedActions?: Array<{
    type: string;
    label: string;
  }>;
}
