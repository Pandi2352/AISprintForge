import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateMappingDto {
  @IsString()
  @MaxLength(120)
  sourceLabel!: string;

  @IsString()
  @MaxLength(120)
  sourceType!: string;

  @IsString()
  @MaxLength(120)
  sprintForgeType!: string;

  @IsOptional()
  @IsString()
  @MaxLength(280)
  description?: string;
}
