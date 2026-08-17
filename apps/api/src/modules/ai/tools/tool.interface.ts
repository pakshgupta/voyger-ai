import { ToolDefinition } from './tool.type';

export interface AITool<TInput = unknown, TOutput = unknown> {
  readonly definition: ToolDefinition;

  execute(userId: string, input: TInput): Promise<TOutput>;
}
