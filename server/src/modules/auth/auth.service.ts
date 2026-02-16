import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../../schemas/user.schema.js';
import { PasswordService } from './password.service.js';
import { AuthTokenService } from './auth-token.service.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly passwordService: PasswordService,
    private readonly authTokenService: AuthTokenService,
  ) {}

  async register(input: { name: string; email: string; password: string }) {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (name.length < 2) {
      throw new BadRequestException('Name must be at least 2 characters');
    }

    if (!email.includes('@')) {
      throw new BadRequestException('Valid email is required');
    }

    if (password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    const exists = await this.userModel.exists({ email });
    if (exists) {
      throw new BadRequestException('Email already registered');
    }

    const user = await this.userModel.create({
      name,
      email,
      passwordHash: this.passwordService.hash(password),
    });

    return this.buildAuthResponse(user);
  }

  async login(input: { email: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    const user = await this.userModel.findOne({ email });

    if (!user || !this.passwordService.verify(input.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  async refresh(refreshToken: string) {
    const payload = this.authTokenService.verifyRefreshToken(refreshToken);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.userModel.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    return this.buildAuthResponse(user);
  }

  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.toUserPayload(user);
  }

  private buildAuthResponse(user: User) {
    const userPayload = this.toUserPayload(user);

    return {
      accessToken: this.authTokenService.signAccessToken({
        id: userPayload.id,
        email: userPayload.email,
        name: userPayload.name,
      }),
      refreshToken: this.authTokenService.signRefreshToken({
        id: userPayload.id,
        email: userPayload.email,
        name: userPayload.name,
      }),
      user: userPayload,
    };
  }

  private toUserPayload(user: User) {
    return {
      id: String(user._id),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
