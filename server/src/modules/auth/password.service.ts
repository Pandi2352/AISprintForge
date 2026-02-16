import { Injectable } from '@nestjs/common';
import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

@Injectable()
export class PasswordService {
  hash(password: string) {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  verify(password: string, hashedValue: string) {
    const [salt, storedHash] = hashedValue.split(':');
    if (!salt || !storedHash) {
      return false;
    }

    const derived = scryptSync(password, salt, 64);
    const stored = Buffer.from(storedHash, 'hex');

    if (derived.length !== stored.length) {
      return false;
    }

    return timingSafeEqual(derived, stored);
  }
}
