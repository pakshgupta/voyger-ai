import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ZodValidationPipe } from 'src/common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import {
  UpdateProfileSchema,
  type ProfileView,
  type UpdateProfileInput,
} from './profile.schema';
import { ProfileService } from './profile.service';

@ApiTags('Profile')
@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @Get('me')
  @ApiOperation({
    summary: 'My profile, with stats from my own trips and memories',
  })
  get(@CurrentUser() user: AuthUser): Promise<ProfileView> {
    return this.profiles.get(user.id);
  }

  @Put('me')
  @ApiOperation({ summary: 'Update my name, bio, home city or currency' })
  update(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(UpdateProfileSchema)) body: UpdateProfileInput,
  ): Promise<ProfileView> {
    return this.profiles.update(user.id, body);
  }
}
