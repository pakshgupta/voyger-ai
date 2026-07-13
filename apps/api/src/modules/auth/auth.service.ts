import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { AuthProvider, UserRole, UserStatus } from '../user/user.enums';
import { UserRepository } from '../user/user.repository';
import { LoginInput } from './schema/login.schema';
import { RegisterInput } from './schema/register.schema';

@Injectable()
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(payload: RegisterInput) {
    const existingUser = await this.userRepository.findByEmail(payload.email);

    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const user = await this.userRepository.create({
      email: payload.email,
      passwordHash,
      provider: AuthProvider.EMAIL,
      role: UserRole.USER,
      status: UserStatus.PENDING,
      emailVerified: false,
    });

    const accessToken = await this.generateAccessToken(
      user._id.toString(),
      user.email,
      user.role,
    );

    return {
      accessToken,
      user,
    };
  }

  async login(payload: LoginInput) {
    const user = await this.userRepository.findByEmail(payload.email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const validPassword = await bcrypt.compare(
      payload.password,
      user.passwordHash,
    );

    if (!validPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.userRepository.updateById(user._id.toString(), {
      lastLoginAt: new Date(),
    });

    const accessToken = await this.generateAccessToken(
      user._id.toString(),
      user.email,
      user.role,
    );

    return {
      accessToken,
      user,
    };
  }

  private async generateAccessToken(id: string, email: string, role: UserRole) {
    return this.jwtService.signAsync({
      sub: id,
      email,
      role,
    });
  }
}
