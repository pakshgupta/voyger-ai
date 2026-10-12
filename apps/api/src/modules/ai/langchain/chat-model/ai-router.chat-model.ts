import type { BaseLanguageModelInput } from '@langchain/core/language_models/base';
import {
  BaseChatModel,
  type BaseChatModelCallOptions,
  type BaseChatModelParams,
  type BindToolsInput,
} from '@langchain/core/language_models/chat_models';
import {
  coerceMessageLikeToMessage,
  HumanMessage,
  type AIMessageChunk,
  type BaseMessage,
} from '@langchain/core/messages';
import type { ChatResult } from '@langchain/core/outputs';
import { Runnable, RunnableLambda } from '@langchain/core/runnables';
import { toJsonSchema } from '@langchain/core/utils/json_schema';
import type { infer as Infer, ZodTypeAny } from 'zod';

import type { AIProvider } from '../../providers/ai-provider.interface';
import type { AIRequestBuilder } from '../../providers/ai-request.builder';
import type { AIToolDefinition } from '../../types/ai-message.type';
import type { AITask } from '../../types/ai-task.types';
import type { AIRequest } from '../../types/ai.request.type';
import { toAIMessages, toLangChainMessage } from './ai-message.mapper';

export interface AIRouterChatModelParams extends BaseChatModelParams {
  /** Normally the AIProviderRouter (retry, rate limit, cache, fallback). */
  provider: AIProvider;
  requestBuilder: AIRequestBuilder;
  /** Selects model, temperature, token limit and context budget. */
  task: AITask;
  userId?: string;
  requestId?: string;
}

export interface AIRouterCallOptions extends BaseChatModelCallOptions {
  tools?: AIToolDefinition[];
}

/**
 * LangChain chat model backed by the app's AIProviderRouter, so everything
 * built on LangChain gets the same routing, retry, fallback, rate limiting
 * and usage tracking as direct provider calls.
 */
export class AIRouterChatModel extends BaseChatModel<AIRouterCallOptions> {
  private readonly provider: AIProvider;
  private readonly requestBuilder: AIRequestBuilder;
  private readonly task: AITask;
  private readonly userId?: string;
  private readonly requestId?: string;

  constructor(params: AIRouterChatModelParams) {
    super(params);

    this.provider = params.provider;
    this.requestBuilder = params.requestBuilder;
    this.task = params.task;
    this.userId = params.userId;
    this.requestId = params.requestId;
  }

  _llmType(): string {
    return 'ai-router';
  }

  async _generate(
    messages: BaseMessage[],
    options: this['ParsedCallOptions'],
  ): Promise<ChatResult> {
    const response = await this.provider.chat(
      this.buildRequest(messages, options.tools),
    );
    const message = toLangChainMessage(response);

    return {
      generations: [{ text: response.content, message }],
      llmOutput: { tokenUsage: message.usage_metadata },
    };
  }

  bindTools(
    tools: BindToolsInput[],
    kwargs?: Partial<AIRouterCallOptions>,
  ): Runnable<BaseLanguageModelInput, AIMessageChunk, AIRouterCallOptions> {
    return this.withConfig({
      ...kwargs,
      tools: tools.map(toToolDefinition),
    });
  }

  /**
   * Structured output through the router's native structured-output path
   * (JSON-schema mode), rather than LangChain's tool-call emulation.
   */
  structured<TSchema extends ZodTypeAny>(
    schema: TSchema,
  ): Runnable<BaseLanguageModelInput, Infer<TSchema>> {
    return RunnableLambda.from(
      (input: BaseLanguageModelInput): Promise<Infer<TSchema>> =>
        this.provider.structuredOutput(
          this.buildRequest(toMessages(input)),
          schema,
        ),
    );
  }

  private buildRequest(
    messages: BaseMessage[],
    tools?: AIToolDefinition[],
  ): AIRequest {
    return this.requestBuilder.build(this.task, {
      messages: toAIMessages(messages),
      ...(tools?.length && { tools }),
      userId: this.userId,
      requestId: this.requestId,
    });
  }
}

function toMessages(input: BaseLanguageModelInput): BaseMessage[] {
  if (typeof input === 'string') {
    return [new HumanMessage(input)];
  }

  if (Array.isArray(input)) {
    return input.map((message) => coerceMessageLikeToMessage(message));
  }

  return input.toChatMessages();
}

function toToolDefinition(tool: BindToolsInput): AIToolDefinition {
  const candidate = tool as {
    name?: string;
    description?: string;
    schema?: unknown;
    function?: {
      name: string;
      description?: string;
      parameters?: Record<string, unknown>;
    };
  };

  if (candidate.function) {
    return {
      name: candidate.function.name,
      description: candidate.function.description ?? '',
      parameters: candidate.function.parameters ?? { type: 'object' },
    };
  }

  if (candidate.name && candidate.schema) {
    const parameters = {
      ...toJsonSchema(candidate.schema as Parameters<typeof toJsonSchema>[0]),
    } as Record<string, unknown>;

    delete parameters.$schema;

    return {
      name: candidate.name,
      description: candidate.description ?? '',
      parameters,
    };
  }

  throw new Error('Invalid request: unsupported tool definition.');
}
