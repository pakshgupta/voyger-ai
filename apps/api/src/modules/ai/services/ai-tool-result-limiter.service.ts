import { Injectable } from '@nestjs/common';

@Injectable()
export class AIToolResultLimiter {
  private readonly maxCharacters = 20_000;

  limit(result: unknown): unknown {
    const serialized = JSON.stringify(result);
    if (serialized.length <= this.maxCharacters) {
      return result;
    }

    return {
      truncated: true,
      message:
        'Tool result was truncated because it exceeded the AI context budget.',
      data: serialized.slice(0, this.maxCharacters),
    };
  }
}
