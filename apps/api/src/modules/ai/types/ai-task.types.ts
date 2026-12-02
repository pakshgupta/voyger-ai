export enum AITask {
  SIMPLE_CHAT = 'simple_chat',
  TOOL_SELECTION = 'tool_selection',
  PLANNING = 'planning',
  /** Structured judgment on given data: discover, rethink, DNA, picks. */
  ANALYSIS = 'analysis',
  FINAL_RESPONSE = 'final_response',
}
