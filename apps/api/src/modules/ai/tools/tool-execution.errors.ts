export class ToolExecutionTimeoutError extends Error {
  constructor(toolName: string) {
    super(`Tool "${toolName}" exceeded the execution timeout.`);
    this.name = 'ToolExecutionTimeoutError';
  }
}
