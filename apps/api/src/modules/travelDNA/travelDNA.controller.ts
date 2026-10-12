import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { TravelDNASchema, type TravelDNADto } from './dto/travelDNA.dto';
import { TravelDNAService } from './travelDNA.service';

@ApiTags('Travel DNA')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('travel-dna')
export class TravelDNAController {
  constructor(private readonly travelDNAService: TravelDNAService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: Omit<TravelDNADto, 'userId'>,
  ) {
    const payload = TravelDNASchema.omit({ userId: true }).parse(body);
    return this.travelDNAService.create(user.id, payload);
  }

  @Get('me')
  findMine(@CurrentUser() user: AuthUser) {
    return this.travelDNAService.findByUserId(user.id);
  }

  @Patch('me')
  update(
    @CurrentUser() user: AuthUser,
    @Body() body: Partial<Omit<TravelDNADto, 'userId'>>,
  ) {
    const payload = TravelDNASchema.omit({ userId: true })
      .partial()
      .parse(body);
    return this.travelDNAService.updateByUserId(user.id, payload);
  }

  @Delete('me')
  delete(@CurrentUser() user: AuthUser) {
    return this.travelDNAService.deleteByUserId(user.id);
  }
}
