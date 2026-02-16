import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  integrationProviders,
  type IntegrationProvider,
} from '../../../schemas/integration.schema.js';

export class CreateIntegrationDto {
  @IsEnum(integrationProviders)
  provider!: IntegrationProvider;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  displayName?: string;

  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
