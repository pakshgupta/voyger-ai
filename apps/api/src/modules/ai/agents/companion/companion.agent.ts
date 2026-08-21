import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';

import { COMPANION_SYSTEM_PROMPT } from '../../prompts/companion.prompt';
import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';

import { CompanionDto } from '../../dto/companion.dto';

import type { AIProvider } from '../../providers/ai-provider.interface';
import { AIRequestBuilder } from '../../providers/ai-request.builder';
import { AI_PROVIDER_TOKEN } from '../../providers/provider.tokens';

import { ToolExecutionService } from '../../tools/tool-execution.service';

import { AIAgent } from '../interfaces/ai-agent.interface';

import { AITask } from '../../types/ai-task.types';
import { CompanionResponseSchema } from './companion.schema';
import { CompanionToolDecisionSchema } from './companion.tool-decision.schema';

@Injectable()
export class CompanionAgent implements AIAgent<
  CompanionDto,
  z.infer<typeof CompanionResponseSchema>
> {
  constructor(
    @Inject(AI_PROVIDER_TOKEN)
    private readonly provider: AIProvider,
    private readonly promptBuilder: PromptBuilder,
    private readonly toolExecutionService: ToolExecutionService,
    private readonly aiRequestBuilder: AIRequestBuilder,
  ) {}

  async execute(userId: string, dto: CompanionDto) {
    const prompt = await this.promptBuilder.build({
      agent: AgentType.COMPANION,
      userId,
      userPrompt: dto.message,
      context: {
        conversationId: dto.conversationId,
        tripId: dto.tripId,
        ...dto.context,
      },
    });

    /*
     * 1. TOOL SELECTION
     *
     * Uses the cheap model.
     */
    const decisionRequest = this.aiRequestBuilder.build(AITask.TOOL_SELECTION, {
      systemPrompt: [prompt.systemPrompt, COMPANION_SYSTEM_PROMPT].join('\n\n'),
      userPrompt: prompt.userPrompt,
      userId,
      requestId: dto.conversationId,
    });

    const decision = await this.provider.structuredOutput(
      decisionRequest,
      CompanionToolDecisionSchema,
    );

    /*
     * 2. NO TOOL
     *
     * Use the cheap model for simple
     * conversational requests.
     */
    if (!decision.requiresTool || decision.tools.length === 0) {
      const responseRequest = this.aiRequestBuilder.build(AITask.SIMPLE_CHAT, {
        systemPrompt: [prompt.systemPrompt, COMPANION_SYSTEM_PROMPT].join(
          '\n\n',
        ),

        userPrompt: dto.message,
      });

      return this.provider.structuredOutput(
        responseRequest,
        CompanionResponseSchema,
      );
    }

    /*
     * 3. EXECUTE TOOLS
     */
    const toolResults = await Promise.all(
      decision.tools.map(async (toolRequest) => {
        try {
          const result = await this.toolExecutionService.execute(
            toolRequest.toolName,
            userId,
            toolRequest.toolInput,
          );

          return {
            toolName: toolRequest.toolName,
            success: true,
            result,
          };
        } catch (error) {
          return {
            toolName: toolRequest.toolName,
            success: false,
            error:
              error instanceof Error ? error.message : 'Tool execution failed',
          };
        }
      }),
    );

    /*
     * 4. FINAL RESPONSE
     *
     * Uses the configured final-response
     * model.
     */
    const finalPrompt = {
      systemPrompt: [
        prompt.systemPrompt,

        COMPANION_SYSTEM_PROMPT,

        `## Tool Results

The following tools were executed:

${JSON.stringify(toolResults, null, 2)}

Use these results to answer the user.

Rules:
- Do not invent information.
- Use the tool results when answering.
- If a tool failed, account for the failure
  when relevant.
- Combine results from multiple tools when
  useful.
- Do not expose internal tool execution details.
- Respond naturally as Voyager's travel companion.
`,
      ].join('\n\n'),

      userPrompt: dto.message,
    };

    const finalRequest = this.aiRequestBuilder.build(
      AITask.FINAL_RESPONSE,
      finalPrompt,
    );

    return this.provider.structuredOutput(
      finalRequest,
      CompanionResponseSchema,
    );
  }
}
