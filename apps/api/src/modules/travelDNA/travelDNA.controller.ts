import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import {
  TravelDNASchema,
  UpsertTravelDNASchema,
  type TravelDNADto,
  type UpsertTravelDNADto,
} from './dto/travelDNA.dto';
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

  @Put('me')
  upsert(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(UpsertTravelDNASchema))
    body: UpsertTravelDNADto,
  ) {
    return this.travelDNAService.upsert(user.id, body);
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
