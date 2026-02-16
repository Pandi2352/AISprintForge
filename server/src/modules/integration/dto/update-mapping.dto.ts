import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateMappingDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  sourceLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  sourceType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  sprintForgeType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(280)
  description?: string;
}
