import { Controller, Get, NotFoundException, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { tripPreview } from './trip-preview';

const place = z.string().trim().min(2).max(80);

const previewQuery = z.object({
  from: place,
  to: place,
  days: z.coerce.number().int().min(1).max(14),
  travelers: z.coerce.number().int().min(1).max(20),
  budget: z.coerce.number().int().min(1).max(100_000_000).optional(),
});

/**
 * A first look at a trip before signing up. Public on purpose, so it uses no
 * AI and nothing billed per request, and is throttled per visitor.
 */
@ApiTags('Preview')
@Controller('preview')
export class PreviewController {
  @Get()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary:
      'A first look at a trip: getting there, budget read, emergency number',
  })
  async get(@Query() query: Record<string, string>) {
    const q = previewQuery.parse(query);
    const preview = await tripPreview({ ...q, budget: q.budget ?? null });
    if (!preview) {
      throw new NotFoundException(
        `We couldn't find "${q.to}". Try a nearby town or city.`,
      );
    }
    return preview;
  }
}
