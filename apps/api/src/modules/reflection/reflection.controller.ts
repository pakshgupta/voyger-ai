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
import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { ReflectionService } from './reflection.service';
import {
  CreateReflectionSchema,
  UpdateReflectionSchema,
  type CreateReflectionInput,
  type UpdateReflectionInput,
} from './schema/reflection.schema';

/** All routes act on the signed-in user's own reflections only. */
@ApiTags('Reflection')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('reflection')
export class ReflectionController {
  constructor(private readonly reflectionService: ReflectionService) {}

  @Post()
  @ApiOperation({ summary: 'Save a reflection on one of my trips' })
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateReflectionSchema))
    body: CreateReflectionInput,
  ) {
    return this.reflectionService.create(user.id, body);
  }

  @Get()
  @ApiOperation({ summary: 'List my reflections' })
  findMine(@CurrentUser() user: AuthUser) {
    return this.reflectionService.findByUser(user.id);
  }

  @Get('trip/:tripId')
  @ApiOperation({ summary: 'List my reflections for a trip' })
  findByTrip(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.reflectionService.findByTrip(user.id, tripId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one of my reflections' })
  findById(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.reflectionService.findOwned(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit one of my reflections' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateReflectionSchema))
    body: UpdateReflectionInput,
  ) {
    return this.reflectionService.update(user.id, id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete one of my reflections' })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.reflectionService.delete(user.id, id);
  }
}
