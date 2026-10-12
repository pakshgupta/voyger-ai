import {
  AIMessage,
  HumanMessage,
  type BaseMessage,
} from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';
import {
  Annotation,
  END,
  messagesStateReducer,
  START,
  StateGraph,
} from '@langchain/langgraph';

import { contentToText } from '../../langchain/chat-model/ai-message.mapper';
import type { AIRouterChatModel } from '../../langchain/chat-model/ai-router.chat-model';
import { executeToolCalls } from '../../langchain/tools/tool-call.executor';

export const DEFAULT_MAX_TOOL_ROUNDS = 3;

const TOOL_LIMIT_NOTICE =
  'The tool limit has been reached. Answer now using only the information already gathered, and do not call any more tools.';

const CompanionState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  /** Model invocations that were allowed to request tools so far. */
  rounds: Annotation<number>({
    reducer: (_current, next) => next,
    default: () => 0,
  }),
  toolCallCount: Annotation<number>({
    reducer: (current, next) => current + next,
    default: () => 0,
  }),
});

type State = typeof CompanionState.State;

export interface CompanionGraphOptions {
  model: AIRouterChatModel;
  tools: StructuredToolInterface[];
  /** Upper bound on model <-> tools round trips before a forced answer. */
  maxRounds?: number;
}

export interface CompanionGraphResult {
  /** Final assistant text. Empty only if the model produced none. */
  text: string;
  /** Full conversation including tool calls and results. */
  messages: BaseMessage[];
  toolCallCount: number;
}

/**
 * agent -> (tools -> agent)* -> end, bounded by `maxRounds`:
 *
 *   START -> agent --no tool calls--> END
 *              |
 *         tool calls
 *              v
 *            tools --rounds < max--> agent
 *              |
 *         rounds >= max
 *              v
 *            limit (answer without more tools) -> END
 *
 * Tool failures are returned to the model as error ToolMessages rather than
 * aborting the run. Every model call goes through the AIProviderRouter.
 */
export function createCompanionGraph(options: CompanionGraphOptions) {
  const { model, tools, maxRounds = DEFAULT_MAX_TOOL_ROUNDS } = options;
  const runnable = tools.length ? model.bindTools(tools) : model;

  const agent = async (state: State) => {
    const reply: AIMessage = await runnable.invoke(state.messages);

    return { messages: [reply], rounds: state.rounds + 1 };
  };

  const runTools = async (state: State) => {
    const calls = lastToolCalls(state);
    const results = await executeToolCalls(tools, calls);

    return { messages: results, toolCallCount: calls.length };
  };

  const limit = async (state: State) => {
    const notice = new HumanMessage(TOOL_LIMIT_NOTICE);
    const reply: AIMessage = await runnable.invoke([...state.messages, notice]);

    return { messages: [notice, reply] };
  };

  return new StateGraph(CompanionState)
    .addNode('agent', agent)
    .addNode('tools', runTools)
    .addNode('limit', limit)
    .addEdge(START, 'agent')
    .addConditionalEdges(
      'agent',
      (state) => (lastToolCalls(state).length > 0 ? 'tools' : END),
      ['tools', END],
    )
    .addConditionalEdges(
      'tools',
      (state) => (state.rounds >= maxRounds ? 'limit' : 'agent'),
      ['agent', 'limit'],
    )
    .addEdge('limit', END)
    .compile();
}

export async function runCompanionGraph(
  options: CompanionGraphOptions & { messages: BaseMessage[] },
): Promise<CompanionGraphResult> {
  const { messages, ...graphOptions } = options;
  const maxRounds = graphOptions.maxRounds ?? DEFAULT_MAX_TOOL_ROUNDS;

  const state = await createCompanionGraph(graphOptions).invoke(
    { messages },
    // Safety net only: the routing above already bounds the loop.
    { recursionLimit: maxRounds * 2 + 5 },
  );

  const last = state.messages.at(-1);

  return {
    text: last ? contentToText(last.content) : '',
    messages: state.messages,
    toolCallCount: state.toolCallCount,
  };
}

function lastToolCalls(state: State) {
  const last = state.messages.at(-1);

  return last && AIMessage.isInstance(last) ? (last.tool_calls ?? []) : [];
}
