import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { ReflectionDto } from './dto/reflection.dto';
import { ReflectionService } from './reflection.service';

@ApiTags('Reflection')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reflection')
export class ReflectionController {
  constructor(private readonly reflectionService: ReflectionService) {}

  @Post()
  @ApiOperation({
    summary: 'Create reflection',
  })
  create(@Body() dto: ReflectionDto) {
    return this.reflectionService.create(dto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get reflection',
  })
  findById(@Param('id') id: string) {
    return this.reflectionService.findById(id);
  }

  @Get('trip/:tripId')
  findByTrip(@Param('tripId') tripId: string) {
    return this.reflectionService.findByTrip(tripId);
  }

  @Get('trip-day/:tripDayId')
  findByTripDay(
    @Param('tripDayId')
    tripDayId: string,
  ) {
    return this.reflectionService.findByTripDay(tripDayId);
  }

  @Get('user/:userId')
  findByUser(@Param('userId') userId: string) {
    return this.reflectionService.findByUser(userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,

    @Body()
    dto: Partial<ReflectionDto>,
  ) {
    return this.reflectionService.update(id, dto);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.reflectionService.delete(id);
  }
}
