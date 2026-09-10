import { LangChainMessage } from '../types/langchain-message.types';

export interface LangChainInvokeRequest {
  messages: LangChainMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LangChainInvokeResponse {
  content: string;
  model: string;
  usage?: {
    inputTokens: number | undefined;
    outputTokens: number | undefined;
    totalTokens: number | undefined;
  };
}
