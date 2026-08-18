import { Injectable } from '@nestjs/common';
import { ToolRegistry } from '../registory/tool.registory';

@Injectable()
export class ToolExecutionService {
  constructor(private readonly toolRegistry: ToolRegistry) {}
  async execute(
    toolName: string,
    userId: string,
    input: unknown,
  ): Promise<unknown> {
    return this.toolRegistry.execute(toolName, userId, input);
  }
}
