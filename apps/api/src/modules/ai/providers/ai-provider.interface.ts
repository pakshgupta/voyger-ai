import { ZodTypeAny } from 'zod';
import { AIRequest } from '../types/ai.request.type';
import { AIResponse } from '../types/ai.response.type';

export interface AIProvider {
  chat(request: AIRequest): Promise<AIResponse>;
  structuredOutput<T>(request: AIRequest, schema: ZodTypeAny): Promise<T>;
}
