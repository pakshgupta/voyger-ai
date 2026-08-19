import { BadRequestException, Injectable } from '@nestjs/common';
import { ToolRegistry } from '../registory/tool.registory';
import {
  DEFAULT_TOOL_TIMEOUT_MS,
  MAX_TOOLS_PER_REQUEST,
} from './tool-execution.constants';
import { ToolExecutionTimeoutError } from './tool-execution.errors';
import { ToolValidationRegistry } from './tool-validation.registry';

@Injectable()
export class ToolExecutionService {
  constructor(
    private readonly toolRegistry: ToolRegistry,
    private readonly toolValidationRegistry: ToolValidationRegistry,
  ) {}
  async execute(
    toolName: string,
    userId: string,
    input: unknown,
  ): Promise<unknown> {
    const tool = this.toolRegistry.get(toolName);

    const schema = this.toolValidationRegistry.get(toolName);

    let validatedInput = input;

    if (schema) {
      const result = schema.safeParse(input);

      if (!result.success) {
        throw new BadRequestException({
          message: `Invalid input for tool "${toolName}"`,

          tool: toolName,

          errors: result.error.flatten(),
        });
      }

      validatedInput = result.data;
    }

    return this.executeWithTimeout(
      toolName,
      () => tool.execute(userId, validatedInput),
      DEFAULT_TOOL_TIMEOUT_MS,
    );
  }

  async executeMany(
    userId: string,
    requests: Array<{
      toolName: string;
      input: unknown;
    }>,
  ) {
    if (requests.length === 0) {
      return [];
    }

    if (requests.length > MAX_TOOLS_PER_REQUEST) {
      throw new BadRequestException(
        `Maximum ${MAX_TOOLS_PER_REQUEST} tools can be executed in one request.`,
      );
    }

    const toolNames = requests.map((request) => request.toolName);
    const uniqueToolNames = new Set(toolNames);

    if (uniqueToolNames.size !== toolNames.length) {
      throw new BadRequestException(
        'Duplicate tool execution is not allowed in the same request.',
      );
    }

    return Promise.all(
      requests.map((request) =>
        this.execute(request.toolName, userId, request.input),
      ),
    );
  }

  private async executeWithTimeout<T>(
    toolName: string,
    operation: () => Promise<T>,
    timeoutMs: number,
  ): Promise<T> {
    let timeoutHandle: ReturnType<typeof setTimeout>;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutHandle = setTimeout(() => {
        reject(new ToolExecutionTimeoutError(toolName));
      }, timeoutMs);
    });

    try {
      return await Promise.race([operation(), timeoutPromise]);
    } finally {
      clearTimeout(timeoutHandle!);
    }
  }
}
