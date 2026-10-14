import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { DiscoverAgent } from './agents/discover/discover.agent';
import {
  DiscoverQuerySchema,
  type DiscoverResult,
} from './agents/discover/discover.schema';

type DiscoverQuery = ReturnType<typeof DiscoverQuerySchema.parse>;

@ApiTags('Discover')
@Controller('discover')
@UseGuards(JwtAuthGuard)
export class DiscoverController {
  constructor(private readonly discover: DiscoverAgent) {}

  @Get()
  @ApiOperation({
    summary:
      'Destination ideas for the traveler (cached; says what they are based on)',
  })
  get(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(DiscoverQuerySchema)) query: DiscoverQuery,
  ): Promise<DiscoverResult> {
    return this.discover.discover(user.id, query.currency);
  }

  /** Fresh ideas cost a model call, so this is tightly limited. */
  @Post('refresh')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Generate new destination ideas' })
  refresh(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(DiscoverQuerySchema)) query: DiscoverQuery,
  ): Promise<DiscoverResult> {
    return this.discover.discover(user.id, query.currency, { refresh: true });
  }
}
