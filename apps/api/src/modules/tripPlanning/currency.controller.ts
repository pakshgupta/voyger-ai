import {
  BadRequestException,
  Controller,
  Get,
  Query,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import { exchangeRate, listCurrencies } from './options/fx';

const CODE = /^[A-Z]{3}$/;

/** Currencies for the planner's picker, and live rates to convert between them. */
@ApiTags('Currencies')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('currencies')
export class CurrencyController {
  @Get()
  @ApiOperation({ summary: 'Currencies a trip can be planned in' })
  list() {
    return listCurrencies();
  }

  @Get('rate')
  // Called when the traveler switches currency; rates are cached server-side.
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: 'How many `to` one `from` buys today' })
  async rate(@Query('from') from?: string, @Query('to') to?: string) {
    const base = (from ?? '').toUpperCase();
    const target = (to ?? '').toUpperCase();

    if (!CODE.test(base) || !CODE.test(target)) {
      throw new BadRequestException('Use three-letter currency codes.');
    }

    const rate = await exchangeRate(base, target);

    if (rate === null) {
      throw new ServiceUnavailableException(
        `No exchange rate for ${base} to ${target} right now.`,
      );
    }

    return { from: base, to: target, rate };
  }
}
