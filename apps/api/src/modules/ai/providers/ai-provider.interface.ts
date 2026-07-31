import { infer as Infer, ZodTypeAny } from 'zod';

import { AIRequest } from '../types/ai.request.type';
import { AIResponse } from '../types/ai.response.type';

export interface AIProvider {
  chat(request: AIRequest): Promise<AIResponse>;

  structuredOutput<TSchema extends ZodTypeAny>(
    request: AIRequest,
    schema: TSchema,
  ): Promise<Infer<TSchema>>;
}
