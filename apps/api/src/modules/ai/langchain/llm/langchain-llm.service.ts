import { Injectable } from '@nestjs/common';
import { AIProviderRouter } from '../../providers/ai-provider.router';
import {
  LangChainInvokeRequest,
  LangChainInvokeResponse,
} from './langchain-llm.types';

@Injectable()
export class LangChainLLMService {
  constructor(private readonly aiProviderRouter: AIProviderRouter) {}
  async invoke(
    request: LangChainInvokeRequest,
  ): Promise<LangChainInvokeResponse> {
    const systemMessage = request.messages.find(
      (message) => message.role === 'system',
    );
    if (!systemMessage) {
      throw new Error('System message is required');
    }
    const userMessages = request.messages.filter(
      (message) => message.role === 'user',
    );

    const userPrompt = userMessages
      .map((message) => {
        if (message.role === 'user') return message.content;
        return `Assistant: ${message.content}`;
      })
      .join('\n\n');

    const response = await this.aiProviderRouter.chat({
      systemPrompt: systemMessage?.content,
      userPrompt,
      model: request.model,
      temperature: request.temperature,
      maxTokens: request.maxTokens,
    });
    return {
      content: response.content,
      model: response.model,
      usage: response.usage
        ? {
            inputTokens: response.usage.inputTokens,
            outputTokens: response.usage.outputTokens,
            totalTokens:
              response.usage.inputTokens! + response.usage.outputTokens!,
          }
        : undefined,
    };
  }
}
