export interface ToolExecutionRequest {
  toolName: string;
  input: unknown;
}

export interface ToolExecutionResult {
  toolName: string;
  success: boolean;
  data?: unknown;
  error?: string;
}

export interface MultiToolExecutionResult {
  results: ToolExecutionResult[];
}
