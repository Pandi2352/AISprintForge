import { IsNotEmpty, IsString } from 'class-validator';

export class ChatReportDto {
  @IsString()
  @IsNotEmpty()
  query!: string;

  @IsString()
  @IsNotEmpty()
  fullName!: string;
}

export class ChatReportTelegramDto {
  @IsString()
  @IsNotEmpty()
  content!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;
}
