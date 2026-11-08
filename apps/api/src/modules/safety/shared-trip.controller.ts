import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { SafetyService } from './safety.service';

/**
 * The family view of a shared trip. Public on purpose: whoever has the link
 * can see it, and nothing else. Tokens are long and random, and requests are
 * throttled so links can't be guessed.
 */
@ApiTags('Safety')
@Controller('shared')
export class SharedTripController {
  constructor(private readonly safety: SafetyService) {}

  @Get(':token')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'A trip shared with family, by its private link' })
  get(@Param('token') token: string) {
    return this.safety.sharedTrip(token);
  }
}
