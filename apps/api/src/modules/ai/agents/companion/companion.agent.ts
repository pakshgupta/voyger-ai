import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';

import { COMPANION_SYSTEM_PROMPT } from '../../prompts/companion.prompt';
import { PromptBuilder } from '../../prompts/prompt.builder';
import { AgentType } from '../../types/agent.type';

import { CompanionDto } from '../../dto/companion.dto';

import type { AIProvider } from '../../providers/ai-provider.interface';
import { AI_PROVIDER_TOKEN } from '../../providers/provider.tokens';

import { ToolExecutionService } from '../../tools/tool-execution.service';

import { AIAgent } from '../interfaces/ai-agent.interface';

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
     * STEP 1
     *
     * Ask the LLM whether it needs tools.
     *
     * The LLM can now request MULTIPLE tools.
     */
    const decision = await this.provider.structuredOutput(
      {
        systemPrompt: [prompt.systemPrompt, COMPANION_SYSTEM_PROMPT].join(
          '\n\n',
        ),

        userPrompt: prompt.userPrompt,
      },

      CompanionToolDecisionSchema,
    );

    /*
     * STEP 2
     *
     * No tools required.
     *
     * Directly generate the companion response.
     */
    if (!decision.requiresTool || decision.tools.length === 0) {
      return this.provider.structuredOutput(
        {
          systemPrompt: [prompt.systemPrompt, COMPANION_SYSTEM_PROMPT].join(
            '\n\n',
          ),

          userPrompt: dto.message,
        },

        CompanionResponseSchema,
      );
    }

    /*
     * STEP 3
     *
     * Execute all requested tools.
     *
     * Promise.all means independent tools
     * can run at the same time.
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
     * STEP 4
     *
     * Give ALL tool results back to the LLM.
     *
     * The LLM turns those raw results into
     * the final companion response.
     */
    const finalPrompt = {
      systemPrompt: [
        prompt.systemPrompt,

        COMPANION_SYSTEM_PROMPT,

        `## Tool Results

The following tools were executed for the user's request:

${JSON.stringify(toolResults, null, 2)}

Use these results to answer the user.

Rules:
- Do not invent information that is not present
  in the tool results.
- If a tool failed, account for the failure when
  relevant.
- Combine information from multiple tools when
  useful.
- Do not expose internal tool execution details.
- Respond naturally as Voyager's travel companion.
`,
      ].join('\n\n'),

      userPrompt: dto.message,
    };

    return this.provider.structuredOutput(
      finalPrompt,

      CompanionResponseSchema,
    );
  }
}
