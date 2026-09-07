import { Injectable } from '@nestjs/common';

import { AIFailureClassifierService } from './ai-failure-classifier.service';

@Injectable()
export class AIFailurePolicyService {
  constructor(private readonly classifier: AIFailureClassifierService) {}

  shouldFallback(error: unknown, provider: string): boolean {
    const failure = this.classifier.classify(error, provider);

    return failure.fallbackable;
  }
}
