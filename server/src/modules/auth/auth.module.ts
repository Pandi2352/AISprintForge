import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { AuthTokenService } from './auth-token.service.js';
import { AccessTokenGuard } from './access-token.guard.js';
import { User, UserSchema } from '../../schemas/user.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])],
  controllers: [AuthController],
  providers: [AuthService, PasswordService, AuthTokenService, AccessTokenGuard],
  exports: [AuthService, AuthTokenService, AccessTokenGuard],
})
export class AuthModule {}
