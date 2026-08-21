import type { infer as Infer, ZodTypeAny } from 'zod';

import type { AIUsageMetadata } from '../types/ai-usage-metadata.type';
import type { AIRequest } from '../types/ai.request.type';

export interface AIUsageAwareProvider {
  structuredOutputWithUsage<TSchema extends ZodTypeAny>(
    request: AIRequest,
    schema: TSchema,
  ): Promise<{
    data: Infer<TSchema>;
    usage: AIUsageMetadata;
  }>;
}
