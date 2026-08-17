import { ToolDefinition } from '../tools/tool.type';
import { AgentType } from '../types/agent.type';

export interface PromptBuildRequest {
  agent: AgentType;
  userId: string;
  userPrompt: string;
  context?: Record<string, unknown>;
  tools?: ToolDefinition[];
}

export interface BuiltPrompt {
  systemPrompt: string;
  userPrompt: string;
}
