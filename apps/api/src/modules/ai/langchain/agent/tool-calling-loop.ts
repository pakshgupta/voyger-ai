import {
  AIMessage,
  HumanMessage,
  ToolMessage,
  type BaseMessage,
} from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';

import { MAX_TOOLS_PER_REQUEST } from '../../tools/tool-execution.constants';
import type { AIRouterChatModel } from '../chat-model/ai-router.chat-model';
import { contentToText } from '../chat-model/ai-message.mapper';

export const DEFAULT_MAX_TOOL_ROUNDS = 3;

const TOOL_LIMIT_NOTICE =
  'The tool limit has been reached. Answer now using only the information already gathered, and do not call any more tools.';

export interface ToolCallingLoopOptions {
  model: AIRouterChatModel;
  tools: StructuredToolInterface[];
  messages: BaseMessage[];
  maxRounds?: number;
}

export interface ToolCallingLoopResult {
  /** Final assistant text. Empty only if the model produced none. */
  text: string;
  /** Full conversation including tool calls and results. */
  messages: BaseMessage[];
  toolCallCount: number;
}

/**
 * Model <-> tools loop. Each round the model may request tools; every
 * request is answered with a ToolMessage (errors included, so the model can
 * recover) before the next round. After `maxRounds` the model is told to
 * answer without further tools.
 */
export async function runToolCallingLoop(
  options: ToolCallingLoopOptions,
): Promise<ToolCallingLoopResult> {
  const { model, tools, maxRounds = DEFAULT_MAX_TOOL_ROUNDS } = options;
  const messages = [...options.messages];
  const toolsByName = new Map(tools.map((tool) => [tool.name, tool]));
  const runnable = tools.length ? model.bindTools(tools) : model;
  let toolCallCount = 0;

  for (let round = 0; round < maxRounds; round++) {
    const reply: AIMessage = await runnable.invoke(messages);
    const calls = reply.tool_calls ?? [];

    if (calls.length === 0) {
      messages.push(reply);

      return { text: contentToText(reply.content), messages, toolCallCount };
    }

    messages.push(reply);
    toolCallCount += calls.length;

    const results = await Promise.all(
      calls.map((call, index) =>
        index < MAX_TOOLS_PER_REQUEST
          ? runTool(toolsByName, call)
          : Promise.resolve(
              errorMessage(call, 'Too many tool calls in one step.'),
            ),
      ),
    );

    messages.push(...results);
  }

  // Every round asked for tools: take one last answer under the limit notice.
  messages.push(new HumanMessage(TOOL_LIMIT_NOTICE));
  const last: AIMessage = await runnable.invoke(messages);
  messages.push(last);

  return { text: contentToText(last.content), messages, toolCallCount };
}

interface ToolCallLike {
  id?: string;
  name: string;
  args: Record<string, unknown>;
}

async function runTool(
  toolsByName: Map<string, StructuredToolInterface>,
  call: ToolCallLike,
): Promise<ToolMessage> {
  const tool = toolsByName.get(call.name);

  if (!tool) {
    return errorMessage(call, `Unknown tool "${call.name}".`);
  }

  try {
    const output: unknown = await tool.invoke(call.args);

    return new ToolMessage({
      tool_call_id: call.id as string,
      name: call.name,
      content: typeof output === 'string' ? output : JSON.stringify(output),
    });
  } catch (error) {
    return errorMessage(call, describeError(error));
  }
}

function errorMessage(call: ToolCallLike, content: string): ToolMessage {
  return new ToolMessage({
    tool_call_id: call.id as string,
    name: call.name,
    status: 'error',
    content,
  });
}

/** Includes validation details (e.g. Nest's BadRequest body) for self-correction. */
function describeError(error: unknown): string {
  const response = (error as { getResponse?: () => unknown })?.getResponse?.();

  if (response !== undefined) {
    return typeof response === 'string' ? response : JSON.stringify(response);
  }

  return error instanceof Error ? error.message : 'Tool execution failed.';
}
