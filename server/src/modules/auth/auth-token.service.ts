import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import type { AuthTokenPayload } from './auth.types.js';

@Injectable()
export class AuthTokenService {
  constructor(private readonly configService: ConfigService) {}

  signAccessToken(user: { id: string; email: string; name: string }) {
    return this.signToken(user, 'access', 60 * 60 * 8);
  }

  signRefreshToken(user: { id: string; email: string; name: string }) {
    return this.signToken(user, 'refresh', 60 * 60 * 24 * 30);
  }

  verifyAccessToken(token: string) {
    return this.verifyToken(token, 'access');
  }

  verifyRefreshToken(token: string) {
    return this.verifyToken(token, 'refresh');
  }

  private signToken(
    user: { id: string; email: string; name: string },
    type: 'access' | 'refresh',
    expiresInSeconds: number,
  ) {
    const now = Math.floor(Date.now() / 1000);
    const payload: AuthTokenPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      type,
      iat: now,
      exp: now + expiresInSeconds,
    };

    const encodedPayload = this.base64UrlEncode(JSON.stringify(payload));
    const signature = this.sign(encodedPayload);
    return `${encodedPayload}.${signature}`;
  }

  private verifyToken(token: string, expectedType: 'access' | 'refresh') {
    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature) {
      return null;
    }

    const expectedSignature = this.sign(encodedPayload);
    const given = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      return null;
    }

    let payload: AuthTokenPayload;
    try {
      payload = JSON.parse(this.base64UrlDecode(encodedPayload)) as AuthTokenPayload;
    } catch {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (payload.type !== expectedType || payload.exp <= now) {
      return null;
    }

    return payload;
  }

  private sign(value: string) {
    const secret = this.configService.get<string>('AUTH_TOKEN_SECRET', 'dev-auth-secret');
    return createHmac('sha256', secret).update(value).digest('base64url');
  }

  private base64UrlEncode(value: string) {
    return Buffer.from(value, 'utf8').toString('base64url');
  }

  private base64UrlDecode(value: string) {
    return Buffer.from(value, 'base64url').toString('utf8');
  }
}
