import { ToolMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';

import { MAX_TOOLS_PER_REQUEST } from '../../tools/tool-execution.constants';

export interface ToolCallLike {
  id?: string;
  name: string;
  args: Record<string, unknown>;
}

/**
 * Runs the model's tool calls in parallel. Every call is answered with a
 * ToolMessage, errors included, so the model can recover. Calls beyond the
 * per-step cap are answered with an error instead of being executed.
 */
export function executeToolCalls(
  tools: StructuredToolInterface[],
  calls: ToolCallLike[],
): Promise<ToolMessage[]> {
  const toolsByName = new Map(tools.map((tool) => [tool.name, tool]));

  return Promise.all(
    calls.map((call, index) =>
      index < MAX_TOOLS_PER_REQUEST
        ? runTool(toolsByName, call)
        : Promise.resolve(
            errorMessage(call, 'Too many tool calls in one step.'),
          ),
    ),
  );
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
