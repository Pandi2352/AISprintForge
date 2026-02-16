import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { UserSettingsService } from './user-settings.service.js';
import { UpdateTelegramSettingsDto } from './dto/update-telegram-settings.dto.js';

@ApiTags('User Settings')
@UseGuards(AccessTokenGuard)
@Controller('user-settings')
export class UserSettingsController {
  constructor(private readonly userSettingsService: UserSettingsService) {}

  @Get('telegram')
  @ApiOperation({ summary: 'Get Telegram bot settings for current user' })
  async getTelegramSettings(@CurrentUser() user: { id: string }) {
    const data = await this.userSettingsService.getTelegramSettings(user.id);
    return { success: true, data, message: 'Telegram settings retrieved' };
  }

  @Put('telegram')
  @ApiOperation({ summary: 'Update Telegram bot settings for current user' })
  async updateTelegramSettings(
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateTelegramSettingsDto,
  ) {
    const data = await this.userSettingsService.updateTelegramSettings(user.id, dto);
    return { success: true, data, message: 'Telegram settings updated' };
  }

  @Post('telegram/test')
  @ApiOperation({ summary: 'Test Telegram bot connection' })
  async testTelegramConnection(@CurrentUser() user: { id: string }) {
    const data = await this.userSettingsService.testTelegramConnection(user.id);
    return { success: true, data, message: 'Test message sent' };
  }
}
