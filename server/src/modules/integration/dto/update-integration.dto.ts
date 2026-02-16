import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  integrationStatuses,
  type IntegrationStatus,
} from '../../../schemas/integration.schema.js';

export class UpdateIntegrationDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  displayName?: string;

  @IsOptional()
  @IsEnum(integrationStatuses)
  status?: IntegrationStatus;

  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
