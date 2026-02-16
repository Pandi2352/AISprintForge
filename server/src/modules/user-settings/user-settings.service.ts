import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../../schemas/user.schema.js';
import { encryptToken, decryptToken } from '../integration/token-crypto.js';
import { UpdateTelegramSettingsDto } from './dto/update-telegram-settings.dto.js';

@Injectable()
export class UserSettingsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly configService: ConfigService,
  ) {}

  async getTelegramSettings(userId: string) {
    const user = await this.userModel.findById(userId).select('telegramBotToken telegramChatId');
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      chatId: user.telegramChatId || '',
      hasBotToken: !!user.telegramBotToken,
    };
  }

  async updateTelegramSettings(userId: string, dto: UpdateTelegramSettingsDto) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.botToken) {
      user.telegramBotToken = encryptToken(dto.botToken, this.getTokenEncryptionKey());
    }
    user.telegramChatId = dto.chatId;

    await user.save();

    return {
      chatId: user.telegramChatId,
      hasBotToken: !!user.telegramBotToken,
    };
  }

  async testTelegramConnection(userId: string) {
    const user = await this.userModel.findById(userId).select('telegramBotToken telegramChatId');
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.telegramBotToken || !user.telegramChatId) {
      throw new BadRequestException(
        'Telegram bot token and chat ID must be configured before testing.',
      );
    }

    const token = decryptToken(user.telegramBotToken, this.getTokenEncryptionKey());

    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: user.telegramChatId,
          text: '✅ *SprintForge AI* — Telegram connection test successful!',
          parse_mode: 'Markdown',
        }),
      },
    );

    if (!response.ok) {
      const body = await response.text();
      throw new BadRequestException(
        `Telegram API error: ${response.status} — ${body.slice(0, 300)}`,
      );
    }

    return { status: 'ok', message: 'Test message sent successfully' };
  }

  private getTokenEncryptionKey() {
    return this.configService.get<string>('TOKEN_ENCRYPTION_KEY', '');
  }
}
