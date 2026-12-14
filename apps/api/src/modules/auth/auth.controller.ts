import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';

import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import {
  REFRESH_COOKIE,
  clearAuthCookies,
  readCookie,
  setAuthCookies,
} from './auth.cookies';
import { AuthService, type RequestMeta } from './auth.service';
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
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async register(
    @Body() body: RegisterInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const payload = RegisterSchema.parse(body);

    const { tokens, user } = await this.authService.register(
      payload,
      this.meta(req),
    );
    setAuthCookies(res, tokens);

    return { user };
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
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body() body: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const payload = LoginSchema.parse(body);

    const { tokens, user } = await this.authService.login(
      payload,
      this.meta(req),
    );
    setAuthCookies(res, tokens);

    return { user };
  }

  @Post('refresh')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Rotate the refresh token and issue a new session' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      const tokens = await this.authService.refresh(
        readCookie(req, REFRESH_COOKIE),
      );
      setAuthCookies(res, tokens);
      return { refreshed: true };
    } catch (error) {
      // A 409 means another tab just refreshed: the browser already holds
      // that tab's new cookies, and clearing them would sign everyone out.
      if (!(error instanceof ConflictException)) clearAuthCookies(res);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Revoke the current session' })
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.authService.logout(readCookie(req, REFRESH_COOKIE));
    clearAuthCookies(res);
    return { loggedOut: true };
  }

  @Post('logout-all')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Revoke every session of the current user' })
  async logoutAll(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logoutAll(user.id);
    clearAuthCookies(res);
    return { loggedOut: true };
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

  private meta(req: Request): RequestMeta {
    return { ipAddress: req.ip, userAgent: req.get('user-agent') };
  }
}
