import { AIProvider } from '../providers/ai-provider.interface';

export abstract class BaseAgent<TInput, TOutput> {
  constructor(protected readonly provider: AIProvider) {}
  abstract execute(input: TInput): Promise<TOutput>;
}
