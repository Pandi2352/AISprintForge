import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateTelegramSettingsDto {
  @IsOptional()
  @IsString()
  botToken?: string;

  @IsString()
  @IsNotEmpty()
  chatId!: string;
}
