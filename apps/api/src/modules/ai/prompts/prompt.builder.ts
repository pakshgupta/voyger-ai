import { Injectable } from '@nestjs/common';

import { AIMemoryService } from '../memory/memory.service';
import { AgentType } from '../types/agent.type';

import { AGENT_SYSTEM_PROMPTS } from './prompt.constants';

import { ToolDefinition } from '../tools/tool.type';
import { BuiltPrompt, PromptBuildRequest } from './prompt.types';

@Injectable()
export class PromptBuilder {
  constructor(private readonly memoryService: AIMemoryService) {}

  async build(request: PromptBuildRequest): Promise<BuiltPrompt> {
    const memoryContext = await this.buildMemoryContext(
      request.agent,
      request.userId,
    );

    const runtimeContext = this.buildRuntimeContext(request.context);

    const toolsContext = this.buildToolsContext(request.tools);

    const systemPrompt = [
      AGENT_SYSTEM_PROMPTS[request.agent],

      memoryContext,

      runtimeContext,

      toolsContext,
    ]
      .filter(Boolean)
      .join('\n\n');

    return {
      systemPrompt,

      userPrompt: request.userPrompt,
    };
  }

  private async buildMemoryContext(
    agent: AgentType,
    userId: string,
  ): Promise<string> {
    const sections: string[] = [];

    if (
      agent === AgentType.COMPANION ||
      agent === AgentType.PLANNER ||
      agent === AgentType.RECOMMENDATION ||
      agent === AgentType.TRAVEL_DNA
    ) {
      const semantic = await this.memoryService.getSemanticMemory(userId);

      sections.push(this.formatMemorySection('Semantic Memory', semantic));
    }

    if (
      agent === AgentType.COMPANION ||
      agent === AgentType.REFLECTION ||
      agent === AgentType.RECOMMENDATION ||
      agent === AgentType.TRAVEL_DNA
    ) {
      const episodic = await this.memoryService.getEpisodicMemory(userId);

      sections.push(this.formatMemorySection('Episodic Memory', episodic));
    }

    if (agent === AgentType.COMPANION || agent === AgentType.PLANNER) {
      const working = await this.memoryService.getWorkingMemory(userId);

      sections.push(this.formatMemorySection('Working Memory', working));
    }

    if (agent === AgentType.COMPANION) {
      const procedural = await this.memoryService.getProceduralMemory();

      sections.push(this.formatMemorySection('Procedural Memory', procedural));
    }

    return sections.join('\n\n');
  }

  private buildRuntimeContext(context?: Record<string, unknown>): string {
    if (!context || Object.keys(context).length === 0) {
      return '';
    }

    return ['## Runtime Context', JSON.stringify(context, null, 2)].join('\n');
  }

  private buildToolsContext(tools?: ToolDefinition[]): string {
    if (!tools || tools.length === 0) {
      return '';
    }

    return [
      '## Available Tools',

      tools.map((tool) => `- ${tool.name}: ${tool.description}`).join('\n'),
    ].join('\n');
  }

  private formatMemorySection(name: string, memory: unknown): string {
    return [`## ${name}`, JSON.stringify(memory, null, 2)].join('\n');
  }
}
