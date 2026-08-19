import { BadRequestException, Injectable } from '@nestjs/common';
import { ToolRegistry } from '../registory/tool.registory';
import { ToolValidationRegistry } from './tool-validation.registry';

@Injectable()
export class ToolExecutionService {
  constructor(
    private readonly toolRegistry: ToolRegistry,
    private readonly toolValidationRegistry: ToolValidationRegistry,
  ) {}
  async execute(
    toolName: string,
    userId: string,
    input: unknown,
  ): Promise<unknown> {
    // Make sure the tool exists.
    const tool = this.toolRegistry.get(toolName);
    const schema = this.toolValidationRegistry.get(toolName);
    let validatedInput = input;
    if (schema) {
      const result = schema.safeParse(input);
      if (!result.success) {
        throw new BadRequestException({
          message: `Invalid input for tool "${toolName}"`,
          tool: toolName,
          errors: result.error.flatten(),
        });
      }
      validatedInput = result.data;
    }

    return tool.execute(userId, validatedInput);
  }
}
