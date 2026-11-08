import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { SafetyService } from './safety.service';

@ApiTags('Safety')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('trips')
export class SafetyController {
  constructor(private readonly safety: SafetyService) {}

  @Get(':id/safety')
  @ApiOperation({
    summary:
      'Emergency numbers, help nearby, what to do if something goes wrong, and family sharing for a trip',
  })
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.safety.forTrip(user.id, id);
  }

  @Post(':id/share')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary:
      'Make a private link for family (returned once; an older link stops working)',
  })
  share(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.safety.createShare(user.id, id);
  }

  @Delete(':id/share')
  @HttpCode(204)
  @ApiOperation({ summary: "Turn off the trip's family link" })
  async unshare(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.safety.revokeShare(user.id, id);
  }
}
