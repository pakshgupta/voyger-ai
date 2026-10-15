import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { TodayService } from './today.service';

@ApiTags('Today')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('today')
export class TodayController {
  constructor(private readonly todayService: TodayService) {}

  @Get()
  @ApiOperation({
    summary:
      "Today on the trip in progress (or the next one), on the destination's clock",
  })
  get(@CurrentUser() user: AuthUser) {
    return this.todayService.get(user.id);
  }
}
