import { IsBoolean, IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { syncFrequencies, type SyncFrequency } from '../../../schemas/sync-schedule.schema.js';

export class UpdateSyncScheduleDto {
  @IsEnum(syncFrequencies)
  frequency!: SyncFrequency;

  @IsOptional()
  @IsString()
  cronExpression?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  timeOfDay?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}
