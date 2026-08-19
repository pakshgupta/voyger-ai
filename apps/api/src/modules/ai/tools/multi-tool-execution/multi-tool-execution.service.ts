import { Injectable } from '@nestjs/common';
import { ToolExecutionService } from '../tool-execution.service';
import type {
  MultiToolExecutionResult,
  ToolExecutionRequest,
  ToolExecutionResult,
} from './multi-tool-execution.types';

@Injectable()
export class MultiToolExecutionService {
  constructor(private readonly toolExecutionService: ToolExecutionService) {}

  async execute(
    userId: string,
    requests: ToolExecutionRequest[],
  ): Promise<MultiToolExecutionResult> {
    const results = await Promise.all(
      requests.map((request) => this.executeSingle(userId, request)),
    );

    return {
      results,
    };
  }

  private async executeSingle(
    userId: string,
    request: ToolExecutionRequest,
  ): Promise<ToolExecutionResult> {
    try {
      const data = await this.toolExecutionService.execute(
        request.toolName,
        userId,
        request.input,
      );

      return {
        toolName: request.toolName,
        success: true,
        data,
      };
    } catch (error) {
      return {
        toolName: request.toolName,
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return 'Tool execution failed';
  }
}
