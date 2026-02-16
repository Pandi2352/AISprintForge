import {
  Body,
  Controller,
  Get,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { AccessTokenGuard } from './access-token.guard.js';
import { CurrentUser } from './current-user.decorator.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'User login' })
  async login(@Body() body: { email: string; password: string }) {
    const data = await this.authService.login(body);
    return { success: true, data, message: 'Login successful' };
  }

  @Post('register')
  @ApiOperation({ summary: 'User registration' })
  async register(@Body() body: { name: string; email: string; password: string }) {
    const data = await this.authService.register(body);
    return { success: true, data, message: 'Registration successful' };
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(@Body() body: { refreshToken: string }) {
    if (!body?.refreshToken) {
      throw new UnauthorizedException('refreshToken is required');
    }

    const data = await this.authService.refresh(body.refreshToken);
    return { success: true, data, message: 'Token refreshed' };
  }

  @Post('logout')
  @ApiOperation({ summary: 'User logout' })
  async logout() {
    return { success: true, data: null, message: 'Logged out' };
  }

  @Get('me')
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: 'Get current user profile' })
  async me(@CurrentUser() user: { id: string }) {
    const data = await this.authService.getProfile(user.id);
    return { success: true, data, message: 'Profile retrieved' };
  }
}
