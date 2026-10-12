import {
  DynamicStructuredTool,
  type StructuredToolInterface,
} from '@langchain/core/tools';
import { Injectable } from '@nestjs/common';

import { ToolRegistry } from '../../registory/tool.registory';
import { ToolExecutionService } from '../../tools/tool-execution.service';
import { ToolValidationRegistry } from '../../tools/tool-validation.registry';

/**
 * Exposes registered AI tools as LangChain tools. Every call goes through
 * ToolExecutionService, so validation, timeout and result limiting still
 * apply, and the tool always runs as the given user.
 */
@Injectable()
export class LangChainToolAdapter {
  constructor(
    private readonly toolRegistry: ToolRegistry,
    private readonly toolValidationRegistry: ToolValidationRegistry,
    private readonly toolExecutionService: ToolExecutionService,
  ) {}

  /**
   * Only tools with an input schema are exposed: the schema is what the
   * model sees, so a tool without one cannot be called reliably.
   */
  createTools(userId: string, only?: string[]): StructuredToolInterface[] {
    const tools: StructuredToolInterface[] = [];

    for (const tool of this.toolRegistry.list()) {
      const { name, description } = tool.definition;
      const schema = this.toolValidationRegistry.get(name);

      if (!schema || (only && !only.includes(name))) {
        continue;
      }

      tools.push(
        new DynamicStructuredTool({
          name,
          description,
          schema,
          func: async (input: unknown) => {
            const result = await this.toolExecutionService.execute(
              name,
              userId,
              input,
            );

            return JSON.stringify(result) ?? 'null';
          },
        }),
      );
    }

    return tools;
  }
}
