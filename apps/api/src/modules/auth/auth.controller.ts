import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';

import type { LoginInput } from './schema/login.schema';
import { LoginSchema } from './schema/login.schema';

import type { RegisterInput } from './schema/register.schema';
import { RegisterSchema } from './schema/register.schema';

import { JwtAuthGuard } from './guards/jwt.auth.guard';
import type { AuthUser } from './interfaces/auth-user.interface';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({
    summary: 'Register a new user',
  })
  @ApiBody({
    schema: {
      example: {
        email: 'paksh@example.com',
        password: 'Password@123',
        confirmPassword: 'Password@123',
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
  })
  async register(@Body() body: RegisterInput) {
    const payload = RegisterSchema.parse(body);

    return this.authService.register(payload);
  }

  @Post('login')
  @ApiOperation({
    summary: 'Login user',
  })
  @ApiBody({
    schema: {
      example: {
        email: 'paksh@example.com',
        password: 'Password@123',
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'User logged in successfully',
  })
  async login(@Body() body: LoginInput) {
    const payload = LoginSchema.parse(body);

    return this.authService.login(payload);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Get current authenticated user',
  })
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
