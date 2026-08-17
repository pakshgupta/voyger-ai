import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';

import { PlannerTool } from '../tools/planner.tool';
import { AITool } from '../tools/tool.interface';

@Injectable()
export class ToolRegistry implements OnModuleInit {
  private readonly tools = new Map<string, AITool>();

  constructor(private readonly plannerTool: PlannerTool) {}

  onModuleInit(): void {
    this.register(this.plannerTool);
  }

  register(tool: AITool): void {
    this.tools.set(tool.definition.name, tool);
  }

  get<TInput = unknown, TOutput = unknown>(
    name: string,
  ): AITool<TInput, TOutput> {
    const tool = this.tools.get(name);

    if (!tool) {
      throw new NotFoundException(`AI tool "${name}" is not registered.`);
    }

    return tool as AITool<TInput, TOutput>;
  }

  has(name: string): boolean {
    return this.tools.has(name);
  }

  list(): AITool[] {
    return Array.from(this.tools.values());
  }

  execute<TInput, TOutput>(
    name: string,
    userId: string,
    input: TInput,
  ): Promise<TOutput> {
    return this.get<TInput, TOutput>(name).execute(userId, input);
  }
}
