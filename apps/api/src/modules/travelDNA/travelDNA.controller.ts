import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { type TravelDNADto } from './dto/travelDNA.dto';
import { TravelDNAService } from './travelDNA.service';

@Controller('travel-dna')
export class TravelDNAController {
  constructor(private readonly travelDNAService: TravelDNAService) {}

  @Post()
  create(@Body() dto: TravelDNADto) {
    return this.travelDNAService.create(dto);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.travelDNAService.findById(id);
  }

  @Get('user/:userId')
  findByUserId(@Param('userId') userId: string) {
    return this.travelDNAService.findByUserId(userId);
  }

  @Patch('user/:userId')
  update(@Param('userId') userId: string, @Body() dto: Partial<TravelDNADto>) {
    return this.travelDNAService.updateByUserId(userId, dto);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.travelDNAService.delete(id);
  }
}
