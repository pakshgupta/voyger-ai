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
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { MemorySource } from '../../models/memory/memory.enums';
import { MemoryService } from './memory.service';
import type { CreateMemoryInput } from './schema/create-memory.schema';
import { CreateMemorySchema } from './schema/create-memory.schema';
import type { UpdateMemoryInput } from './schema/update-memory.schema';
import { UpdateMemorySchema } from './schema/update-memory.schema';

@ApiTags('Memories')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('memories')
export class MemoryController {
  constructor(private readonly memoryService: MemoryService) {}

  @Post()
  @ApiOperation({
    summary: 'Create memory',
  })
  create(@CurrentUser() user: AuthUser, @Body() body: CreateMemoryInput) {
    const payload = CreateMemorySchema.parse(body);

    // Created through the API means created by the traveler; AI-written
    // memories are saved by the server, never claimed by a client.
    return this.memoryService.create(user.id, {
      ...payload,
      source: MemorySource.USER,
      confidence: undefined,
    });
  }

  @Get()
  @ApiOperation({
    summary: 'Get my memories',
  })
  findAll(@CurrentUser() user: AuthUser) {
    return this.memoryService.findAll(user.id);
  }

  @Get('trip/:tripId')
  @ApiOperation({
    summary: 'Get memories for a trip',
  })
  findByTrip(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.memoryService.findByTrip(user.id, tripId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get memory by ID',
  })
  findById(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.memoryService.findById(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update memory',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateMemoryInput,
  ) {
    const payload = UpdateMemorySchema.parse(body);

    return this.memoryService.update(user.id, id, payload);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete memory',
  })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.memoryService.delete(user.id, id);
  }
}
